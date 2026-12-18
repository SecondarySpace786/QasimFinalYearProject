/** Pure helpers for the admission form: steps, validation and the eligibility preview. */
import { DOCUMENT_TYPES } from '../../config/constants'
import { EMAIL_RE, ageOn, isCnic, isPhone, validateMarks } from '../../lib/validators'
import { percentage, round } from '../../lib/utils'
import { emptyForm } from '../../services/applicationService'

export const STEPS = [
  { id: 'personal', title: 'Personal Information', short: 'Personal' },
  { id: 'contact', title: 'Contact Details', short: 'Contact' },
  { id: 'guardian', title: 'Guardian Information', short: 'Guardian' },
  { id: 'academic', title: 'Academic Record', short: 'Academic' },
  { id: 'program', title: 'Program Selection', short: 'Program' },
  { id: 'documents', title: 'Document Upload', short: 'Documents' },
  { id: 'review', title: 'Review & Submit', short: 'Review' },
]

export const EDITABLE_STATUSES = ['documents_required', 'correction_requested']

export const RELIGIONS = ['Islam', 'Christianity', 'Hinduism', 'Sikhism', 'Other']
export const NATIONALITIES = ['Pakistani', 'Pakistani (Dual Nationality)', 'Foreign National']
export const GENDERS = ['Male', 'Female', 'Other']
export const MARITAL_STATUSES = ['Single', 'Married', 'Divorced', 'Widowed']
export const RELATIONSHIPS = ['Father', 'Mother', 'Brother', 'Sister', 'Uncle', 'Grandfather', 'Spouse', 'Legal Guardian']

export const MIN_AGE = 14
export const MAX_AGE = 60
export const FIRST_YEAR = 1980
export const CURRENT_YEAR = new Date().getFullYear()

/* ---------------- Path helpers ---------------- */
export const getIn = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj)

export function setIn(obj, path, value) {
  const [key, ...rest] = path.split('.')
  const current = obj ?? {}
  const next = rest.length ? setIn(current[key], rest.join('.'), value) : value
  if (Array.isArray(current)) {
    const copy = [...current]
    copy[Number(key)] = next
    return copy
  }
  return { ...current, [key]: next }
}

/** Fills any fields missing from an older draft or application with defaults. */
export function hydrateForm(form, user) {
  const base = emptyForm(user)
  if (!form) return base
  return {
    ...base,
    ...form,
    personal: { ...base.personal, ...form.personal },
    contact: { ...base.contact, ...form.contact },
    guardian: { ...base.guardian, ...form.guardian },
    academic: {
      matric: { ...base.academic.matric, ...form.academic?.matric },
      inter: { ...base.academic.inter, ...form.academic?.inter },
      additional: form.academic?.additional || [],
      entryTest: { ...base.academic.entryTest, ...form.academic?.entryTest },
    },
    program: { ...base.program, ...form.program, preferences: form.program?.preferences || [] },
    documents: { ...form.documents },
  }
}

/* ---------------- Catalogue helpers ---------------- */
export function activeCatalog(db) {
  const departments = db.departments.filter((d) => d.status === 'active')
  const deptIds = new Set(departments.map((d) => d.id))
  const programs = db.programs.filter((p) => p.status === 'active' && deptIds.has(p.departmentId))
  return { departments, programs }
}

export const selectedProgram = (form, db) => activeCatalog(db).programs.find((p) => p.id === form.program.programId) || null

export const needsEntryTest = (form, db) => Boolean(selectedProgram(form, db)?.entryTest?.required)

/* ---------------- Documents ---------------- */
export function isDocRequired(key, form, db) {
  const type = DOCUMENT_TYPES.find((t) => t.key === key)
  if (key === 'entry_test') return needsEntryTest(form, db)
  if ((key === 'cnic_front' || key === 'cnic_back') && form.documents.bform) return false
  return Boolean(type?.required)
}

export const requiredDocKeys = (form, db) => DOCUMENT_TYPES.filter((t) => isDocRequired(t.key, form, db)).map((t) => t.key)

export function validateFile(file, type) {
  const ext = file.name.includes('.') ? file.name.split('.').pop().toLowerCase() : ''
  if (!type.formats.includes(ext)) return `Unsupported file type${ext ? ` .${ext}` : ''}. Accepted: ${type.formats.join(', ').toUpperCase()}.`
  if (!file.size) return 'The selected file is empty.'
  if (file.size > type.maxMb * 1024 * 1024) return `File is ${(file.size / 1024 / 1024).toFixed(1)} MB; the maximum is ${type.maxMb} MB.`
  return ''
}

