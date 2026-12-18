import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Bell, CheckCheck, Mail, MailOpen, Paperclip } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Badge, Card, EmptyState, PageHeader, SimulatedTag, Tabs } from '../../components/ui/Display'
import { useToast } from '../../components/ui/Overlay'
import { markNotificationsRead } from '../../services/emailService'
import { cn, formatDateTime, timeAgo } from '../../lib/utils'
import { useDb } from '../../store/db'
import { useSession } from '../../store/session'

function EmailReader({ email, university, onBack }) {
  return (
    <motion.article key={email.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} className="flex h-full flex-col">
      <div className="border-b border-ink-100 px-5 py-4 sm:px-6">
        <button type="button" onClick={onBack} className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-ink-500 hover:text-ink-900 lg:hidden"><ArrowLeft className="h-4 w-4" />All emails</button>
        <h2 className="font-display text-xl font-semibold text-ink-900">{email.subject}</h2>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-500">
          <span>From <span className="font-medium text-ink-700">{university.name} Admissions</span></span>
          <span>{formatDateTime(email.sentAt || email.createdAt)}</span>
          <SimulatedTag />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto whitespace-pre-line px-5 py-5 text-sm leading-relaxed text-ink-700 scrollbar-thin sm:px-6">{email.body}</div>
      {email.attachments?.length > 0 && (
        <div className="flex flex-wrap gap-2 border-t border-ink-100 px-5 py-3 sm:px-6">
          {email.attachments.map((a) => <Badge key={a.name || a} tone="neutral"><Paperclip className="h-3 w-3" />{a.name || a}</Badge>)}
        </div>
      )}
      <p className="border-t border-ink-100 bg-ivory-50 px-5 py-2.5 text-[11px] text-ink-400 sm:px-6">Simulated email delivery — in this demo, messages are stored in your browser instead of being sent to {email.to[0]?.email}.</p>
    </motion.article>
  )
}

function EmailsTab({ emails, university }) {
  const [selectedId, setSelectedId] = useState(null)
  const selected = emails.find((e) => e.id === selectedId)
  if (!emails.length) return <Card><EmptyState icon={Mail} title="No emails yet" description="Emails from the admissions office (submission receipts, decisions) will appear here." /></Card>
  return (
    <Card className="grid min-h-[520px] overflow-hidden lg:grid-cols-[minmax(0,360px)_1fr]">
      <ul className={cn('divide-y divide-ink-50 border-ink-100 lg:border-r', selected && 'hidden lg:block')}>
        {emails.map((e) => (
          <li key={e.id}>
            <button type="button" onClick={() => setSelectedId(e.id)} className={cn('flex w-full gap-3 px-4 py-3.5 text-left transition hover:bg-ivory-50', selectedId === e.id && 'bg-ivory-100')}>
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold-50 text-gold-700">{selectedId === e.id ? <MailOpen className="h-4 w-4" /> : <Mail className="h-4 w-4" />}</span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-ink-800">{e.subject}</span>
                  <span className="shrink-0 text-[11px] text-ink-400">{timeAgo(e.sentAt || e.createdAt)}</span>
                </span>
                <span className="mt-0.5 line-clamp-2 block text-xs text-ink-500">{e.body}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className={cn(!selected && 'hidden lg:block')}>
        {selected ? <EmailReader email={selected} university={university} onBack={() => setSelectedId(null)} /> : <EmptyState icon={MailOpen} title="Select an email" description="Choose a message from the list to read it." className="h-full" />}
      </div>
    </Card>
  )
}

function NotificationsTab({ items, userId }) {
  const navigate = useNavigate()
  const toast = useToast()
  const unread = items.filter((n) => !n.read).length
  if (!items.length) return <Card><EmptyState icon={Bell} title="No notifications" description="Status updates and reminders will appear here." /></Card>
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-100 px-5 py-3 sm:px-6">
        <p className="text-sm text-ink-500">{unread ? `${unread} unread` : 'All notifications read'}</p>
        <Button size="sm" variant="outline" icon={CheckCheck} disabled={!unread} onClick={() => { markNotificationsRead(userId); toast.success('All notifications marked as read') }}>Mark all read</Button>
      </div>
      <ul className="divide-y divide-ink-50">
        <AnimatePresence initial={false}>
          {items.map((n) => (
            <motion.li key={n.id} layout className={cn('flex gap-3 px-5 py-4 sm:px-6', !n.read && 'bg-gold-50/40')}>
              <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-ink-200' : 'bg-gold-500')} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink-800">{n.title}</p>
                <p className="mt-0.5 text-sm text-ink-500">{n.body}</p>
                <p className="mt-1 text-xs text-ink-400">{formatDateTime(n.at)}</p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1.5 sm:flex-row sm:items-center">
                {n.link && <Button size="xs" variant="ghost" onClick={() => { markNotificationsRead(userId, [n.id]); navigate(n.link) }}>Open</Button>}
                {!n.read && <Button size="xs" variant="outline" onClick={() => markNotificationsRead(userId, [n.id])}>Mark read</Button>}
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </Card>
  )
}

export default function StudentInbox() {
  const { user } = useSession()
  const [tab, setTab] = useState('emails')
  const university = useDb((db) => db.university)
  const emails = useDb((db) => db.emails.filter((e) => e.status === 'sent' && e.to.some((r) => r.userId === user.id)))
  const notifications = useDb((db) => db.notifications.filter((n) => n.userId === user.id))
  return (
    <div>
      <PageHeader eyebrow="Communication" title="Messages & Notifications" subtitle="Emails from the admissions office and in-portal notifications about your application." actions={<Badge tone="violet">Simulated email delivery</Badge>} />
      <Tabs className="mb-5 w-fit max-w-full" value={tab} onChange={setTab} tabs={[
        { value: 'emails', label: 'Emails', count: emails.length },
        { value: 'notifications', label: 'Notifications', count: notifications.filter((n) => !n.read).length },
      ]} />
      {tab === 'emails' ? <EmailsTab emails={emails} university={university} /> : <NotificationsTab items={notifications} userId={user.id} />}
    </div>
  )
}
