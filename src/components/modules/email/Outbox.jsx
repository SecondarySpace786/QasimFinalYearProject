import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, Inbox, Paperclip, Pencil, RotateCcw, Trash2 } from 'lucide-react'
import { Button, IconButton } from '../../ui/Button'
import { Badge, Card, EmptyState, SkeletonRows } from '../../ui/Display'
import { Pagination, SearchInput, usePagination } from '../../ui/Inputs'
import { ConfirmDialog, useToast } from '../../ui/Overlay'
import { deleteEmail, retryEmail } from '../../../services/emailService'
import { useDb } from '../../../store/db'
import { cn, formatDateTime } from '../../../lib/utils'
import { useSimulatedLoad } from '../common'
import { EmailBody } from './RichText'

export const DELIVERY = {
  sent: { label: 'Sent', tone: 'emerald' },
  failed: { label: 'Failed', tone: 'red' },
  scheduled: { label: 'Scheduled', tone: 'royal' },
  draft: { label: 'Draft', tone: 'neutral' },
  queued: { label: 'Queued', tone: 'gold' },
}

const recipientsText = (e) => (e.to.length > 1 ? `${e.to[0].name} +${e.to.length - 1}` : e.to[0]?.name || '(no recipients)')
const timeOf = (e) => ({ sent: e.sentAt, failed: e.lastAttemptAt, scheduled: e.scheduledAt }[e.status] || e.createdAt)

export function Outbox({ statuses, emptyTitle, onEditDraft }) {
  const all = useDb((db) => db.emails)
  const pageSize = useDb((db) => db.settings.pageSize || 10)
  const maxRetries = useDb((db) => db.settings.maxRetries)
  const loading = useSimulatedLoad(350)
  const toast = useToast()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(null)
  const [retrying, setRetrying] = useState(null)
  const [confirm, setConfirm] = useState(null)

  const term = q.trim().toLowerCase()
  const emails = all.filter((e) => statuses.includes(e.status) && (!term || `${e.subject} ${e.to.map((r) => `${r.name} ${r.email}`).join(' ')} ${e.applicationId || ''}`.toLowerCase().includes(term)))
    .sort((a, b) => new Date(timeOf(b) || 0) - new Date(timeOf(a) || 0))
  const { pageItems, ...pager } = usePagination(emails, pageSize)

  const retry = async (e) => {
    setRetrying(e.id)
    try {
      const ok = await retryEmail(e.id)
      if (ok) toast.email('Retry succeeded', `Delivered to ${e.to[0]?.email}`)
      else toast.warning('Retry failed again', 'The simulated SMTP server is still unavailable')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setRetrying(null)
    }
  }

  return (
    <Card>
      <div className="border-b border-ink-100 p-3"><SearchInput value={q} onChange={setQ} placeholder="Search by subject, recipient or application ID…" /></div>
      {loading ? <SkeletonRows /> : emails.length === 0 ? (
        <EmptyState icon={Inbox} title={term ? 'No emails match your search' : emptyTitle} />
      ) : (
        <ul className="divide-y divide-ink-50">
          {pageItems.map((e) => {
            const d = DELIVERY[e.status] || DELIVERY.queued
            const expanded = open === e.id
            return (
              <li key={e.id}>
                <div className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5">
                  <button type="button" onClick={() => setOpen(expanded ? null : e.id)} aria-expanded={expanded} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                    <ChevronDown className={cn('h-4 w-4 shrink-0 text-ink-300 transition-transform', expanded && 'rotate-180')} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-ink-800">{e.subject || '(no subject)'}</span>
                      <span className="block truncate text-xs text-ink-400">To {recipientsText(e)} · {formatDateTime(timeOf(e))}{e.attachments?.length ? ' · ' : ''}{e.attachments?.length ? <Paperclip className="inline h-3 w-3" /> : null}</span>
                    </span>
                  </button>
                  <div className="flex items-center gap-2">
                    {e.status !== 'draft' && <span className="hidden text-xs text-ink-400 sm:inline">{e.attempts || 0} attempt{e.attempts === 1 ? '' : 's'}</span>}
                    <Badge tone={d.tone} dot>{d.label}</Badge>
                    {e.status === 'failed' && <Button size="xs" variant="outline" icon={RotateCcw} loading={retrying === e.id} disabled={e.attempts >= maxRetries + 1} onClick={() => retry(e)}>Retry</Button>}
                    {e.status === 'draft' && <IconButton icon={Pencil} label="Edit draft" onClick={() => onEditDraft(e)} />}
                    <IconButton icon={Trash2} label="Delete email" onClick={() => setConfirm(e)} className="hover:text-red-600" />
                  </div>
                </div>
                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <div className="mx-4 mb-4 space-y-3 rounded-xl bg-ivory-50 p-4 text-sm sm:mx-5">
                        <dl className="grid gap-2 text-xs text-ink-500 sm:grid-cols-2">
                          <div><dt className="font-semibold text-ink-700">Recipients</dt><dd>{e.to.map((r) => `${r.name} <${r.email}>`).join(', ') || '—'}</dd></div>
                          <div><dt className="font-semibold text-ink-700">Timestamps</dt><dd>Created {formatDateTime(e.createdAt)}{e.sentAt ? ` · Sent ${formatDateTime(e.sentAt)}` : ''}{e.lastAttemptAt ? ` · Last attempt ${formatDateTime(e.lastAttemptAt)}` : ''}</dd></div>
                          {e.applicationId && <div><dt className="font-semibold text-ink-700">Application</dt><dd>{e.applicationId}</dd></div>}
                          {e.error && <div><dt className="font-semibold text-red-700">Delivery error</dt><dd className="text-red-700">{e.error}</dd></div>}
                        </dl>
                        <EmailBody text={e.body} className="space-y-1 border-t border-ink-100 pt-3 text-ink-700" />
                        {e.attachments?.length > 0 && <p className="text-xs text-ink-500">Attachments: {e.attachments.map((a) => a.name).join(', ')}</p>}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            )
          })}
        </ul>
      )}
      <Pagination {...pager} onPage={pager.setPage} />
      <ConfirmDialog open={Boolean(confirm)} onClose={() => setConfirm(null)} title="Delete this email?" confirmLabel="Delete"
        message={`“${confirm?.subject || '(no subject)'}” will be removed from the outbox history. Copies already delivered to student inboxes are not affected.`}
        onConfirm={() => { deleteEmail(confirm.id); setConfirm(null); toast.success('Email deleted') }} />
    </Card>
  )
}