/* ---------------- Validation ---------------- */
const NAME_RE = /^[A-Za-z][A-Za-z .'-]{1,79}$/
const req = (v, msg = 'This field is required') => (String(v ?? '').trim() ? '' : msg)
const name = (v) => req(v) || (NAME_RE.test(v.trim()) ? '' : 'Use letters, spaces, dots and hyphens only')
const cnic = (v) => req(v) || (isCnic(v) ? '' : 'Enter 13 digits in the format 12345-1234567-1')
const phone = (v, code) => (isPhone(v, code) ? '' : code === '+92' ? 'Enter a valid mobile number, e.g. 300-1234567' : 'Enter 7 to 12 digits')
const year = (v) => req(v) || (Number(v) >= FIRST_YEAR && Number(v) <= CURRENT_YEAR ? '' : `Enter a year between ${FIRST_YEAR} and ${CURRENT_YEAR}`)
const positive = (v) => req(v) || (Number(v) > 0 ? '' : 'Must be greater than zero')

function collect(rules) {
  const out = {}
  for (const [path, msg] of rules) if (msg) out[path] = msg
  return out
}

function validatePersonal(form) {
  const p = form.personal
  const age = ageOn(p.dob)
  return collect([
    ['personal.fullName', name(p.fullName)],
    ['personal.fatherName', name(p.fatherName)],
    ['personal.motherName', name(p.motherName)],
    ['personal.dob', req(p.dob) || (age < MIN_AGE || age > MAX_AGE ? `Applicant must be between ${MIN_AGE} and ${MAX_AGE} years old` : '')],
    ['personal.gender', req(p.gender)],
    ['personal.cnic', cnic(p.cnic)],
    ['personal.nationality', req(p.nationality)],
    ['personal.religion', req(p.religion)],
    ['personal.domicile', req(p.domicile)],
    ['personal.maritalStatus', req(p.maritalStatus)],
    ['documents.photo', form.documents.photo ? '' : 'Upload a passport-size photograph or use a sample'],
  ])
}

function validateContact(form) {
  const c = form.contact
  const pk = c.country.trim().toLowerCase() === 'pakistan'
  return collect([
    ['contact.email', req(c.email) || (EMAIL_RE.test(c.email) ? '' : 'Enter a valid email address')],
    ['contact.mobile', req(c.mobile) || phone(c.mobile, c.countryCode)],
    ['contact.altMobile', c.altMobile ? phone(c.altMobile, c.countryCode) : ''],
    ['contact.permanentAddress', req(c.permanentAddress) || (c.permanentAddress.trim().length < 10 ? 'Enter a complete address' : '')],
    ['contact.currentAddress', c.sameAsPermanent ? '' : req(c.currentAddress) || (c.currentAddress.trim().length < 10 ? 'Enter a complete address' : '')],
    ['contact.country', req(c.country)],
    ['contact.province', req(c.province)],
    ['contact.district', req(c.district)],
    ['contact.city', req(c.city)],
    ['contact.postalCode', c.postalCode && pk && !/^\d{5}$/.test(c.postalCode) ? 'Pakistani postal codes have 5 digits' : ''],
  ])
}

function validateGuardian(form) {
  const g = form.guardian
  return collect([
    ['guardian.name', name(g.name)],
    ['guardian.relationship', req(g.relationship)],
    ['guardian.cnic', cnic(g.cnic) || (g.cnic === form.personal.cnic ? 'Guardian CNIC must differ from the applicant’s' : '')],
    ['guardian.occupation', req(g.occupation)],
    ['guardian.phone', req(g.phone) || phone(g.phone, '+92')],
    ['guardian.email', g.email && !EMAIL_RE.test(g.email) ? 'Enter a valid email address' : ''],
    ['guardian.monthlyIncome', g.monthlyIncome !== '' && !(Number(g.monthlyIncome) >= 0) ? 'Enter a valid amount' : ''],
  ])
}

const qualificationRules = (prefix, q) => [
  [`${prefix}.institute`, req(q.institute)],
  [`${prefix}.board`, req(q.board)],
  [`${prefix}.rollNo`, req(q.rollNo)],
  [`${prefix}.year`, year(q.year)],
  [`${prefix}.total`, positive(q.total)],
  [`${prefix}.obtained`, req(q.obtained) || validateMarks(q.obtained, q.total)],
  [`${prefix}.grade`, req(q.grade)],
  [`${prefix}.group`, req(q.group)],
]

function entryTestRules(t, required) {
  const filled = [t.name, t.rollNo, t.date, t.total, t.obtained].some((v) => String(v).trim())
  if (!required && !filled) return []
  return [
    ['academic.entryTest.name', req(t.name)],
    ['academic.entryTest.rollNo', req(t.rollNo)],
    ['academic.entryTest.date', req(t.date)],
    ['academic.entryTest.total', positive(t.total)],
    ['academic.entryTest.obtained', req(t.obtained) || validateMarks(t.obtained, t.total)],
  ]
}

function validateAcademic(form, db) {
  const { matric, inter, additional, entryTest } = form.academic
  const order = matric.year && inter.year && Number(inter.year) <= Number(matric.year) ? 'Intermediate must be passed after Matric' : ''
  return collect([
    ...qualificationRules('academic.matric', matric),
    ...qualificationRules('academic.inter', inter),
    ['academic.inter.year', year(inter.year) || order],
    ...additional.flatMap((row, i) => [
      [`academic.additional.${i}.qualification`, req(row.qualification)],
      [`academic.additional.${i}.institute`, req(row.institute)],
      [`academic.additional.${i}.year`, year(row.year)],
      [`academic.additional.${i}.obtained`, validateMarks(row.obtained, row.total)],
    ]),
    ...entryTestRules(entryTest, needsEntryTest(form, db)),
  ])
}

function validateProgram(form, db) {
  const pr = form.program
  const program = selectedProgram(form, db)
  const t = form.academic.entryTest
  const testMissing = program?.entryTest?.required && !(t.name && t.rollNo && t.date && t.total && t.obtained)
  const prefs = pr.preferences.filter(Boolean)
  return collect([
    ['program.campus', req(pr.campus)],
    ['program.faculty', req(pr.faculty)],
    ['program.departmentId', req(pr.departmentId)],
    ['program.degreeLevel', req(pr.degreeLevel)],
    ['program.programId', req(pr.programId) || (program ? '' : 'This programme is no longer offered. Please choose another.')],
    ['program.shift', req(pr.shift) || (program && !program.shifts.includes(pr.shift) ? 'This shift is not offered for the selected programme' : '')],
    ['program.category', req(pr.category)],
    ['program.quota', req(pr.quota)],
    ['program.preferences', prefs.some((id) => !activeCatalog(db).programs.some((p) => p.id === id))
      ? 'A saved preference is no longer offered. Please choose again.'
      : prefs.includes(pr.programId) || new Set(prefs).size !== prefs.length ? 'Preferences must be different programmes' : ''],
    ['program.entryTest', testMissing ? `${program.name} requires a ${program.entryTest.name} result. Add it in Step 4 (Academic Record).` : ''],
  ])
}

function validateDocuments(form, db) {
  return collect(requiredDocKeys(form, db).map((key) => [`documents.${key}`, form.documents[key] ? '' : 'Required document missing']))
}

const validateReview = (form) => collect([['declaration', form.declaration ? '' : 'You must accept the declaration to submit']])

const VALIDATORS = {
  personal: validatePersonal, contact: validateContact, guardian: validateGuardian, academic: validateAcademic,
  program: validateProgram, documents: validateDocuments, review: validateReview,
}

/** Returns `{ [stepId]: { [path]: message } }` for the whole form. */
export const validateAll = (form, db) => Object.fromEntries(STEPS.map((s) => [s.id, VALIDATORS[s.id](form, db)]))

/* ---------------- Eligibility preview ---------------- */
const SUBJECT_COVERAGE = {
  Mathematics: ['Pre-Engineering', 'ICS (Computer Science)', 'ICS (Statistics)', 'General Science', 'A-Level', 'Science', 'Arts'],
  Physics: ['Pre-Engineering', 'Pre-Medical', 'ICS (Computer Science)', 'General Science', 'A-Level', 'Science'],
}

const pct = (q) => percentage(q.obtained, q.total)

/** Mirrors the Policy & Eligibility agent's arithmetic so applicants can see where they stand. */
export function eligibilityPreview(program, academic, db) {
  if (!program) return null
  const { matric, inter, entryTest } = academic
  const general = db.rules?.find((r) => r.id === 'rule_gen_min' && r.enabled)
  const minPct = Math.max(program.minPercentage || 0, general?.params?.minPercentage || 0)
  const matricPct = pct(matric)
  const interPct = pct(inter)
  const testPct = pct(entryTest)
  const status = (value, pass) => (value === '' ? 'missing' : pass ? 'pass' : 'fail')
  const criteria = [
    { label: `Intermediate ≥ ${minPct}%`, detail: interPct === '' ? 'Enter Intermediate marks' : `${interPct}%`, status: status(interPct, interPct >= minPct) },
    ...(program.requiredSubjects || []).map((s) => ({
      label: `Subject: ${s}`,
      detail: inter.group || 'Select Intermediate group',
      status: status(inter.group || '', (SUBJECT_COVERAGE[s] || []).includes(inter.group)),
    })),
  ]
  if (program.entryTest?.required) {
    criteria.push({ label: `${program.entryTest.name} ≥ ${program.entryTest.minScore}%`, detail: testPct === '' ? 'Enter entry test result' : `${testPct}%`, status: status(testPct, testPct >= program.entryTest.minScore) })
  }
  const w = program.merit || { matric: 25, inter: 75, test: 0 }
  const aggregate = round(((Number(matricPct) || 0) * w.matric + (Number(interPct) || 0) * w.inter + (Number(testPct) || 0) * w.test) / 100, 2)
  const overall = criteria.some((c) => c.status === 'fail') ? 'fail' : criteria.some((c) => c.status === 'missing') ? 'missing' : 'pass'
  return { criteria, weights: w, matricPct, interPct, testPct, aggregate, overall }
}
