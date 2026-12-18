/** Demonstration academic catalogue. Admins can edit all of it from the dashboard. */
const at = '2026-11-20T09:00:00.000Z'

export const FACULTIES = [
  'Faculty of Computing & IT',
  'Faculty of Engineering & Technology',
  'Faculty of Management & Administrative Sciences',
  'Faculty of Sciences',
  'Faculty of Arts',
]

export const SEED_DEPARTMENTS = [
  { id: 'dep_cs', code: 'CS', name: 'Computer Science', faculty: FACULTIES[0], hod: 'Dr. Sana Rauf', description: 'Foundations of computing, algorithms, intelligent systems and software.', status: 'active', createdAt: at },
  { id: 'dep_se', code: 'SE', name: 'Software Engineering', faculty: FACULTIES[0], hod: 'Dr. Imran Saeed', description: 'Engineering discipline for building reliable, maintainable software systems.', status: 'active', createdAt: at },
  { id: 'dep_it', code: 'IT', name: 'Information Technology', faculty: FACULTIES[0], hod: 'Dr. Farah Javed', description: 'Applied computing, networks, cloud and data-driven systems.', status: 'active', createdAt: at },
  { id: 'dep_ee', code: 'EE', name: 'Electrical Engineering', faculty: FACULTIES[1], hod: 'Engr. Dr. Kamran Ali', description: 'Power, electronics, communication and control systems.', status: 'active', createdAt: at },
  { id: 'dep_ba', code: 'BA', name: 'Business Administration', faculty: FACULTIES[2], hod: 'Dr. Hina Aslam', description: 'Management, finance, marketing and entrepreneurship.', status: 'active', createdAt: at },
  { id: 'dep_math', code: 'MATH', name: 'Mathematics', faculty: FACULTIES[3], hod: 'Dr. Tariq Mehmood', description: 'Pure and applied mathematics, statistics and modelling.', status: 'active', createdAt: at },
  { id: 'dep_phy', code: 'PHY', name: 'Physics', faculty: FACULTIES[3], hod: 'Dr. Nadia Shah', description: 'Theoretical and experimental physics.', status: 'active', createdAt: at },
  { id: 'dep_eng', code: 'ENG', name: 'English Language & Literature', faculty: FACULTIES[4], hod: 'Dr. Usman Riaz', description: 'Literature, linguistics and communication.', status: 'active', createdAt: at },
  { id: 'dep_psy', code: 'PSY', name: 'Psychology', faculty: FACULTIES[4], hod: 'Dr. Maryam Iqbal', description: 'Clinical, counselling and organisational psychology.', status: 'inactive', createdAt: at },
]

const program = (p) => ({
  durationYears: 4,
  degreeLevel: 'BS',
  shifts: ['Morning', 'Evening'],
  session: 'Fall 2027',
  status: 'active',
  requiredSubjects: [],
  entryTest: { required: false, name: '', minScore: 0 },
  merit: { matric: 25, inter: 75, test: 0 },
  fee: { admission: 25000, semester: 65000 },
  createdAt: at,
  ...p,
})

