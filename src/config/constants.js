export const APP_NAME = 'AgentAdmit'
export const STORAGE_KEY = 'agentadmit:db:v1'
export const SESSION_KEY = 'agentadmit:session'

/** Application lifecycle. `tone` maps to Badge colours. */
export const STATUS = {
  draft: { label: 'Draft', tone: 'neutral' },
  submitted: { label: 'Submitted', tone: 'royal' },
  queued: { label: 'Queued for Agents', tone: 'royal' },
  processing: { label: 'AI Processing', tone: 'violet' },
  under_review: { label: 'Under Review', tone: 'gold' },
  flagged: { label: 'Flagged for Manual Review', tone: 'orange' },
  documents_required: { label: 'Documents Required', tone: 'orange' },
  correction_requested: { label: 'Correction Requested', tone: 'orange' },
  approved: { label: 'Approved', tone: 'emerald' },
  rejected: { label: 'Rejected', tone: 'red' },
}
export const STATUS_KEYS = Object.keys(STATUS)

/** Scorecard recommendations defined in the proposal (§3, §6). */
export const RECOMMENDATION = {
  approved: { label: 'Approved', tone: 'emerald' },
  rejected: { label: 'Rejected', tone: 'red' },
  flagged: { label: 'Flagged for Manual Review', tone: 'orange' },
}

export const STUDENT_TIMELINE = [
  { key: 'submitted', label: 'Application Submitted' },
  { key: 'queued', label: 'Queued for Verification' },
  { key: 'processing', label: 'AI Document Verification' },
  { key: 'under_review', label: 'Admissions Committee Review' },
  { key: 'decision', label: 'Final Decision' },
]

export const DOCUMENT_TYPES = [
  { key: 'photo', name: 'Passport Size Photograph', required: true, formats: ['jpg', 'jpeg', 'png'], maxMb: 2, where: 'Recent photograph with a plain light background (Step 1 and Step 6).', ocr: false },
  { key: 'matric_result', name: 'Matric / SSC Result Card', required: true, formats: ['pdf', 'jpg', 'jpeg', 'png'], maxMb: 5, where: 'Detailed marks certificate issued by your examination board.', ocr: true },
  { key: 'matric_cert', name: 'Matric / SSC Certificate', required: true, formats: ['pdf', 'jpg', 'jpeg', 'png'], maxMb: 5, where: 'Pass certificate / sanad issued by your board.', ocr: false },
  { key: 'inter_result', name: 'Intermediate / HSSC Result Card', required: true, formats: ['pdf', 'jpg', 'jpeg', 'png'], maxMb: 5, where: 'Detailed marks certificate. Part-I result is accepted if awaiting final result.', ocr: true },
  { key: 'inter_cert', name: 'Intermediate / HSSC Certificate', required: false, formats: ['pdf', 'jpg', 'jpeg', 'png'], maxMb: 5, where: 'Upload once issued by the board; required before enrolment.', ocr: false },
  { key: 'cnic_front', name: 'CNIC — Front Side', required: true, formats: ['jpg', 'jpeg', 'png', 'pdf'], maxMb: 3, where: 'Applicants aged 18+ upload their own CNIC.', ocr: true },
  { key: 'cnic_back', name: 'CNIC — Back Side', required: true, formats: ['jpg', 'jpeg', 'png', 'pdf'], maxMb: 3, where: 'Back side of the same CNIC.', ocr: false },
  { key: 'bform', name: 'B-Form (if under 18)', required: false, formats: ['pdf', 'jpg', 'jpeg', 'png'], maxMb: 3, where: 'Only for applicants without a CNIC.', ocr: false },
  { key: 'guardian_cnic', name: "Father's / Guardian's CNIC", required: true, formats: ['jpg', 'jpeg', 'png', 'pdf'], maxMb: 3, where: 'CNIC of the guardian named in Step 3.', ocr: false },
  { key: 'domicile', name: 'Domicile Certificate', required: true, formats: ['pdf', 'jpg', 'jpeg', 'png'], maxMb: 3, where: 'Required for quota and provincial seat allocation.', ocr: false },
  { key: 'character', name: 'Character Certificate', required: false, formats: ['pdf', 'jpg', 'jpeg', 'png'], maxMb: 3, where: 'Issued by the last institution attended.', ocr: false },
  { key: 'entry_test', name: 'Entry Test Result', required: false, formats: ['pdf', 'jpg', 'jpeg', 'png'], maxMb: 3, where: 'Required for programmes with an entry test requirement.', ocr: true },
  { key: 'equivalence', name: 'Equivalence Certificate (O/A-Level)', required: false, formats: ['pdf', 'jpg', 'jpeg', 'png'], maxMb: 5, where: 'IBCC equivalence for O/A-Level or foreign qualifications.', ocr: true },
  { key: 'additional', name: 'Additional Supporting Documents', required: false, formats: ['pdf', 'jpg', 'jpeg', 'png', 'docx'], maxMb: 5, where: 'Hafiz-e-Quran, sports, disability or other supporting certificates.', ocr: false },
]

export const DEGREE_LEVELS = ['BS', 'BBA', 'BEd', 'MS', 'MPhil', 'PhD']
export const ADMISSION_CATEGORIES = ['Open Merit', 'Self Finance', 'Overseas Pakistani', 'Reserved Quota']
export const QUOTAS = ['None', 'Disabled Persons', 'Sports', 'Hafiz-e-Quran', 'Minorities', 'Employees’ Children', 'FATA / Ex-FATA', 'Balochistan']
export const BOARDS = ['BISE Gujranwala', 'BISE Lahore', 'BISE Rawalpindi', 'BISE Faisalabad', 'BISE Sargodha', 'Federal Board (FBISE)', 'Cambridge (CIE)', 'Aga Khan Board', 'Other']
export const PROVINCES = ['Punjab', 'Sindh', 'Khyber Pakhtunkhwa', 'Balochistan', 'Islamabad Capital Territory', 'Gilgit-Baltistan', 'Azad Jammu & Kashmir']
export const COUNTRY_CODES = [
  { code: '+92', label: 'Pakistan (+92)' }, { code: '+971', label: 'UAE (+971)' }, { code: '+966', label: 'Saudi Arabia (+966)' },
  { code: '+44', label: 'United Kingdom (+44)' }, { code: '+1', label: 'USA / Canada (+1)' },
]
export const SUBJECT_GROUPS = ['Pre-Engineering', 'Pre-Medical', 'ICS (Computer Science)', 'ICS (Statistics)', 'I.Com', 'FA (Humanities)', 'FA (IT)', 'General Science', 'Science', 'Arts', 'A-Level']
export const GRADES = ['A+', 'A', 'B', 'C', 'D', 'E']

export const PERMISSIONS = [
  'applications.view', 'applications.decide', 'agents.run', 'agents.configure', 'rag.manage',
  'catalog.manage', 'email.send', 'branding.manage', 'users.manage', 'reports.view',
]
