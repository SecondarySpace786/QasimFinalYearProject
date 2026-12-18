/**
 * Builds the initial demonstration database. All people and records are fictional.
 */
import { AGENTS } from '../config/agents'
import { DOCUMENT_TYPES, PERMISSIONS } from '../config/constants'
import { DEFAULT_UNIVERSITY, SAMPLE_UNIVERSITIES } from '../config/university.default'
import { hashPassword, makeSalt } from '../lib/sha256'
import { seededRandom } from '../lib/utils'
import { AGENT_RUNNERS, buildScorecard } from '../services/agentEngine'
import { SEED_DEPARTMENTS, SEED_POLICY_DOCS, SEED_PROGRAMS, SEED_RULES } from './catalog'
import { SEED_TEMPLATES } from './emailTemplates'

export const DEMO_ACCOUNTS = {
  admin: { email: 'admin@agentadmit.demo', password: 'Admin@2027!', name: 'Dr. Rehana Malik' },
  student: { email: 'student@agentadmit.demo', password: 'Student@2027!', name: 'Hamza Tariq' },
}

const FIRST = ['Ayesha', 'Bilal', 'Fatima', 'Usman', 'Zainab', 'Hassan', 'Maryam', 'Ali', 'Hira', 'Saad', 'Iqra', 'Talha', 'Laiba', 'Hamid', 'Noor', 'Areeb', 'Sana', 'Danish', 'Mahnoor', 'Fahad', 'Rida', 'Abdullah', 'Kinza', 'Shahzaib', 'Amna', 'Waleed', 'Eman', 'Haris', 'Mehwish', 'Junaid', 'Alishba', 'Rayyan', 'Anaya', 'Faizan', 'Sidra', 'Umer', 'Hafsa', 'Moiz', 'Bisma', 'Taimoor']
const LAST = ['Khan', 'Ahmed', 'Butt', 'Chaudhry', 'Raza', 'Iqbal', 'Malik', 'Hussain', 'Sheikh', 'Javed', 'Aslam', 'Qureshi', 'Mirza', 'Anwar', 'Saleem']
const FATHER = ['Muhammad Akram', 'Tariq Mehmood', 'Khalid Hussain', 'Abdul Rasheed', 'Nadeem Akhtar', 'Shahid Iqbal', 'Zafar Ali', 'Javed Iqbal', 'Imtiaz Ahmed', 'Arshad Mahmood']
const CITIES = [['Gujrat', 'Gujrat'], ['Lalamusa', 'Gujrat'], ['Kharian', 'Gujrat'], ['Jhelum', 'Jhelum'], ['Mandi Bahauddin', 'Mandi Bahauddin'], ['Sialkot', 'Sialkot'], ['Gujranwala', 'Gujranwala'], ['Lahore', 'Lahore']]
const GROUPS = ['Pre-Engineering', 'ICS (Computer Science)', 'Pre-Medical', 'I.Com', 'FA (Humanities)', 'ICS (Statistics)']

const DAY = 86400000

