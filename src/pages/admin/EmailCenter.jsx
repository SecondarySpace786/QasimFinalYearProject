import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CheckCircle2, Mail, PenSquare, XCircle } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { PageHeader, SimulatedTag, StatCard, Tabs } from '../../components/ui/Display'
import { Notice } from '../../components/modules/common'
import { Compose, EMPTY_COMPOSE } from '../../components/modules/email/Compose'
import { Outbox } from '../../components/modules/email/Outbox'
import { toRecipient } from '../../components/modules/email/RecipientPicker'
import { TemplatesTab } from '../../components/modules/email/TemplatesTab'
import { getDb, useDb } from '../../store/db'

/** Builds the initial compose state from ?to=&app=&template= deep links. */
function fromParams(params) {
  const db = getDb()
  const app = db.applications.find((a) => a.id === params.get('app'))
  const user = db.users.find((u) => u.id === (params.get('to') || app?.studentId))
  const tpl = db.emailTemplates.find((t) => t.id === params.get('template'))
  return {
    ...EMPTY_COMPOSE,
    recipients: user ? [toRecipient(user)] : [],
    ...(tpl ? { templateId: tpl.id, subject: tpl.subject, body: tpl.body } : {}),
  }
}

export default function EmailCenter() {
  const [params, setParams] = useSearchParams()
  const emails = useDb((db) => db.emails)
  const preselect = params.has('to') || params.has('app') || params.has('template')
  const [tab, setTab] = useState('compose')
  const [compose, setCompose] = useState(() => ({ key: 0, initial: preselect ? fromParams(params) : EMPTY_COMPOSE }))

  const count = (...s) => emails.filter((e) => s.includes(e.status)).length
  const openCompose = (initial) => { setCompose((c) => ({ key: c.key + 1, initial })); setTab('compose') }
  const afterSend = (mode, res) => {
    if (preselect) setParams({}, { replace: true })
    setCompose((c) => ({ key: c.key + 1, initial: EMPTY_COMPOSE }))
    setTab(mode === 'draft' ? 'drafts' : mode === 'schedule' ? 'scheduled' : res.failed ? 'failed' : 'sent')
  }

  return (
    <div>
      <PageHeader eyebrow="Communication" title="Email Center" subtitle="Compose personalised messages, manage templates and track delivery of every email sent by the portal."
        actions={<><SimulatedTag /><Button icon={PenSquare} onClick={() => openCompose(EMPTY_COMPOSE)}>New message</Button></>} />

      <Notice icon={Mail} title="Simulated delivery — no real emails are sent" className="mb-6">
        Emails are written to an outbox in browser storage and delivery is simulated (including occasional SMTP failures you can retry). Every “sent” email also appears in the student’s in-app inbox. A future FastAPI backend would deliver the same outbox records through SMTP.
      </Notice>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Delivered" value={count('sent')} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Failed" value={count('failed')} icon={XCircle} tone="red" onClick={() => setTab('failed')} />
        <StatCard label="Scheduled" value={count('scheduled')} icon={Mail} tone="royal" onClick={() => setTab('scheduled')} />
        <StatCard label="Drafts" value={count('draft')} icon={PenSquare} tone="gold" onClick={() => setTab('drafts')} />
      </div>

      <Tabs className="mb-6 w-fit max-w-full" value={tab} onChange={setTab} tabs={[
        { value: 'compose', label: 'Compose' },
        { value: 'templates', label: 'Templates' },
        { value: 'sent', label: 'Sent', count: count('sent', 'queued') },
        { value: 'drafts', label: 'Drafts', count: count('draft') },
        { value: 'scheduled', label: 'Scheduled', count: count('scheduled') },
        { value: 'failed', label: 'Failed', count: count('failed') },
      ]} />

      {tab === 'compose' && <Compose key={compose.key} initial={compose.initial} onDone={afterSend} />}
      {tab === 'templates' && <TemplatesTab onUse={(t) => openCompose({ ...EMPTY_COMPOSE, templateId: t.id, subject: t.subject, body: t.body })} />}
      {tab === 'sent' && <Outbox statuses={['sent', 'queued']} emptyTitle="No emails sent yet" />}
      {tab === 'drafts' && <Outbox statuses={['draft']} emptyTitle="No drafts" onEditDraft={(d) => openCompose({ ...EMPTY_COMPOSE, recipients: d.to, subject: d.subject, body: d.body, templateId: d.templateId || '', attachments: d.attachments || [], draftId: d.id })} />}
      {tab === 'scheduled' && <Outbox statuses={['scheduled']} emptyTitle="Nothing scheduled" />}
      {tab === 'failed' && <Outbox statuses={['failed']} emptyTitle="No failed deliveries" />}
    </div>
  )
}
