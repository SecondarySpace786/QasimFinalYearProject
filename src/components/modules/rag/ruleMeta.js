export const SUBJECTS = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'Computer Science', 'Statistics', 'Economics', 'English']

export const QUOTA_KEYS = [
  ['disabled', 'Disabled persons'],
  ['sports', 'Sports'],
  ['hafiz', 'Hafiz-e-Quran'],
  ['minorities', 'Minorities'],
]

/** Each category declares the structured parameters Agent 4 reads deterministically. */
export const RULE_CATEGORIES = {
  'Minimum Marks': { fields: ['minPercentage'], usage: 'Agent 4 compares the applicant’s Intermediate percentage with minPercentage. The higher of the general and programme minimum applies.' },
  'Subject Requirements': { fields: ['subjects'], usage: 'Agent 4 checks the Intermediate subject group extracted by Agent 2 for every listed subject.' },
  'Age Requirements': { fields: ['maxAge'], usage: 'Agent 4 computes age on the admission closing date from the verified date of birth and compares it with maxAge.' },
  'Entry Test Requirements': { fields: ['minScore'], usage: 'Agent 4 converts the entry test score to a percentage and checks it is at least minScore.' },
  'Merit Calculation': { fields: ['weights'], usage: 'Agent 4 computes the merit aggregate in deterministic Python arithmetic using these weights; the LLM never calculates numbers.' },
  'Department Eligibility': { fields: ['minPercentage', 'minScore', 'subjects'], usage: 'Retrieved only for applicants of this department; every listed threshold must be satisfied.' },
  'Required Documents': { fields: [], usage: 'Cited in the scorecard when Agent 1 reports a missing mandatory document; the application is routed to Documents Required.' },
  'Admission Quota': { fields: ['quota'], usage: 'Used during seat allocation: the listed percentage of seats is reserved per quota before open-merit allocation.' },
}

export const CATEGORY_NAMES = Object.keys(RULE_CATEGORIES)

export const CATEGORY_DEFAULTS = {
  'Minimum Marks': { minPercentage: 45 },
  'Subject Requirements': { subjects: ['Mathematics'] },
  'Age Requirements': { maxAge: 24 },
  'Entry Test Requirements': { minScore: 40 },
  'Merit Calculation': { matric: 10, inter: 40, test: 50 },
  'Department Eligibility': { minPercentage: 50, minScore: 40, subjects: [] },
  'Required Documents': {},
  'Admission Quota': { disabled: 2, sports: 2, hafiz: 1, minorities: 2 },
}

export const EMPTY_RULE = {
  title: '', category: 'Minimum Marks', departmentId: '', programId: '', text: '', enabled: true, params: { minPercentage: 45 },
}

/** Returns field errors for a rule draft; empty object when valid. */
export function validateRule(r) {
  const e = {}
  if (!r.title.trim()) e.title = 'Title is required'
  if (r.text.trim().length < 20) e.text = 'Describe the rule in at least 20 characters'
  const fields = RULE_CATEGORIES[r.category].fields
  const p = r.params
  const pct = (v) => v === '' || v == null || Number.isNaN(Number(v)) || v < 0 || v > 100
  if (fields.includes('minPercentage') && pct(p.minPercentage)) e.minPercentage = 'Enter a percentage between 0 and 100'
  if (fields.includes('minScore') && pct(p.minScore ?? 0)) e.minScore = 'Enter a score between 0 and 100'
  if (fields.includes('maxAge') && !(p.maxAge >= 15 && p.maxAge <= 80)) e.maxAge = 'Enter an age between 15 and 80'
  if (fields.includes('subjects') && r.category === 'Subject Requirements' && !p.subjects?.length) e.subjects = 'Select at least one subject'
  if (fields.includes('weights')) {
    const sum = (Number(p.matric) || 0) + (Number(p.inter) || 0) + (Number(p.test) || 0)
    if (sum !== 100) e.weights = `Weights must sum to 100 (currently ${sum})`
  }
  if (fields.includes('quota') && QUOTA_KEYS.some(([k]) => pct(p[k] ?? 0))) e.quota = 'Each quota must be between 0 and 100%'
  return e
}

/** Human-readable summary of structured params, used in cards and diffs. */
export function describeParams(params = {}) {
  const out = []
  if (params.minPercentage != null && params.minPercentage !== '') out.push(`Min marks ${params.minPercentage}%`)
  if (params.minScore != null && params.minScore !== '') out.push(`Min test ${params.minScore}%`)
  if (params.maxAge) out.push(`Max age ${params.maxAge}`)
  if (params.subjects?.length) out.push(`Subjects: ${params.subjects.join(', ')}`)
  if (params.matric != null || params.inter != null) out.push(`Merit ${params.matric ?? 0}/${params.inter ?? 0}/${params.test ?? 0}`)
  for (const [k, l] of QUOTA_KEYS) if (params[k] != null) out.push(`${l} ${params[k]}%`)
  return out
}
