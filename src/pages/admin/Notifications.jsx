import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, Bell, CheckCheck, CheckCircle2, ExternalLink, Info, Mail } from 'lucide-react'
import { Button, IconButton } from '../../components/ui/Button'
import { Card, EmptyState, PageHeader, SkeletonRows, Tabs } from '../../components/ui/Display'
import { Pagination, usePagination } from '../../components/ui/Inputs'
import { useToast } from '../../components/ui/Overlay'
import { FilterSelect, useSimulatedLoad } from '../../components/modules/common'
import { markNotificationsRead } from '../../services/emailService'
import { useDb } from '../../store/db'
import { useSession } from '../../store/session'
import { cn, formatDateTime, timeAgo } from '../../lib/utils'

const TYPES = {
  info: { icon: Info, tone: 'bg-royal-50 text-royal-600', label: 'Information' },
  success: { icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-600', label: 'Success' },
  warning: { icon: AlertTriangle, tone: 'bg-orange-50 text-orange-600', label: 'Warning' },
  email: { icon: Mail, tone: 'bg-gold-50 text-gold-700', label: 'Email' },
}

export default function Notifications() {
  const { user } = useSession()
  const items = useDb((db) => db.notifications.filter((n) => n.userId === user?.id))
  const loading = useSimulatedLoad(350)
  const navigate = useNavigate()
  const toast = useToast()
  const [tab, setTab] = useState('all')
  const [type, setType] = useState('')

  const unread = items.filter((n) => !n.read).length
  const list = items.filter((n) => (tab === 'all' || !n.read) && (!type || n.type === type)).sort((a, b) => new Date(b.at) - new Date(a.at))
  const { pageItems, ...pager } = usePagination(list, 12)

  const open = (n) => {
    markNotificationsRead(user.id, [n.id])
    if (n.link) navigate(n.link)
  }

  return (
    <div>
      <PageHeader eyebrow="Communication" title="Notification Center" subtitle="Alerts about applications, agent runs, approvals and system events for your account."
        actions={<Button variant="outline" icon={CheckCheck} disabled={!unread} onClick={() => { markNotificationsRead(user.id); toast.success('All notifications marked as read') }}>Mark all read</Button>} />

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Tabs value={tab} onChange={setTab} tabs={[{ value: 'all', label: 'All', count: items.length }, { value: 'unread', label: 'Unread', count: unread }]} />
        <FilterSelect label="Type" allLabel="All types" value={type} onChange={setType} options={Object.entries(TYPES).map(([value, t]) => ({ value, label: t.label }))} />
      </div>

      <Card>
        {loading ? <SkeletonRows /> : list.length === 0 ? (
          <EmptyState icon={Bell} title={tab === 'unread' ? 'You’re all caught up' : 'No notifications'} description="New alerts will appear here and in the bell menu." />
        ) : (
          <ul className="divide-y divide-ink-50">
            {pageItems.map((n) => {
              const t = TYPES[n.type] || TYPES.info
              return (
                <li key={n.id} className={cn('flex items-start gap-3 px-5 py-4', !n.read && 'bg-ivory-50')}>
                  <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full', t.tone)}><t.icon className="h-4 w-4" /></span>
                  <div className="min-w-0 flex-1">
                    <p className={cn('text-sm text-ink-800', !n.read && 'font-semibold')}>{n.title}{!n.read && <span className="ml-2 inline-block h-2 w-2 rounded-full bg-brand-2" aria-label="Unread" />}</p>
                    {n.body && <p className="mt-0.5 text-sm text-ink-500">{n.body}</p>}
                    <p className="mt-1 text-xs text-ink-400" title={formatDateTime(n.at)}>{timeAgo(n.at)}</p>
                  </div>
                  <div className="flex shrink-0 items-center">
                    {!n.read && <IconButton icon={CheckCheck} label="Mark as read" onClick={() => markNotificationsRead(user.id, [n.id])} />}
                    {n.link && <IconButton icon={ExternalLink} label="Open" onClick={() => open(n)} />}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
        <Pagination {...pager} onPage={pager.setPage} />
      </Card>
    </div>
  )
}
