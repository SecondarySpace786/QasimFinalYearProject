import { RECOMMENDATION, STATUS } from '../../../config/constants'
import { round } from '../../../lib/utils'

/** Validated categorical order (fixed, never cycled). */
export const SERIES = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17']
/** Outcome colours carry state; always shown with text labels. */
export const OUTCOME = { approved: '#0E7C66', rejected: '#C2410C', flagged: '#C9A24B' }

const countBy = (list, key) => list.reduce((m, x) => {
  const k = key(x)
  if (k != null) m[k] = (m[k] || 0) + 1
  return m
}, {})
const toRows = (obj) => Object.entries(obj).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)

/** Folds rows past `max` into "Other" so categorical colours never cycle. */
export function foldOther(rows, max = 6) {
  if (rows.length <= max) return rows
  const other = rows.slice(max - 1).reduce((s, r) => s + r.value, 0)
  return [...rows.slice(0, max - 1), { name: 'Other', value: other }]
}

export function inRange(apps, from, to) {
  return apps.filter((a) => {
    const d = (a.submittedAt || '').slice(0, 10)
    return d && (!from || d >= from) && (!to || d <= to)
  })
}

export function buildReport(db, apps) {
  const programs = Object.fromEntries(db.programs.map((p) => [p.id, p]))
  const departments = Object.fromEntries(db.departments.map((d) => [d.id, d]))

  const byDay = countBy(apps, (a) => a.submittedAt.slice(0, 10))
  const timeline = Object.keys(byDay).sort().map((day) => ({ day, label: new Date(day).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }), value: byDay[day] }))

  const byStatus = toRows(countBy(apps, (a) => STATUS[a.status]?.label || a.status))
  const byDepartment = toRows(countBy(apps, (a) => departments[a.form.program.departmentId]?.code || 'Unknown'))
  const byProgram = toRows(countBy(apps, (a) => programs[a.form.program.programId]?.name || 'Unknown'))

  const decided = apps.filter((a) => ['approved', 'rejected'].includes(a.status))
  const approvalRate = decided.length ? round((decided.filter((a) => a.status === 'approved').length / decided.length) * 100, 1) : 0

  const meritGroups = {}
  for (const a of apps) {
    const agg = a.pipeline?.scorecard?.aggregate
    if (agg == null) continue
    const name = programs[a.form.program.programId]?.name || 'Unknown'
    ;(meritGroups[name] ||= []).push(agg)
  }
  const meritByProgram = Object.entries(meritGroups).map(([name, v]) => ({ name, value: round(v.reduce((s, x) => s + x, 0) / v.length, 1), n: v.length })).sort((a, b) => b.value - a.value)

  const gender = toRows(countBy(apps, (a) => a.form.personal.gender))
  const districts = foldOther(toRows(countBy(apps, (a) => a.form.contact.district || a.form.contact.city)), 6)

  const scored = apps.filter((a) => a.pipeline?.scorecard)
  const outcomes = Object.keys(RECOMMENDATION).map((k) => ({ key: k, name: RECOMMENDATION[k].label, value: scored.filter((a) => a.pipeline.scorecard.recommendation === k).length }))

  const reviewed = scored.filter((a) => a.decision)
  const agree = reviewed.filter((a) => a.decision.status === a.pipeline.scorecard.recommendation).length
  const overrides = reviewed.filter((a) => a.decision.overrode || a.decision.status !== a.pipeline.scorecard.recommendation).length
  const agreement = Object.keys(RECOMMENDATION).map((k) => {
    const rows = reviewed.filter((a) => a.pipeline.scorecard.recommendation === k)
    return {
      name: RECOMMENDATION[k].label,
      approved: rows.filter((a) => a.decision.status === 'approved').length,
      rejected: rows.filter((a) => a.decision.status === 'rejected').length,
      other: rows.filter((a) => !['approved', 'rejected'].includes(a.decision.status)).length,
    }
  })

  const emailStatus = toRows(countBy(db.emails, (e) => e.status))
  const sent = db.emails.filter((e) => e.status === 'sent').length
  const failed = db.emails.filter((e) => e.status === 'failed').length

  return {
    total: apps.length, timeline, byStatus, byDepartment, byProgram, approvalRate, decided: decided.length,
    meritByProgram, gender, districts, outcomes, agreement, emailStatus,
    agreementRate: reviewed.length ? round((agree / reviewed.length) * 100, 1) : 0, reviewed: reviewed.length, overrides,
    deliveryRate: sent + failed ? round((sent / (sent + failed)) * 100, 1) : 0,
  }
}

/** Flattens the report into section/metric/value rows for CSV export. */
export function reportRows(r) {
  const rows = [
    ['Summary', 'Applications', r.total], ['Summary', 'Approval rate %', r.approvalRate], ['Summary', 'AI–human agreement %', r.agreementRate],
    ['Summary', 'Human overrides', r.overrides], ['Summary', 'Email delivery rate %', r.deliveryRate],
  ]
  const add = (section, list, key = 'value') => list.forEach((x) => rows.push([section, x.name || x.label, x[key]]))
  add('Applications by day', r.timeline.map((t) => ({ name: t.day, value: t.value })))
  add('By status', r.byStatus)
  add('By department', r.byDepartment)
  add('By programme', r.byProgram)
  add('Average merit aggregate', r.meritByProgram)
  add('Gender', r.gender)
  add('District', r.districts)
  add('Agent recommendations', r.outcomes)
  r.agreement.forEach((a) => rows.push([`Human decisions for AI “${a.name}”`, 'approved / rejected / other', `${a.approved} / ${a.rejected} / ${a.other}`]))
  add('Email delivery', r.emailStatus)
  return rows.map(([section, metric, value]) => ({ section, metric, value }))
}
