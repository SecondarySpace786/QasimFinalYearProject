/**
 * Deterministic, pure simulations of the four proposal agents.
 * Each function takes (application, context) and returns an AgentResult:
 *   { status, confidence, summary, output, explanation[], logs[] }
 * status ∈ passed | warning | failed | flagged | skipped
 *
 * Replace each function with a call to the FastAPI pipeline when the backend exists;
 * the result shape is the contract the UI depends on.
 */
import { DOCUMENT_TYPES } from '../config/constants'
import { percentage, round, seededRandom } from '../lib/utils'
import { ageOn, similarity } from '../lib/validators'
import { retrieve } from './ragEngine'

const log = (logs, level, msg) => logs.push({ level, msg })

const GROUP_SUBJECTS = {
  'Pre-Engineering': ['English', 'Urdu', 'Islamiat / Pak Studies', 'Physics', 'Chemistry', 'Mathematics'],
  'Pre-Medical': ['English', 'Urdu', 'Islamiat / Pak Studies', 'Physics', 'Chemistry', 'Biology'],
  'ICS (Computer Science)': ['English', 'Urdu', 'Islamiat / Pak Studies', 'Physics', 'Mathematics', 'Computer Science'],
  'ICS (Statistics)': ['English', 'Urdu', 'Islamiat / Pak Studies', 'Statistics', 'Mathematics', 'Computer Science'],
  'I.Com': ['English', 'Urdu', 'Islamiat / Pak Studies', 'Accounting', 'Economics', 'Business Mathematics'],
  'FA (Humanities)': ['English', 'Urdu', 'Islamiat / Pak Studies', 'Civics', 'Psychology', 'Education'],
  'FA (IT)': ['English', 'Urdu', 'Islamiat / Pak Studies', 'Computer Science', 'Economics', 'Statistics'],
  'General Science': ['English', 'Urdu', 'Islamiat / Pak Studies', 'Mathematics', 'Physics', 'Statistics'],
  Science: ['English', 'Urdu', 'Islamiat', 'Pakistan Studies', 'Mathematics', 'Physics', 'Chemistry', 'Biology / Computer'],
  Arts: ['English', 'Urdu', 'Islamiat', 'Pakistan Studies', 'Mathematics', 'General Science', 'Elective'],
  'A-Level': ['Mathematics', 'Physics', 'Chemistry / Computer Science'],
}
export const subjectsOfGroup = (g) => GROUP_SUBJECTS[g] || ['English', 'Urdu', 'Islamiat / Pak Studies', 'Elective I', 'Elective II', 'Elective III']

const presentDocs = (app) => Object.entries(app.form?.documents || {}).filter(([, d]) => d)

