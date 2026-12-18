export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { id: 'upper', label: 'One uppercase letter', test: (p) => /[A-Z]/.test(p) },
  { id: 'lower', label: 'One lowercase letter', test: (p) => /[a-z]/.test(p) },
  { id: 'number', label: 'One number', test: (p) => /\d/.test(p) },
  { id: 'special', label: 'One special character', test: (p) => /[^A-Za-z0-9]/.test(p) },
]

export function passwordStrength(pw = '') {
  const passed = PASSWORD_RULES.filter((r) => r.test(pw)).length
  let score = passed
  if (pw.length >= 12) score += 1
  if (pw.length >= 16) score += 1
  const levels = [
    { min: 0, label: 'Too weak', color: 'bg-red-500' },
    { min: 3, label: 'Weak', color: 'bg-orange-500' },
    { min: 5, label: 'Good', color: 'bg-gold-500' },
    { min: 6, label: 'Strong', color: 'bg-emerald-500' },
    { min: 7, label: 'Excellent', color: 'bg-emerald-600' },
  ]
  const level = [...levels].reverse().find((l) => score >= l.min)
  return { score, max: 7, passed, allPassed: passed === PASSWORD_RULES.length, ...level }
}

export const validatePassword = (pw) =>
  PASSWORD_RULES.every((r) => r.test(pw)) ? '' : 'Password does not meet all requirements'

/** Formats digits as #####-#######-# */
export function formatCnic(value = '') {
  const d = value.replace(/\D/g, '').slice(0, 13)
  if (d.length <= 5) return d
  if (d.length <= 12) return `${d.slice(0, 5)}-${d.slice(5)}`
  return `${d.slice(0, 5)}-${d.slice(5, 12)}-${d.slice(12)}`
}
export const isCnic = (v = '') => /^\d{5}-\d{7}-\d$/.test(v)

/** Local mobile part: 3xx-xxxxxxx for Pakistan, digits only elsewhere. */
export function formatPhone(value = '', countryCode = '+92') {
  const d = value.replace(/\D/g, '').slice(0, countryCode === '+92' ? 10 : 12)
  if (countryCode === '+92' && d.length > 3) return `${d.slice(0, 3)}-${d.slice(3)}`
  return d
}
export const isPhone = (v = '', countryCode = '+92') => {
  const d = v.replace(/\D/g, '')
  return countryCode === '+92' ? /^3\d{9}$/.test(d) : d.length >= 7 && d.length <= 12
}

export function validateMarks(obtained, total) {
  if (obtained === '' || total === '') return ''
  const o = Number(obtained)
  const t = Number(total)
  if (Number.isNaN(o) || Number.isNaN(t)) return 'Marks must be numbers'
  if (t <= 0) return 'Total marks must be greater than zero'
  if (o < 0) return 'Obtained marks cannot be negative'
  if (o > t) return 'Obtained marks cannot exceed total marks'
  return ''
}

export function ageOn(dob, onDate = new Date()) {
  if (!dob) return null
  const b = new Date(dob)
  let age = onDate.getFullYear() - b.getFullYear()
  const m = onDate.getMonth() - b.getMonth()
  if (m < 0 || (m === 0 && onDate.getDate() < b.getDate())) age--
  return age
}

/** Levenshtein-based similarity in 0..1, used by the simulated Cross-Verification agent. */
export function similarity(a = '', b = '') {
  const s = a.toLowerCase().replace(/\s+/g, ' ').trim()
  const t = b.toLowerCase().replace(/\s+/g, ' ').trim()
  if (!s && !t) return 1
  const dp = Array.from({ length: s.length + 1 }, (_, i) => [i])
  for (let j = 1; j <= t.length; j++) dp[0][j] = j
  for (let i = 1; i <= s.length; i++) {
    for (let j = 1; j <= t.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (s[i - 1] === t[j - 1] ? 0 : 1))
    }
  }
  return 1 - dp[s.length][t.length] / Math.max(s.length, t.length)
}