export const SEED_PROGRAMS = [
  program({ id: 'prg_bscs', name: 'BS Computer Science', departmentId: 'dep_cs', seats: 120, minPercentage: 50, requiredSubjects: ['Mathematics'], entryTest: { required: true, name: 'University Entry Test', minScore: 40 }, merit: { matric: 10, inter: 40, test: 50 }, fee: { admission: 30000, semester: 85000 } }),
  program({ id: 'prg_bsai', name: 'BS Artificial Intelligence', departmentId: 'dep_cs', seats: 60, minPercentage: 55, requiredSubjects: ['Mathematics'], entryTest: { required: true, name: 'University Entry Test', minScore: 45 }, merit: { matric: 10, inter: 40, test: 50 }, fee: { admission: 30000, semester: 90000 }, shifts: ['Morning'] }),
  program({ id: 'prg_mscs', name: 'MS Computer Science', departmentId: 'dep_cs', degreeLevel: 'MS', durationYears: 2, seats: 30, minPercentage: 60, entryTest: { required: true, name: 'GAT (General)', minScore: 50 }, merit: { matric: 0, inter: 50, test: 50 }, fee: { admission: 35000, semester: 95000 }, shifts: ['Evening'] }),
  program({ id: 'prg_bsse', name: 'BS Software Engineering', departmentId: 'dep_se', seats: 100, minPercentage: 50, requiredSubjects: ['Mathematics'], entryTest: { required: true, name: 'University Entry Test', minScore: 40 }, merit: { matric: 10, inter: 40, test: 50 }, fee: { admission: 30000, semester: 85000 } }),
  program({ id: 'prg_bsit', name: 'BS Information Technology', departmentId: 'dep_it', seats: 100, minPercentage: 45, requiredSubjects: ['Mathematics'], fee: { admission: 25000, semester: 75000 } }),
  program({ id: 'prg_bsds', name: 'BS Data Science', departmentId: 'dep_it', seats: 50, minPercentage: 50, requiredSubjects: ['Mathematics'], entryTest: { required: true, name: 'University Entry Test', minScore: 40 }, merit: { matric: 10, inter: 40, test: 50 }, shifts: ['Morning'] }),
  program({ id: 'prg_bsee', name: 'BS Electrical Engineering', departmentId: 'dep_ee', seats: 80, minPercentage: 60, requiredSubjects: ['Mathematics', 'Physics'], entryTest: { required: true, name: 'ECAT', minScore: 33 }, merit: { matric: 10, inter: 40, test: 50 }, fee: { admission: 35000, semester: 95000 }, shifts: ['Morning'] }),
  program({ id: 'prg_bba', name: 'BBA (Hons)', departmentId: 'dep_ba', seats: 120, minPercentage: 45, fee: { admission: 25000, semester: 70000 } }),
  program({ id: 'prg_bsaf', name: 'BS Accounting & Finance', departmentId: 'dep_ba', seats: 60, minPercentage: 45 }),
  program({ id: 'prg_bsmath', name: 'BS Mathematics', departmentId: 'dep_math', seats: 60, minPercentage: 45, requiredSubjects: ['Mathematics'], fee: { admission: 20000, semester: 45000 } }),
  program({ id: 'prg_bsphy', name: 'BS Physics', departmentId: 'dep_phy', seats: 60, minPercentage: 45, requiredSubjects: ['Physics', 'Mathematics'], fee: { admission: 20000, semester: 45000 } }),
  program({ id: 'prg_bseng', name: 'BS English Language & Literature', departmentId: 'dep_eng', seats: 80, minPercentage: 45, fee: { admission: 20000, semester: 42000 } }),
  program({ id: 'prg_bspsy', name: 'BS Applied Psychology', departmentId: 'dep_psy', seats: 50, minPercentage: 50, status: 'inactive' }),
]

const rule = (r) => ({
  enabled: true,
  version: 1,
  updatedAt: at,
  updatedBy: 'System Seed',
  history: [],
  departmentId: null,
  programId: null,
  ...r,
})

