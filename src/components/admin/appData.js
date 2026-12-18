import { useEffect, useState } from 'react'
import { CheckCircle2, Eye, FileWarning, PencilLine, XCircle } from 'lucide-react'
import { DOCUMENT_TYPES } from '../../config/constants'

export const effectiveRecommendation = (scorecard) => scorecard?.override?.recommendation || scorecard?.recommendation || null

/** Flattens an application with its programme and department for tables and filters. */
export function joinApplication(db, app) {
  const program = db.programs.find((p) => p.id === app.form?.program?.programId)
  const department = db.departments.find((d) => d.id === (program?.departmentId || app.form?.program?.departmentId))
  return {
    ...app,
    name: app.form?.personal?.fullName || 'Unnamed applicant',
    email: app.form?.contact?.email || '',
    cnic: app.form?.personal?.cnic || '',
    program,
    department,
    aggregate: app.pipeline?.scorecard?.aggregate ?? null,
    recommendation: effectiveRecommendation(app.pipeline?.scorecard),
  }
}

export const isNew = (app, hours = 24) => Date.now() - new Date(app.submittedAt).getTime() < hours * 3600000

/** HITL decisions offered on the review screen and in bulk actions. */
export const DECISIONS = {
  approved: { label: 'Approve', title: 'Approve application', icon: CheckCircle2, variant: 'secondary', remarksRequired: false },
  rejected: { label: 'Reject', title: 'Reject application', icon: XCircle, variant: 'danger', remarksRequired: true },
  under_review: { label: 'Mark Under Review', title: 'Mark as under review', icon: Eye, variant: 'outline', remarksRequired: false },
  documents_required: { label: 'Request Missing Documents', title: 'Request missing documents', icon: FileWarning, variant: 'outline', remarksRequired: true },
  correction_requested: { label: 'Request Corrections', title: 'Request corrections', icon: PencilLine, variant: 'outline', remarksRequired: true },
}

/** Prefilled remark text built from the scorecard so the reviewer starts from the AI's reasons. */
export function suggestRemarks(app, status) {
  const sc = app?.pipeline?.scorecard
  const reasons = sc?.reasons || []
  const missing = DOCUMENT_TYPES.filter((t) => t.required && !app?.form?.documents?.[t.key]).map((t) => t.name)
  const rejectedDocs = Object.entries(app?.form?.documents || {}).filter(([, d]) => d?.verification === 'rejected').map(([k, d]) => DOCUMENT_TYPES.find((t) => t.key === k)?.name || d.name)
  switch (status) {
    case 'approved':
      return sc?.aggregate != null ? `Meets programme eligibility. Merit aggregate ${sc.aggregate}.` : 'Meets programme eligibility criteria.'
    case 'rejected':
      return reasons.join(' ') || 'Does not meet programme eligibility criteria.'
    case 'documents_required':
      return [...missing, ...rejectedDocs].length
        ? `Please upload clear, original scans of: ${[...new Set([...missing, ...rejectedDocs])].join(', ')}.`
        : 'Please re-upload clear, original scans of your result cards.'
    case 'correction_requested':
      return reasons.length ? `Please review and correct your form: ${reasons.join(' ')}` : 'Please review the academic details entered in your form against your result cards.'
    default:
      return ''
  }
}

/** True once the first simulated fetch has "completed"; drives skeletons on first paint. */
export function useFirstLoad(ms = 450) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setReady(true), ms)
    return () => clearTimeout(t)
  }, [ms])
  return ready
}
