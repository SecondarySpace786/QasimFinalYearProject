import { useRef, useState } from 'react'
import { CalendarClock, Eye, Paperclip, Save, Send, X } from 'lucide-react'
import { Button } from '../../ui/Button'
import { Card, CardHeader, SimulatedTag } from '../../ui/Display'
import { Input, Select } from '../../ui/Field'
import { useToast } from '../../ui/Overlay'
import { sendEmail, templateVars } from '../../../services/emailService'
import { useDb } from '../../../store/db'
import { formatBytes, renderTemplate } from '../../../lib/utils'
import { EmailBody, RichTextEditor } from './RichText'
import { RecipientPicker } from './RecipientPicker'

const MAX_ATTACHMENT = 10 * 1024 * 1024

const localDateTimeNow = () => {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export const EMPTY_COMPOSE = { recipients: [], subject: '', body: '', templateId: '', attachments: [], scheduledAt: '', draftId: null }

function Preview({ recipients, subject, body, attachments }) {
  const db = useDb()
  const first = recipients[0]
  const user = first && db.users.find((u) => u.id === first.userId)
  const app = first && db.applications.find((a) => a.studentId === first.userId)
  const vars = templateVars(db, { user: user || first, app })
  return (
    <Card className="lg:sticky lg:top-24">
      <CardHeader icon={Eye} title="Preview" subtitle={first ? `As ${first.name} will see it` : 'Add a recipient to personalise the preview'} action={<SimulatedTag />} />
      <div className="card-pad space-y-3 text-sm">
        <dl className="space-y-1 text-xs text-ink-500">
          <div><dt className="inline font-semibold text-ink-700">From: </dt><dd className="inline">{db.settings.sender}</dd></div>
          <div><dt className="inline font-semibold text-ink-700">To: </dt><dd className="inline">{first ? `${first.name} <${first.email}>` : '—'}{recipients.length > 1 ? ` +${recipients.length - 1} more` : ''}</dd></div>
        </dl>
        <p className="border-b border-ink-100 pb-3 font-semibold text-ink-900">{renderTemplate(subject, vars) || <span className="text-ink-300">(no subject)</span>}</p>
        <EmailBody text={renderTemplate(body, vars)} className="space-y-1 leading-relaxed text-ink-700" />
        {attachments.length > 0 && <p className="flex items-center gap-1 border-t border-ink-100 pt-3 text-xs text-ink-500"><Paperclip className="h-3.5 w-3.5" />{attachments.length} attachment(s)</p>}
      </div>
    </Card>
  )
}

export function Compose({ initial, onDone }) {
  const templates = useDb((db) => db.emailTemplates)
  const sender = useDb((db) => db.settings.sender)
  const toast = useToast()
  const fileInput = useRef(null)
  const [m, setM] = useState(initial)
  const [busy, setBusy] = useState(null)
  const [minSchedule] = useState(localDateTimeNow)
  const [showSchedule, setShowSchedule] = useState(Boolean(initial.scheduledAt))
  const set = (patch) => setM((x) => ({ ...x, ...patch }))

  const applyTemplate = (id) => {
    const t = templates.find((x) => x.id === id)
    set(t ? { templateId: id, subject: t.subject, body: t.body } : { templateId: '' })
  }
  const addFiles = (files) => {
    const ok = Array.from(files).filter((f) => {
      if (f.size <= MAX_ATTACHMENT) return true
      toast.error(`${f.name} is larger than 10 MB`)
      return false
    })
    set({ attachments: [...m.attachments, ...ok.map((f) => ({ name: f.name, size: f.size, type: f.type }))] })
  }

  const submit = async (mode) => {
    if (mode === 'schedule' && (!m.scheduledAt || new Date(m.scheduledAt) <= new Date())) {
      toast.error('Choose a future date and time to schedule'); return
    }
    if (mode !== 'draft' && !m.body.trim()) { toast.error('Message body is required'); return }
    setBusy(mode)
    try {
      const res = await sendEmail({ ...m, templateId: m.templateId || null, scheduledAt: mode === 'schedule' ? new Date(m.scheduledAt).toISOString() : null, mode })
      if (mode === 'draft') toast.info('Draft saved', 'Find it under Drafts')
      else if (mode === 'schedule') toast.success(`${res.scheduled} email(s) scheduled`, `Delivers ${new Date(m.scheduledAt).toLocaleString('en-GB')}`)
      else if (res.failed) toast.warning(`${res.sent} sent, ${res.failed} failed`, 'Failed emails can be retried from the Failed tab')
      else toast.email(`${res.sent} email(s) sent`, 'Delivered to students’ in-app inbox (simulated)')
      onDone(mode, res)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <Card>
        <CardHeader icon={Send} title={m.draftId ? 'Edit draft' : 'New message'} subtitle={`Sent from ${sender} · one personalised email per recipient`} />
        <div className="card-pad space-y-5">
          <div>
            <p className="label">Recipients <span className="text-red-500" aria-hidden>*</span></p>
            <RecipientPicker value={m.recipients} onChange={(recipients) => set({ recipients })} />
          </div>
          <Select label="Template" placeholder="No template (blank message)" options={templates.map((t) => ({ value: t.id, label: `${t.name} · ${t.category}` }))} value={m.templateId} onChange={(e) => applyTemplate(e.target.value)} hint="Choosing a template replaces the subject and body." />
          <Input label="Subject" required value={m.subject} onChange={(e) => set({ subject: e.target.value })} placeholder="e.g. Update on your application {{application_id}}" />
          <div>
            <p className="label">Message</p>
            <RichTextEditor value={m.body} onChange={(body) => set({ body })} />
            <p className="hint">Variables such as {'{{student_name}}'} are filled in for each recipient when sent.</p>
          </div>
          <div>
            <div className="flex items-center justify-between">
              <p className="label mb-0">Attachments</p>
              <Button size="xs" variant="outline" icon={Paperclip} onClick={() => fileInput.current?.click()}>Attach files</Button>
              <input ref={fileInput} type="file" multiple className="sr-only" aria-label="Attach files" onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
            </div>
            {m.attachments.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {m.attachments.map((a, i) => (
                  <span key={`${a.name}-${i}`} className="inline-flex items-center gap-1.5 rounded-lg bg-ink-50 py-1 pl-2.5 pr-1 text-xs text-ink-700 ring-1 ring-ink-100">
                    <Paperclip className="h-3 w-3 text-ink-400" />{a.name}<span className="text-ink-400">{formatBytes(a.size)}</span>
                    <button type="button" onClick={() => set({ attachments: m.attachments.filter((_, j) => j !== i) })} className="rounded p-0.5 text-ink-400 hover:bg-white hover:text-ink-700" aria-label={`Remove ${a.name}`}><X className="h-3 w-3" /></button>
                  </span>
                ))}
              </div>
            ) : <p className="hint">Attachment names are recorded with the email; files are not transmitted in this demo.</p>}
          </div>
          {showSchedule && (
            <Input label="Deliver at" type="datetime-local" value={m.scheduledAt} min={minSchedule} onChange={(e) => set({ scheduledAt: e.target.value })} hint="Scheduled emails are sent automatically when the time arrives while the portal is open." />
          )}
          <div className="flex flex-wrap justify-end gap-2 border-t border-ink-50 pt-4">
            <Button variant="ghost" icon={Save} loading={busy === 'draft'} disabled={Boolean(busy)} onClick={() => submit('draft')}>Save draft</Button>
            {showSchedule ? (
              <Button variant="outline" icon={CalendarClock} loading={busy === 'schedule'} disabled={Boolean(busy)} onClick={() => submit('schedule')}>Confirm schedule</Button>
            ) : (
              <Button variant="outline" icon={CalendarClock} onClick={() => setShowSchedule(true)}>Schedule…</Button>
            )}
            <Button icon={Send} loading={busy === 'send'} disabled={Boolean(busy)} onClick={() => submit('send')}>Send now</Button>
          </div>
        </div>
      </Card>
      <div><Preview {...m} /></div>
    </div>
  )
}