/* ---------------- Agent 1: Integrity & Tampering Detection ---------------- */
export function runIntegrity(app, { config }) {
  const logs = []
  const docs = presentDocs(app)
  log(logs, 'info', `Received ${docs.length} document(s) for integrity screening`)
  const perDoc = docs.map(([key, d]) => {
    const name = d.name || key
    const corrupt = !d.size || d.size < 120 || /corrupt/i.test(name)
    const encrypted = /protected|encrypted/i.test(name)
    const metaFlag = config.checkMetadata && (d.meta?.modified || /photoshop|gimp|canva/i.test(d.meta?.producer || ''))
    const ela = d.variant === 'tampered' ? 0.72 + seededRandom(app.id + key) * 0.2 : seededRandom(app.id + key) * 0.24
    const layoutOk = !config.checkLayout || d.variant !== 'tampered'
    let risk = Math.round(ela * 60)
    if (metaFlag) risk += 30
    if (!layoutOk) risk += 15
    if (encrypted) risk = Math.max(risk, 90)
    if (corrupt) risk = 100
    risk = Math.min(100, risk)
    const findings = []
    if (corrupt) findings.push('File could not be opened (corrupt or empty)')
    if (encrypted) findings.push('PDF is password-protected')
    if (metaFlag) findings.push(`Metadata shows editing software: ${d.meta?.producer}`)
    if (ela > 0.5) findings.push(`ELA residual ${round(ela, 2)} exceeds 0.50 around marks region`)
    if (!layoutOk) findings.push('Font and spacing of “Marks Obtained” differ from board template')
    log(logs, findings.length ? 'warn' : 'ok', `${name}: risk ${risk}/100${findings.length ? ` — ${findings[0]}` : ' — no anomalies'}`)
    return { key, name, corrupt, encrypted, metadata: d.meta?.producer || 'n/a', ela: round(ela, 3), layoutOk, risk, findings }
  })
  const missing = DOCUMENT_TYPES.filter((t) => t.required && !app.form?.documents?.[t.key]).map((t) => t.name)
  if (missing.length) log(logs, 'warn', `Missing mandatory documents: ${missing.join(', ')}`)
  const tamperRisk = perDoc.length ? Math.max(...perDoc.map((p) => p.risk)) : 0
  const high = tamperRisk >= config.riskThreshold
  log(logs, high ? 'error' : 'ok', `Application tamper-risk score ${tamperRisk} (threshold ${config.riskThreshold}) → ${high ? 'HIGH RISK' : 'low risk'}`)
  return {
    status: high ? 'flagged' : missing.length ? 'warning' : 'passed',
    confidence: round(0.86 + seededRandom(app.id + 'a1') * 0.1, 2),
    summary: high
      ? `High tamper risk (${tamperRisk}/100). Routed directly to Flagged for Manual Review.`
      : `All files opened. Highest tamper-risk ${tamperRisk}/100.${missing.length ? ` ${missing.length} mandatory document(s) missing.` : ''}`,
    output: { tamperRisk, threshold: config.riskThreshold, highRisk: high, documents: perDoc, missing },
    explanation: [
      'Each file is opened to confirm it is readable and not password-protected.',
      'Metadata is checked for editing software; Error Level Analysis compares re-compression residue.',
      `The highest per-document risk becomes the application score; ≥ ${config.riskThreshold} skips Agents 2–4 as specified in the proposal.`,
    ],
    logs,
  }
}

/* ---------------- Agent 2: Triage & Extraction (OCR) ---------------- */
function splitMarks(total, obtained, subjects, seed) {
  const n = subjects.length
  const perTotal = Math.round(Number(total) / n)
  const weights = subjects.map((s) => 0.85 + seededRandom(seed + s) * 0.3)
  const wsum = weights.reduce((a, b) => a + b, 0)
  const parts = weights.map((w) => Math.min(perTotal, Math.round((Number(obtained) * w) / wsum)))
  parts[n - 1] += Number(obtained) - parts.reduce((a, b) => a + b, 0)
  return subjects.map((s, i) => ({ subject: s, total: perTotal, obtained: parts[i] }))
}