function makeForm(i, r, programId, opts = {}) {
  const fn = FIRST[i % FIRST.length]
  const ln = LAST[(i * 7) % LAST.length]
  const gender = ['Ayesha', 'Fatima', 'Zainab', 'Maryam', 'Hira', 'Iqra', 'Laiba', 'Noor', 'Sana', 'Mahnoor', 'Rida', 'Kinza', 'Amna', 'Eman', 'Mehwish', 'Alishba', 'Anaya', 'Sidra', 'Hafsa', 'Bisma'].includes(fn) ? 'Female' : 'Male'
  const [city, district] = CITIES[i % CITIES.length]
  const program = SEED_PROGRAMS.find((p) => p.id === programId)
  const group = program.requiredSubjects.includes('Physics') ? 'Pre-Engineering' : program.requiredSubjects.includes('Mathematics') ? (i % 2 ? 'ICS (Computer Science)' : 'Pre-Engineering') : GROUPS[i % GROUPS.length]
  const mTotal = 1100
  const iTotal = 1100
  const mPct = opts.lowMarks ? 0.42 : 0.58 + r * 0.38
  const iPct = opts.lowMarks ? 0.41 : 0.52 + seededRandom(`i${i}`) * 0.42
  const testPct = program.entryTest.required ? (opts.lowTest ? 0.3 : 0.42 + seededRandom(`t${i}`) * 0.5) : 0
  const year = 2008 - (i % 3)
  const cnicBase = String(34201 + (i % 9)).padStart(5, '0')
  const form = {
    personal: {
      fullName: `${fn} ${ln}`, fatherName: FATHER[i % FATHER.length], motherName: ['Shazia Bibi', 'Nasreen Akhtar', 'Rukhsana Kausar', 'Farzana Begum'][i % 4],
      dob: `${year}-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')}`, gender,
      cnic: `${cnicBase}-${String(1000000 + i * 7919).slice(0, 7)}-${gender === 'Female' ? 2 * (i % 4 + 1) : 2 * (i % 4) + 1}`,
      nationality: 'Pakistani', religion: 'Islam', domicile: district, maritalStatus: 'Single',
    },
    contact: {
      email: `${fn.toLowerCase()}.${ln.toLowerCase()}${i}@example.com`, countryCode: '+92', mobile: `3${String(10 + (i % 40)).padStart(2, '0')}-${String(4400000 + i * 3911).slice(0, 7)}`, altMobile: '',
      permanentAddress: `House ${12 + i}, Street ${(i % 9) + 1}, ${city}`, currentAddress: `House ${12 + i}, Street ${(i % 9) + 1}, ${city}`, sameAsPermanent: true,
      country: 'Pakistan', province: 'Punjab', district, city, postalCode: `50${String(700 + i).slice(-3)}`,
    },
    guardian: { name: FATHER[i % FATHER.length], relationship: 'Father', cnic: `${cnicBase}-${String(2000000 + i * 6007).slice(0, 7)}-1`, occupation: ['Teacher', 'Businessman', 'Farmer', 'Government Employee', 'Engineer'][i % 5], phone: `3${String(20 + (i % 30)).padStart(2, '0')}-${String(5500000 + i * 2711).slice(0, 7)}`, email: '', monthlyIncome: String(60000 + (i % 6) * 25000) },
    academic: {
      matric: { institute: `Government High School No. ${(i % 4) + 1}, ${city}`, board: 'BISE Gujranwala', rollNo: String(310000 + i * 37), regNo: `GRW-${2021}-${4000 + i}`, year: '2022', total: String(mTotal), obtained: String(Math.round(mTotal * mPct)), grade: mPct > 0.8 ? 'A+' : mPct > 0.7 ? 'A' : 'B', group: 'Science' },
      inter: { institute: `Punjab Group of Colleges, ${city}`, board: 'BISE Gujranwala', rollNo: String(520000 + i * 41), regNo: `GRW-${2023}-${7000 + i}`, year: '2024', total: String(iTotal), obtained: String(Math.round(iTotal * iPct)), grade: iPct > 0.8 ? 'A+' : iPct > 0.7 ? 'A' : iPct > 0.6 ? 'B' : 'C', group },
      additional: [],
      entryTest: program.entryTest.required ? { name: program.entryTest.name, rollNo: `UET-${81000 + i}`, date: '2026-12-08', total: '100', obtained: String(Math.round(100 * testPct)) } : { name: '', rollNo: '', date: '', total: '', obtained: '' },
    },
    program: { campus: DEFAULT_UNIVERSITY.campuses[i % 3 === 0 ? 1 : 0], faculty: SEED_DEPARTMENTS.find((d) => d.id === program.departmentId).faculty, departmentId: program.departmentId, degreeLevel: program.degreeLevel, programId, preferences: [], shift: program.shifts[i % program.shifts.length], category: 'Open Merit', quota: 'None' },
    documents: {},
    declaration: true,
  }
  for (const t of DOCUMENT_TYPES) {
    if (!t.required && !(t.key === 'entry_test' && program.entryTest.required)) continue
    if (opts.missingDoc === t.key) continue
    const variant = opts.variant && ['matric_result', 'inter_result'].includes(t.key) && (opts.variant !== 'tampered' || t.key === 'inter_result') ? opts.variant : 'clean'
    form.documents[t.key] = {
      name: `${t.name.replace(/[^A-Za-z0-9]+/g, '_')}${variant === 'clean' ? '' : `_${variant}`}_SAMPLE.svg`,
      size: 3000 + Math.round(seededRandom(`${i}${t.key}`) * 4000), type: 'image/svg+xml', src: null, sample: true, variant,
      meta: { producer: variant === 'tampered' ? 'Adobe Photoshop 25.1 (Windows)' : 'Board Scanner FW 3.2', modified: variant === 'tampered' },
      uploadedAt: null, verification: 'pending',
    }
  }
  return form
}

