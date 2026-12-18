import { DOCUMENT_TYPES, STATUS, STUDENT_TIMELINE } from '../../config/constants'

const filled = (v) => v !== undefined && v !== null && String(v).trim() !== ''

/** Required fields per application-form step; used to estimate draft completion. */
const STEP_REQUIREMENTS = [
  (f) => [f.personal.fullName, f.personal.fatherName, f.personal.dob, f.personal.gender, f.personal.cnic, f.personal.domicile],
  (f) => [f.contact.email, f.contact.mobile, f.contact.permanentAddress, f.contact.province, f.contact.city],
  (f) => [f.guardian.name, f.guardian.relationship, f.guardian.cnic, f.guardian.phone],
  (f) => ['matric', 'inter'].flatMap((k) => [f.academic[k].board, f.academic[k].rollNo, f.academic[k].year, f.academic[k].total, f.academic[k].obtained]),
  (f) => [f.program.campus, f.program.programId, f.program.shift, f.program.category],
  (f) => DOCUMENT_TYPES.filter((t) => t.required).map((t) => f.documents?.[t.key]),
  (f) => [f.declaration || ''],
]

/** Percentage of required fields filled, averaged across the 7 form steps. */
export function draftCompletion(draft) {
  const form = draft?.form
  if (!form) return 0
  const ratios = STEP_REQUIREMENTS.map((get) => {
    try {
      const values = get(form)
      return values.filter(filled).length / values.length
    } catch {
      return 0
    }
  })
  return Math.round((ratios.reduce((s, r) => s + r, 0) / ratios.length) * 100)
}

/** Internal review states are shown to applicants as committee review. */
export const studentStatus = (status) => (status === 'flagged' ? 'under_review' : status)

export const ACTION_REQUIRED = ['documents_required', 'correction_requested']
const FINAL = ['approved', 'rejected', ...ACTION_REQUIRED]
const STEP_INDEX = { draft: -1, submitted: 0, queued: 1, processing: 2, under_review: 3, flagged: 3 }

/** Maps an application onto STUDENT_TIMELINE with state, date and caption for each step. */
export function buildTimeline(app) {
  const current = FINAL.includes(app.status) ? 4 : STEP_INDEX[app.status] ?? 0
  const dates = {
    submitted: app.submittedAt,
    queued: app.submittedAt,
    processing: app.pipeline?.startedAt,
    under_review: app.pipeline?.completedAt,
    decision: app.decision?.at,
  }
  return STUDENT_TIMELINE.map((step, i) => {
    const isFinalStep = step.key === 'decision'
    let state = i < current ? 'done' : i === current ? 'current' : 'upcoming'
    if (isFinalStep && FINAL.includes(app.status)) state = app.status === 'approved' ? 'done' : app.status === 'rejected' ? 'failed' : 'action'
    const label = isFinalStep && FINAL.includes(app.status) ? STATUS[app.status].label : step.label
    return { ...step, label, state, at: state === 'upcoming' ? null : dates[step.key] }
  })
}

/** Strips internal reviewer detail (agent scores, overrides, remarks) from the audit history. */
export function studentHistory(app) {
  return (app.history || [])
    .filter((h) => !/^Re-ran|administrative remark|^Document (verified|rejected)/i.test(h.action))
    .map((h) => {
      if (/scorecard|pipeline/i.test(h.action) && !/queued/i.test(h.action)) return { ...h, actor: 'Verification system', action: 'Automated document pre-screening completed (simulated)' }
      if (/^Status changed to /.test(h.action)) return { ...h, actor: 'Admissions Office', action: h.action.replace(' (AI recommendation overridden)', '') }
      if (/^Decision:/.test(h.action)) return { ...h, actor: 'Admissions Committee' }
      return h
    })
}

export function documentStats(app) {
  const docs = Object.values(app?.form?.documents || {})
  return {
    total: docs.length,
    verified: docs.filter((d) => d.verification === 'verified').length,
    rejected: docs.filter((d) => d.verification === 'rejected').length,
    pending: docs.filter((d) => !d.verification || d.verification === 'pending').length,
  }
}

export const documentName = (key) => DOCUMENT_TYPES.find((t) => t.key === key)?.name || key