export const SEED_RULES = [
  rule({ id: 'rule_gen_min', title: 'General minimum qualification', category: 'Minimum Marks', text: 'Applicants for all BS programmes must hold an Intermediate (HSSC) or equivalent qualification with at least 45% marks. Programme-specific minimums override this general rule where higher.', params: { minPercentage: 45 } }),
  rule({ id: 'rule_cs_min', title: 'Computer Science minimum marks', category: 'Minimum Marks', departmentId: 'dep_cs', text: 'BS Computer Science requires at least 50% marks in Intermediate with Mathematics. BS Artificial Intelligence requires at least 55%.', params: { minPercentage: 50 } }),
  rule({ id: 'rule_cs_subj', title: 'Mathematics requirement for computing', category: 'Subject Requirements', departmentId: 'dep_cs', text: 'Applicants without Mathematics at Intermediate level must pass deficiency courses in Mathematics of 6 credit hours within the first year, as per HEC computing curriculum.', params: { subjects: ['Mathematics'] } }),
  rule({ id: 'rule_cs_test', title: 'Computing entry test', category: 'Entry Test Requirements', departmentId: 'dep_cs', text: 'A University Entry Test score of at least 40% is required for computing programmes. The entry test carries 50% weight in the merit aggregate.', params: { minScore: 40 } }),
  rule({ id: 'rule_merit_computing', title: 'Computing merit formula', category: 'Merit Calculation', departmentId: 'dep_cs', text: 'Merit aggregate = 10% Matric percentage + 40% Intermediate percentage + 50% Entry Test percentage. Ties are broken by Intermediate marks, then by age (younger first).', params: { matric: 10, inter: 40, test: 50 } }),
  rule({ id: 'rule_se_min', title: 'Software Engineering eligibility', category: 'Department Eligibility', departmentId: 'dep_se', text: 'BS Software Engineering requires at least 50% in Intermediate (Pre-Engineering or ICS) and an entry test score of at least 40%.', params: { minPercentage: 50, minScore: 40 } }),
  rule({ id: 'rule_it_min', title: 'Information Technology eligibility', category: 'Department Eligibility', departmentId: 'dep_it', text: 'BS Information Technology requires at least 45% in Intermediate with Mathematics. BS Data Science requires 50% and an entry test.', params: { minPercentage: 45 } }),
  rule({ id: 'rule_ee_min', title: 'Engineering accreditation requirement', category: 'Department Eligibility', departmentId: 'dep_ee', text: 'As required by the engineering accreditation council, BS Electrical Engineering requires at least 60% in HSSC Pre-Engineering with Physics and Mathematics, and a valid ECAT score of at least 33%.', params: { minPercentage: 60, minScore: 33, subjects: ['Physics', 'Mathematics'] } }),
  rule({ id: 'rule_ba_min', title: 'Business programmes eligibility', category: 'Department Eligibility', departmentId: 'dep_ba', text: 'BBA (Hons) and BS Accounting & Finance accept any Intermediate group with at least 45% marks. Merit = 25% Matric + 75% Intermediate.', params: { minPercentage: 45, matric: 25, inter: 75 } }),
  rule({ id: 'rule_age', title: 'Upper age limit', category: 'Age Requirements', text: 'Applicants for BS programmes in the morning shift should not be older than 24 years on the closing date of admissions. No age limit applies to evening programmes.', params: { maxAge: 24 } }),
  rule({ id: 'rule_docs', title: 'Mandatory documents', category: 'Required Documents', text: 'A complete application must include a photograph, Matric and Intermediate result cards, applicant CNIC or B-Form (both sides), guardian CNIC and domicile certificate. Applications with missing mandatory documents are marked Documents Required.', params: {} }),
  rule({ id: 'rule_quota', title: 'Reserved quota seats', category: 'Admission Quota', text: 'Each programme reserves 2% of seats for disabled persons, 2% for sports, 1% for Hafiz-e-Quran and 2% for minorities. Hafiz-e-Quran applicants receive 20 additional marks in the merit aggregate after verification.', params: { disabled: 2, sports: 2, hafiz: 1, minorities: 2 } }),
  rule({ id: 'rule_tamper', title: 'Altered documents', category: 'Required Documents', text: 'Any document showing signs of alteration is referred to the Admissions Committee for manual verification against board records. Confirmed tampering results in rejection.', params: {} }),
]

export const SEED_POLICY_DOCS = [
  { id: 'pdoc_1', name: 'Admission_Policy_2027.pdf', type: 'application/pdf', size: 482113, uploadedAt: '2026-11-21T10:12:00.000Z', status: 'indexed', chunks: 42, uploadedBy: 'System Seed' },
  { id: 'pdoc_2', name: 'Computing_Faculty_Eligibility.docx', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', size: 96410, uploadedAt: '2026-11-22T08:40:00.000Z', status: 'indexed', chunks: 14, uploadedBy: 'System Seed' },
  { id: 'pdoc_3', name: 'Quota_and_Reserved_Seats.txt', type: 'text/plain', size: 8120, uploadedAt: '2026-11-22T08:41:00.000Z', status: 'indexed', chunks: 6, uploadedBy: 'System Seed' },
]