function runPipelineSync(app, db) {
  const results = {}
  for (const agent of AGENTS) {
    const config = db.agentConfig[agent.id]
    if (results.integrity?.output?.highRisk && agent.id !== 'integrity') {
      results[agent.id] = { status: 'skipped', summary: 'Skipped: Agent 1 flagged high tamper risk.', logs: [], output: {}, explanation: [] }
      continue
    }
    results[agent.id] = AGENT_RUNNERS[agent.id](app, { config, previous: results, db, closingDate: db.university.admissionCloses })
  }
  return results
}

export function buildSeed() {
  const now = Date.now()
  const adminSalt = makeSalt()
  const studentSalt = makeSalt()
  const users = [
    { id: 'usr_admin', role: 'admin', name: DEMO_ACCOUNTS.admin.name, email: DEMO_ACCOUNTS.admin.email, salt: adminSalt, passwordHash: hashPassword(DEMO_ACCOUNTS.admin.password, adminSalt), verified: true, status: 'active', designation: 'Director Admissions', universityId: 'uog-demo', roleId: 'role_super', createdAt: new Date(now - 60 * DAY).toISOString() },
    { id: 'usr_admin2', role: 'admin', name: 'Mr. Kashif Nawaz', email: 'k.nawaz@agentadmit.demo', salt: null, passwordHash: null, verified: true, status: 'pending', designation: 'Admission Officer', universityId: 'uog-demo', roleId: 'role_officer', createdAt: new Date(now - 2 * DAY).toISOString() },
    { id: 'usr_admin3', role: 'admin', name: 'Ms. Sadia Pervaiz', email: 's.pervaiz@agentadmit.demo', salt: null, passwordHash: null, verified: false, status: 'invited', designation: 'Department Coordinator (CS)', universityId: 'uog-demo', roleId: 'role_dept', createdAt: new Date(now - 1 * DAY).toISOString() },
    { id: 'usr_student', role: 'student', name: DEMO_ACCOUNTS.student.name, email: DEMO_ACCOUNTS.student.email, salt: studentSalt, passwordHash: hashPassword(DEMO_ACCOUNTS.student.password, studentSalt), verified: true, status: 'active', phone: '+92 300-0000000', createdAt: new Date(now - 9 * DAY).toISOString() },
  ]

  const agentConfig = Object.fromEntries(AGENTS.map((a) => [a.id, { ...a.defaults }]))
  const db = {
    version: 1,
    university: { ...DEFAULT_UNIVERSITY },
    universities: SAMPLE_UNIVERSITIES,
    departments: SEED_DEPARTMENTS.map((d) => ({ ...d })),
    programs: SEED_PROGRAMS.map((p) => ({ ...p })),
    rules: SEED_RULES.map((r) => ({ ...r })),
    policyDocs: SEED_POLICY_DOCS.map((d) => ({ ...d })),
    emailTemplates: SEED_TEMPLATES.map((t) => ({ ...t })),
    agentConfig,
    users,
    applications: [],
    drafts: {},
    notifications: [],
    emails: [],
    agentRuns: [],
    activity: [],
    meritLists: [],
    announcements: [
      { id: 'ann_1', title: 'Admissions open for Fall 2027', body: 'Online applications for all undergraduate programmes are now open. Submit before the closing date.', audience: 'public', pinned: true, publishedAt: new Date(now - 14 * DAY).toISOString(), status: 'published' },
      { id: 'ann_2', title: 'University Entry Test schedule', body: 'The University Entry Test for computing and engineering programmes will be held on 8 January 2027 at the Hafiz Hayat Campus.', audience: 'public', pinned: false, publishedAt: new Date(now - 7 * DAY).toISOString(), status: 'published' },
      { id: 'ann_3', title: 'Document verification now automated', body: 'Uploaded documents are pre-screened by the AgentAdmit verification pipeline. Final decisions are always made by the Admissions Committee.', audience: 'students', pinned: false, publishedAt: new Date(now - 3 * DAY).toISOString(), status: 'published' },
      { id: 'ann_4', title: 'Hostel allocation policy (draft)', body: 'Draft notice for internal review.', audience: 'public', pinned: false, publishedAt: null, status: 'draft' },
    ],
    roles: [
      { id: 'role_super', name: 'Super Administrator', description: 'Full access including branding and user management', permissions: [...PERMISSIONS] },
      { id: 'role_officer', name: 'Admission Officer', description: 'Reviews applications, runs agents and sends decisions', permissions: ['applications.view', 'applications.decide', 'agents.run', 'email.send', 'reports.view'] },
      { id: 'role_dept', name: 'Department Coordinator', description: 'Maintains department policy rules and views reports', permissions: ['applications.view', 'rag.manage', 'reports.view'] },
      { id: 'role_viewer', name: 'Auditor (Read-only)', description: 'Read-only access to applications and reports', permissions: ['applications.view', 'reports.view'] },
    ],
    sessions: [
      { id: 'ses_f27', name: 'Fall 2027', academicYear: '2027–2028', opens: '2026-12-01', closes: '2027-02-15', status: 'active' },
      { id: 'ses_s27', name: 'Spring 2027', academicYear: '2026–2027', opens: '2026-08-01', closes: '2026-10-15', status: 'closed' },
    ],
    settings: { simulateEmailFailures: true, emailFailureRate: 0.12, autoRunPipeline: true, pageSize: 10, maxRetries: 3, sender: 'admissions@example.edu.pk' },
  }

  // Fictional applicants spread across the last 40 days.
  const programIds = SEED_PROGRAMS.filter((p) => p.status === 'active').map((p) => p.id)
  const scenarios = { 3: { variant: 'tampered' }, 11: { variant: 'mismatch' }, 17: { lowMarks: true }, 23: { missingDoc: 'domicile' }, 29: { variant: 'tampered' }, 31: { lowTest: true } }
  for (let i = 0; i < 40; i++) {
    const r = seededRandom(`app${i}`)
    const programId = programIds[Math.floor(seededRandom(`prog${i}`) * programIds.length)]
    const form = makeForm(i, r, programId, scenarios[i])
    const submittedAt = new Date(now - Math.floor((i / 40) * 40 * DAY + r * DAY) - 3 * 3600000)
    const user = { id: `usr_s${i}`, role: 'student', name: form.personal.fullName, email: form.contact.email, salt: null, passwordHash: null, verified: true, status: 'active', createdAt: new Date(submittedAt.getTime() - 2 * DAY).toISOString() }
    users.push(user)
    const app = {
      id: `AA-2027-${String(10231 + i * 13).padStart(6, '0')}`, studentId: user.id, session: 'Fall 2027',
      status: 'queued', submittedAt: submittedAt.toISOString(), updatedAt: submittedAt.toISOString(),
      form, remarks: [], decision: null, pipeline: { status: 'idle' },
      history: [{ at: submittedAt.toISOString(), actor: user.name, action: 'Application submitted' }, { at: submittedAt.toISOString(), actor: 'System', action: 'Queued for agent pipeline' }],
    }
    const age = (now - submittedAt.getTime()) / DAY
    if (age > 1.5) {
      const results = runPipelineSync(app, db)
      const scorecard = buildScorecard(results)
      const ran = new Date(submittedAt.getTime() + 20 * 60000).toISOString()
      app.pipeline = { status: 'completed', startedAt: ran, completedAt: ran, results, scorecard, simulated: true }
      app.status = scorecard.recommendation === 'flagged' ? 'flagged' : 'under_review'
      app.history.push({ at: ran, actor: 'Agent Pipeline (simulated)', action: `Verification Scorecard: ${scorecard.recommendation}` })
      for (const k of Object.keys(form.documents)) form.documents[k].verification = scorecard.recommendation === 'flagged' && form.documents[k].variant !== 'clean' ? 'rejected' : 'verified'
      if (age > 8) {
        const decided = new Date(submittedAt.getTime() + 3 * DAY).toISOString()
        const decision = scorecard.recommendation === 'approved' ? 'approved' : scorecard.recommendation === 'rejected' ? 'rejected' : i % 2 ? 'documents_required' : 'flagged'
        if (decision !== 'flagged') {
          app.status = decision
          app.decision = { status: decision, by: DEMO_ACCOUNTS.admin.name, at: decided, remarks: decision === 'approved' ? 'Meets merit criteria.' : decision === 'rejected' ? 'Does not meet programme eligibility.' : 'Please re-upload a clear scan of the result card.', overrode: false }
          app.history.push({ at: decided, actor: DEMO_ACCOUNTS.admin.name, action: `Decision: ${decision.replace('_', ' ')}` })
          db.emails.push({ id: `eml_seed_${i}`, to: [{ userId: user.id, email: user.email, name: user.name }], subject: `Decision on application ${app.id}`, body: 'Templated decision email (seed).', templateId: decision === 'approved' ? 'tpl_approved' : decision === 'rejected' ? 'tpl_rejected' : 'tpl_documents_required', status: i % 9 === 0 ? 'failed' : 'sent', attempts: i % 9 === 0 ? 3 : 1, createdAt: decided, sentAt: i % 9 === 0 ? null : decided, applicationId: app.id, attachments: [], error: i % 9 === 0 ? 'SMTP 421: service not available (simulated)' : null })
        }
        app.updatedAt = decided
      } else {
        app.updatedAt = ran
      }
    }
    db.applications.push(app)
  }

  // The demo student starts with a saved draft so "Continue application" is visible.
  db.activity = [
    { id: 'act_1', at: new Date(now - 2 * 3600000).toISOString(), actor: DEMO_ACCOUNTS.admin.name, action: 'Updated rule', target: 'Engineering accreditation requirement' },
    { id: 'act_2', at: new Date(now - 5 * 3600000).toISOString(), actor: DEMO_ACCOUNTS.admin.name, action: 'Ran agent pipeline', target: db.applications[5].id },
    { id: 'act_3', at: new Date(now - 26 * 3600000).toISOString(), actor: 'System', action: 'Indexed policy document', target: 'Quota_and_Reserved_Seats.txt' },
    { id: 'act_4', at: new Date(now - 30 * 3600000).toISOString(), actor: DEMO_ACCOUNTS.admin.name, action: 'Approved application', target: db.applications[20].id },
  ]
  db.notifications.push({ id: 'ntf_w', userId: 'usr_student', title: 'Welcome to AgentAdmit', body: 'Your account is verified. Start your application when ready.', type: 'info', read: false, at: new Date(now - 9 * DAY).toISOString(), link: '/student/apply' })
  return db
}
