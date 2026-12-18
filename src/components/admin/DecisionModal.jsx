import { useState } from 'react'
import { AlertTriangle, Mail } from 'lucide-react'
import { RECOMMENDATION, STATUS } from '../../config/constants'
import { DECISION_TEMPLATE } from '../../data/emailTemplates'
import { useDb } from '../../store/db'
import { Button } from '../ui/Button'
import { StatusBadge } from '../ui/Display'
import { Textarea, Toggle } from '../ui/Field'
import { Modal } from '../ui/Overlay'
import { DECISIONS } from './appData'

/**
 * Human-in-the-Loop decision confirmation: remarks, templated email toggle and override warning.
 * Mount with a `key` so the remarks reset for each new decision.
 */
export function DecisionModal({ open, onClose, status, subject, recommendation, defaultRemarks = '', loading, onConfirm }) {
  const [remarks, setRemarks] = useState(defaultRemarks)
  const [sendEmail, setSendEmail] = useState(true)
  const [error, setError] = useState('')
  const templates = useDb((db) => db.emailTemplates)
  const decision = DECISIONS[status]
  const template = templates.find((t) => t.id === DECISION_TEMPLATE[status])
  const overriding = recommendation && recommendation !== 'flagged' && ['approved', 'rejected'].includes(status) && recommendation !== status
  if (!decision) return null

  const confirm = () => {
    if (decision.remarksRequired && !remarks.trim()) { setError('Remarks are required for this decision; they are shared with the applicant.'); return }
    onConfirm({ remarks: remarks.trim(), sendEmail: Boolean(template) && sendEmail })
  }

  return (
    <Modal open={open} onClose={onClose} title={decision.title} description={subject} icon={decision.icon}
      footer={<>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button variant={decision.variant === 'outline' ? 'primary' : decision.variant} icon={decision.icon} loading={loading} onClick={confirm}>{decision.label}</Button>
      </>}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-sm text-ink-600">New status: <StatusBadge status={status} /></div>
        {overriding && (
          <div className="flex gap-3 rounded-xl border border-orange-200 bg-orange-50 p-3 text-sm text-orange-800" role="alert">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <p>AI recommended <strong>{RECOMMENDATION[recommendation]?.label}</strong> — you are overriding it with <strong>{STATUS[status].label}</strong>. The override is recorded in the audit history.</p>
          </div>
        )}
        <Textarea label="Remarks" required={decision.remarksRequired} optional={!decision.remarksRequired} rows={4} value={remarks}
          onChange={(e) => { setRemarks(e.target.value); setError('') }} error={error}
          hint="Prefilled from the Verification Scorecard. Edit before confirming." />
        <div className="rounded-xl border border-ink-100 bg-ivory-50 p-3.5">
          <Toggle checked={Boolean(template) && sendEmail} disabled={!template} onChange={setSendEmail} label="Send templated email"
            description={template ? 'The applicant also receives an in-app notification.' : 'No email template is mapped to this status; an in-app notification is still sent.'} />
          {template && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-500"><Mail className="h-3.5 w-3.5" aria-hidden />Template: <span className="font-semibold text-ink-700">{template.name}</span> · simulated delivery</p>
          )}
        </div>
      </div>
    </Modal>
  )
}