export function runExtraction(app, { config }) {
  const logs = []
  const f = app.form || {}
  const docs = app.form?.documents || {}
  const conf = (k, base = 0.84) => round(Math.min(0.995, base + seededRandom(app.id + k) * 0.15), 3)
  const extracted = {}
  const targets = [['matric_result', 'matric'], ['inter_result', 'inter']]
  for (const [key, level] of targets) {
    const d = docs[key]
    if (!d) { log(logs, 'warn', `${key}: not uploaded, skipped`); continue }
    const a = f.academic?.[level] || {}
    const drift = d.variant === 'mismatch' ? 37 : d.variant === 'tampered' ? 64 : 0
    const obtained = Math.min(Number(a.total || 0), Number(a.obtained || 0) + drift)
    const nameNoise = seededRandom(app.id + 'ocrname' + level) < 0.12
    const name = nameNoise ? (f.personal?.fullName || '').replace(/a/, 'e') : f.personal?.fullName
    const base = d.sample ? 0.84 : 0.74
    extracted[level] = {
      documentType: level === 'matric' ? 'SSC Result Card' : 'HSSC Result Card',
      fields: {
        name: { value: name, confidence: conf(level + 'n', nameNoise ? 0.7 : base) },
        fatherName: { value: f.personal?.fatherName, confidence: conf(level + 'f', base) },
        rollNo: { value: a.rollNo, confidence: conf(level + 'r', base + 0.05) },
        totalMarks: { value: Number(a.total), confidence: conf(level + 't', base + 0.06) },
        obtainedMarks: { value: obtained, confidence: conf(level + 'o', base + 0.03) },
        year: { value: a.year, confidence: conf(level + 'y', base + 0.04) },
      },
      subjects: splitMarks(a.total || 0, obtained, subjectsOfGroup(a.group), app.id + level),
    }
    log(logs, 'ok', `${d.name}: triaged as ${extracted[level].documentType}, ${Object.keys(extracted[level].fields).length} fields + ${extracted[level].subjects.length} subjects extracted`)
  }
  if (docs.cnic_front) {
    extracted.cnic = { documentType: 'Identity Card', fields: { name: { value: f.personal?.fullName, confidence: conf('cn', 0.86) }, cnic: { value: f.personal?.cnic, confidence: conf('cc', 0.88) } } }
    log(logs, 'ok', 'Identity card: name and identity number extracted')
  }
  if (docs.entry_test && f.academic?.entryTest?.total) {
    const t = f.academic.entryTest
    extracted.entryTest = { documentType: 'Entry Test Result', fields: { rollNo: { value: t.rollNo, confidence: conf('tr', 0.85) }, obtainedMarks: { value: Number(t.obtained) + (docs.entry_test.variant === 'mismatch' ? 12 : 0), confidence: conf('to', 0.86) }, totalMarks: { value: Number(t.total), confidence: conf('tt', 0.9) } } }
    log(logs, 'ok', 'Entry test result: marks extracted')
  }
  const allFields = Object.values(extracted).flatMap((e) => Object.entries(e.fields).map(([k, v]) => ({ k, ...v })))
  const low = allFields.filter((x) => x.confidence < config.minFieldConfidence)
  const avg = allFields.length ? round(allFields.reduce((s, x) => s + x.confidence, 0) / allFields.length, 3) : 0
  log(logs, low.length ? 'warn' : 'ok', `${allFields.length} fields extracted, mean confidence ${avg}, ${low.length} below ${config.minFieldConfidence}`)
  return {
    status: !allFields.length ? 'failed' : low.length ? 'warning' : 'passed',
    confidence: avg,
    summary: allFields.length ? `${allFields.length} fields extracted (mean confidence ${Math.round(avg * 100)}%). ${low.length} low-confidence field(s).` : 'No OCR-eligible documents were found.',
    output: { extracted, lowConfidence: low.map((x) => x.k), fieldCount: allFields.length },
    explanation: [
      'Pages are rendered to images and cleaned (deskew, denoise) before recognition.',
      'Each document is triaged by type, then mapped to a fixed JSON schema.',
      `Fields below ${config.minFieldConfidence} confidence are highlighted for staff.`,
    ],
    logs,
  }
}

/* ---------------- Agent 3: Cross-Verification ---------------- */
export function runCrossVerification(app, { config, previous }) {
  const logs = []
  const f = app.form || {}
  const ex = previous.extraction?.output?.extracted || {}
  const checks = []
  const add = (field, formValue, extractedValue, kind) => {
    if (extractedValue === undefined || extractedValue === null) return
    let score, verdict, llm = false
    if (kind === 'fuzzy') {
      score = round(similarity(String(formValue || ''), String(extractedValue || '')), 3)
      if (score >= config.fuzzyThreshold) verdict = 'match'
      else if (score >= config.ambiguousLow && config.useLlmForAmbiguous) {
        llm = true
        verdict = 'match'
        log(logs, 'info', `${field}: similarity ${score} is ambiguous → local LLM consulted (simulated) → judged OCR noise, accepted`)
      } else verdict = 'mismatch'
    } else {
      score = String(formValue).trim() === String(extractedValue).trim() ? 1 : 0
      verdict = score ? 'match' : 'mismatch'
    }
    checks.push({ field, formValue, extractedValue, method: kind === 'fuzzy' ? 'Fuzzy string' : 'Exact', score, verdict, llm })
    log(logs, verdict === 'match' ? 'ok' : 'error', `${field}: form “${formValue}” vs document “${extractedValue}” → ${verdict}`)
  }
  for (const level of ['matric', 'inter']) {
    const e = ex[level]?.fields
    if (!e) continue
    const label = level === 'matric' ? 'Matric' : 'Intermediate'
    const a = f.academic?.[level] || {}
    add(`${label} — Candidate name`, f.personal?.fullName, e.name.value, 'fuzzy')
    add(`${label} — Father name`, f.personal?.fatherName, e.fatherName.value, 'fuzzy')
    add(`${label} — Roll number`, a.rollNo, e.rollNo.value, 'exact')
    add(`${label} — Total marks`, a.total, e.totalMarks.value, 'exact')
    add(`${label} — Obtained marks`, a.obtained, e.obtainedMarks.value, 'exact')
  }
  if (ex.cnic) add('Identity number', f.personal?.cnic, ex.cnic.fields.cnic.value, 'exact')
  if (ex.entryTest) add('Entry test — obtained marks', f.academic?.entryTest?.obtained, ex.entryTest.fields.obtainedMarks.value, 'exact')
  const mismatches = checks.filter((c) => c.verdict === 'mismatch')
  return {
    status: !checks.length ? 'failed' : mismatches.length ? 'failed' : 'passed',
    confidence: checks.length ? round(checks.reduce((s, c) => s + c.score, 0) / checks.length, 3) : 0,
    summary: !checks.length ? 'Nothing to compare: extraction produced no fields.' : mismatches.length ? `${mismatches.length} of ${checks.length} checks do not match the submitted form.` : `All ${checks.length} checks match the submitted form.`,
    output: { checks, mismatches: mismatches.length, llmCalls: checks.filter((c) => c.llm).length },
    explanation: [
      `Names use fuzzy similarity (accept ≥ ${config.fuzzyThreshold}); identifiers and marks require an exact match.`,
      `Similarity between ${config.ambiguousLow} and ${config.fuzzyThreshold} is sent to the local LLM, as the proposal limits LLM use to ambiguous cases.`,
    ],
    logs,
  }
}

