import { useState } from 'react'
import { Mail, Send } from 'lucide-react'
import { renderTemplate } from '../../lib/utils'
import { sendEmail, templateVars } from '../../services/emailService'
import { getDb, useDb } from '../../store/db'
import { Button } from '../ui/Button'
import { Input, Select, Textarea } from '../ui/Field'
import { Modal, useToast } from '../ui/Overlay'

/** Inline compose for a single applicant; mount with a `key` per recipient. */
export function EmailComposeModal({ open, onClose, recipient, app }) {
  const templates = useDb((db) => db.emailTemplates)
  const toast = useToast()
  const [templateId, setTemplateId] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)

  const pickTemplate = (id) => {
    setTemplateId(id)
    const tpl = templates.find((t) => t.id === id)
    if (!tpl) return
    const vars = templateVars(getDb(), { user: recipient, app })
    setSubject(renderTemplate(tpl.subject, vars))
    setBody(renderTemplate(tpl.body, vars))
  }

  const send = async () => {
    setSending(true)
    try {
      const res = await sendEmail({ recipients: [{ userId: recipient.id, email: recipient.email, name: recipient.name }], subject, body, templateId: templateId || null })
      if (res.failed) toast.warning('Email delivery failed', 'Simulated SMTP error. Retry from the Email Center outbox.')
      else toast.email('Email sent (simulated)', `Delivered to ${recipient.email}`)
      onClose()
    } catch (err) {
      toast.error('Could not send email', err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Send email" description={recipient ? `To ${recipient.name} <${recipient.email}>` : ''} icon={Mail} size="lg"
      footer={<>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button icon={Send} loading={sending} disabled={!subject.trim() || !body.trim()} onClick={send}>Send email</Button>
      </>}>
      <div className="space-y-4">
        <Select label="Template" value={templateId} onChange={(e) => pickTemplate(e.target.value)} placeholder="Blank email"
          options={templates.map((t) => ({ value: t.id, label: `${t.name} · ${t.category}` }))} />
        <Input label="Subject" required value={subject} onChange={(e) => setSubject(e.target.value)} />
        <Textarea label="Message" required rows={9} value={body} onChange={(e) => setBody(e.target.value)} hint="Delivery is simulated and logged in the Email Center outbox." />
      </div>
    </Modal>
  )
}