/* ---------------- Agent 4: Policy & Eligibility (RAG) ---------------- */
const SUBJECT_COVERAGE = {
  Mathematics: ['Pre-Engineering', 'ICS (Computer Science)', 'ICS (Statistics)', 'General Science', 'A-Level', 'Science', 'Arts'],
  Physics: ['Pre-Engineering', 'Pre-Medical', 'ICS (Computer Science)', 'General Science', 'A-Level', 'Science'],
}

export function runEligibility(app, { config, db, closingDate }) {
  const logs = []
  const f = app.form || {}
  const program = db.programs.find((p) => p.id === f.program?.programId)
  const dept = db.departments.find((d) => d.id === program?.departmentId)
  if (!program) {
    log(logs, 'error', 'Selected programme no longer exists in the catalogue')
    return { status: 'failed', confidence: 0, summary: 'Programme not found.', output: {}, explanation: [], logs }
  }
  const query = `eligibility minimum marks percentage subjects entry test merit formula age ${program.name} ${dept?.name || ''}`
  const refs = retrieve(db.rules, query, { departmentId: program.departmentId, topK: config.topK })
  log(logs, 'info', `Query embedded (384-d, simulated). Department filter: ${dept?.code || 'all'}`)
  refs.forEach((r) => log(logs, 'info', `Retrieved ${r.id} “${r.title}” (cosine ${round(r.score, 3)})`))

  const m = f.academic?.matric || {}
  const i = f.academic?.inter || {}
  const t = f.academic?.entryTest || {}
  const matricPct = Number(percentage(m.obtained, m.total)) || 0
  const interPct = Number(percentage(i.obtained, i.total)) || 0
  const testPct = Number(percentage(t.obtained, t.total)) || 0
  const general = db.rules.find((r) => r.id === 'rule_gen_min' && r.enabled)
  const minPct = Math.max(program.minPercentage, general?.params?.minPercentage || 0)
  const criteria = []
  const crit = (label, pass, detail, ruleId) => criteria.push({ label, pass, detail, ruleId })

  crit('Minimum Intermediate percentage', interPct >= minPct, `${interPct}% vs required ${minPct}%`, program.departmentId ? refs.find((r) => r.category === 'Minimum Marks' || r.category === 'Department Eligibility')?.ruleId || 'rule_gen_min' : 'rule_gen_min')
  for (const s of program.requiredSubjects || []) {
    const ok = (SUBJECT_COVERAGE[s] || []).includes(i.group)
    crit(`Subject requirement: ${s}`, ok, `${i.group || 'No group'} ${ok ? 'includes' : 'does not include'} ${s}`, 'rule_cs_subj')
  }
  if (program.entryTest?.required) {
    crit(`${program.entryTest.name} minimum`, testPct >= program.entryTest.minScore, t.total ? `${testPct}% vs required ${program.entryTest.minScore}%` : 'No entry test result provided', 'rule_cs_test')
  }
  const ageRule = db.rules.find((r) => r.id === 'rule_age' && r.enabled)
  if (ageRule && f.program?.shift === 'Morning') {
    const age = ageOn(f.personal?.dob, closingDate ? new Date(closingDate) : new Date())
    if (age !== null) crit('Age limit (morning shift)', age <= ageRule.params.maxAge, `Age ${age} vs maximum ${ageRule.params.maxAge}`, 'rule_age')
  }
  const w = program.merit || { matric: 25, inter: 75, test: 0 }
  const aggregate = round((matricPct * w.matric + interPct * w.inter + testPct * w.test) / 100, 3)
  log(logs, 'ok', `Aggregate = ${w.matric}%×${matricPct} + ${w.inter}%×${interPct} + ${w.test}%×${testPct} = ${aggregate}`)
  const eligible = criteria.every((c) => c.pass)
  log(logs, eligible ? 'ok' : 'error', eligible ? 'All eligibility criteria satisfied' : `Failed: ${criteria.filter((c) => !c.pass).map((c) => c.label).join('; ')}`)
  return {
    status: eligible ? 'passed' : 'failed',
    confidence: round(0.9 + seededRandom(app.id + 'a4') * 0.08, 2),
    summary: eligible ? `Eligible for ${program.name}. Merit aggregate ${aggregate}.` : `Not eligible for ${program.name}: ${criteria.filter((c) => !c.pass).map((c) => c.label).join(', ')}.`,
    output: { programId: program.id, programName: program.name, department: dept?.name, matricPct, interPct, testPct, weights: w, aggregate, eligible, criteria, references: refs },
    explanation: [
      'Policy chunks are filtered to the applicant’s department, then ranked by cosine similarity.',
      'Retrieved text tells the agent which criteria apply; all arithmetic is deterministic, never generated by the LLM.',
      `Aggregate uses the programme merit formula: Matric ${w.matric}%, Intermediate ${w.inter}%, Test ${w.test}%.`,
    ],
    logs,
  }
}

/* ---------------- Verification Scorecard ---------------- */
export function buildScorecard(results) {
  const a1 = results.integrity
  const reasons = []
  let recommendation = 'approved'
  if (a1?.output?.highRisk) {
    reasons.push(`Tamper-risk ${a1.output.tamperRisk}/100 is above the threshold.`)
    recommendation = 'flagged'
  } else {
    const a2 = results.extraction, a3 = results.crossverify, a4 = results.eligibility
    if (a1?.output?.missing?.length) { reasons.push(`Missing documents: ${a1.output.missing.join(', ')}.`); recommendation = 'flagged' }
    if (a2?.status === 'failed') { reasons.push('Extraction failed.'); recommendation = 'flagged' }
    if (a2?.output?.lowConfidence?.length > 2) { reasons.push(`${a2.output.lowConfidence.length} low-confidence OCR fields.`); recommendation = 'flagged' }
    if (a3?.output?.mismatches) { reasons.push(`${a3.output.mismatches} form/document mismatch(es).`); recommendation = 'flagged' }
    if (a4 && !a4.output?.eligible) {
      reasons.push(a4.summary)
      if (recommendation !== 'flagged') recommendation = 'rejected'
    }
    if (recommendation === 'approved') reasons.push('Documents authentic, data consistent, eligibility criteria met.')
  }
  const ran = Object.values(results).filter((r) => r && r.status !== 'skipped')
  return {
    recommendation,
    reasons,
    tamperRisk: a1?.output?.tamperRisk ?? null,
    aggregate: results.eligibility?.output?.aggregate ?? null,
    eligible: results.eligibility?.output?.eligible ?? null,
    confidence: ran.length ? round(ran.reduce((s, r) => s + (r.confidence || 0), 0) / ran.length, 2) : 0,
    generatedAt: new Date().toISOString(),
    simulated: true,
  }
}

export const AGENT_RUNNERS = {
  integrity: runIntegrity,
  extraction: runExtraction,
  crossverify: runCrossVerification,
  eligibility: runEligibility,
}
