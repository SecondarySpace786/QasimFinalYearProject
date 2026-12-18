import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Ban, Bell, CheckCircle2, ChevronRight, Eye, Mail, ShieldCheck, UserCheck, Users } from 'lucide-react'
import { useFirstLoad } from '../../components/admin/appData'
import { Button } from '../../components/ui/Button'
import { Avatar, Badge, Card, EmptyState, KeyValue, PageHeader, SkeletonRows, StatCard, StatusBadge } from '../../components/ui/Display'
import { Select } from '../../components/ui/Field'
import { Pagination, SearchInput, usePagination } from '../../components/ui/Inputs'
import { ConfirmDialog, Drawer, useToast } from '../../components/ui/Overlay'
import { STATUS } from '../../config/constants'
import { formatDate, timeAgo } from '../../lib/utils'
import { setUserStatus } from '../../services/adminService'
import { useDb } from '../../store/db'

const ACCOUNT_TONE = { active: 'emerald', suspended: 'red', pending: 'gold' }

export default function Students() {
  const db = useDb()
  const toast = useToast()
  const ready = useFirstLoad()
  const [q, setQ] = useState('')
  const [appStatus, setAppStatus] = useState('')
  const [verified, setVerified] = useState('')
  const [account, setAccount] = useState('')
  const [openId, setOpenId] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [saving, setSaving] = useState(false)

  const students = useMemo(() => db.users.filter((u) => u.role === 'student').map((u) => {
    const apps = db.applications.filter((a) => a.studentId === u.id)
    const notes = db.notifications.filter((n) => n.userId === u.id)
    return { ...u, apps, latest: apps[0] || null, notifications: notes.length, unread: notes.filter((n) => !n.read).length }
  }).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)), [db.users, db.applications, db.notifications])

  const term = q.trim().toLowerCase()
  const rows = students.filter((s) => (!term || s.name.toLowerCase().includes(term) || s.email.toLowerCase().includes(term))
    && (!appStatus || (appStatus === 'none' ? !s.latest : s.latest?.status === appStatus))
    && (!verified || String(Boolean(s.verified)) === verified)
    && (!account || s.status === account))
  const { page, setPage, pageCount, pageItems, total, pageSize } = usePagination(rows, db.settings.pageSize || 10)
  const open = students.find((s) => s.id === openId)

  const changeStatus = async () => {
    setSaving(true)
    try {
      await setUserStatus(confirm.id, confirm.next)
      toast.success(confirm.next === 'suspended' ? 'Account suspended' : 'Account activated', confirm.email)
      setConfirm(null)
    } catch (err) {
      toast.error('Could not update account', err.message)
    } finally {
      setSaving(false)
    }
  }

  const filter = (setter) => (e) => { setter(e.target.value); setPage(1) }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Admissions" title="Student Management" subtitle="Applicant accounts, their applications and account status." />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Students" value={students.length} icon={Users} />
        <StatCard label="Verified email" value={students.filter((s) => s.verified).length} icon={ShieldCheck} tone="emerald" />
        <StatCard label="With applications" value={students.filter((s) => s.latest).length} icon={UserCheck} tone="royal" />
        <StatCard label="Suspended" value={students.filter((s) => s.status === 'suspended').length} icon={Ban} tone="red" />
      </div>

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1) }} placeholder="Search name or email" />
          <Select aria-label="Application status" value={appStatus} onChange={filter(setAppStatus)} placeholder="Any application status"
            options={[{ value: 'none', label: 'No application' }, ...Object.entries(STATUS).filter(([k]) => k !== 'draft').map(([value, s]) => ({ value, label: s.label }))]} />
          <Select aria-label="Email verification" value={verified} onChange={filter(setVerified)} placeholder="Verified and unverified" options={[{ value: 'true', label: 'Verified' }, { value: 'false', label: 'Unverified' }]} />
          <Select aria-label="Account status" value={account} onChange={filter(setAccount)} placeholder="Any account status" options={[{ value: 'active', label: 'Active' }, { value: 'suspended', label: 'Suspended' }]} />
        </div>
      </Card>

      <Card className="overflow-hidden">
        {!ready ? <SkeletonRows rows={8} /> : rows.length === 0 ? <EmptyState icon={Users} title="No students found" description="Adjust the search or filters." /> : (
          <>
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead><tr><th>Student</th><th>Registered</th><th>Verified</th><th>Application</th><th className="text-right">Notifications</th><th>Account</th><th aria-label="Open" /></tr></thead>
                <tbody>
                  {pageItems.map((s) => (
                    <tr key={s.id} className="cursor-pointer" onClick={() => setOpenId(s.id)}>
                      <td>
                        <button type="button" onClick={(e) => { e.stopPropagation(); setOpenId(s.id) }} className="flex min-w-[12rem] items-center gap-3 text-left">
                          <Avatar name={s.name} size="sm" />
                          <span className="min-w-0"><span className="block truncate font-semibold text-ink-900">{s.name}</span><span className="block truncate text-xs text-ink-400">{s.email}</span></span>
                        </button>
                      </td>
                      <td className="whitespace-nowrap">{formatDate(s.createdAt)}</td>
                      <td>{s.verified ? <Badge tone="emerald">Verified</Badge> : <Badge tone="gold">Unverified</Badge>}</td>
                      <td>{s.latest ? <StatusBadge status={s.latest.status} /> : <span className="text-xs text-ink-400">None</span>}</td>
                      <td className="text-right tabular-nums">{s.notifications}{s.unread > 0 && <span className="ml-1 text-xs text-ink-400">({s.unread} unread)</span>}</td>
                      <td><Badge tone={ACCOUNT_TONE[s.status] || 'neutral'} dot>{s.status}</Badge></td>
                      <td className="text-ink-300"><ChevronRight className="h-4 w-4" aria-hidden /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-ink-100"><Pagination page={page} pageCount={pageCount} onPage={setPage} total={total} pageSize={pageSize} /></div>
          </>
        )}
      </Card>

      <Drawer open={Boolean(open)} onClose={() => setOpenId(null)} title="Student profile" width="max-w-lg">
        {open && (
          <div className="space-y-6 p-5">
            <div className="flex items-center gap-4">
              <Avatar name={open.name} size="lg" />
              <div className="min-w-0">
                <p className="truncate font-display text-xl font-semibold text-ink-900">{open.name}</p>
                <p className="truncate text-sm text-ink-500">{open.email}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <Badge tone={ACCOUNT_TONE[open.status] || 'neutral'} dot>{open.status}</Badge>
                  {open.verified ? <Badge tone="emerald"><CheckCircle2 className="h-3 w-3" aria-hidden />Email verified</Badge> : <Badge tone="gold">Email unverified</Badge>}
                </div>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-4">
              <KeyValue label="Registered" value={formatDate(open.createdAt)} />
              <KeyValue label="Phone" value={open.phone || open.latest?.form?.contact?.mobile} />
              <KeyValue label="CNIC" value={open.latest?.form?.personal?.cnic} />
              <KeyValue label="City" value={open.latest?.form?.contact?.city} />
            </dl>
            <div className="flex items-center gap-3 rounded-xl bg-ivory-50 p-3.5 text-sm">
              <Bell className="h-4 w-4 text-ink-400" aria-hidden />
              <span><strong>{open.notifications}</strong> notifications · {open.unread} unread</span>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-400">Applications</p>
              {open.apps.length === 0 ? <p className="text-sm text-ink-500">No applications submitted.</p> : (
                <ul className="space-y-2">
                  {open.apps.map((a) => (
                    <li key={a.id}>
                      <Link to={`/admin/applications/${a.id}`} className="flex items-center justify-between gap-2 rounded-xl border border-ink-100 px-3.5 py-2.5 hover:bg-ivory-50">
                        <span className="min-w-0"><span className="block font-mono text-xs text-ink-700">{a.id}</span><span className="text-xs text-ink-400">Updated {timeAgo(a.updatedAt)}</span></span>
                        <StatusBadge status={a.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="flex flex-wrap gap-2 border-t border-ink-100 pt-5">
              {open.latest && <Button icon={Eye} to={`/admin/applications/${open.latest.id}`}>View application</Button>}
              <Button variant="outline" icon={Mail} to={`/admin/email?to=${open.id}`}>Email</Button>
              {open.status === 'suspended'
                ? <Button variant="secondary" icon={CheckCircle2} onClick={() => setConfirm({ id: open.id, email: open.email, next: 'active' })}>Activate</Button>
                : <Button variant="danger" icon={Ban} onClick={() => setConfirm({ id: open.id, email: open.email, next: 'suspended' })}>Suspend</Button>}
            </div>
          </div>
        )}
      </Drawer>

      <ConfirmDialog open={Boolean(confirm)} onClose={() => setConfirm(null)} onConfirm={changeStatus} loading={saving}
        tone={confirm?.next === 'suspended' ? 'danger' : 'gold'} confirmLabel={confirm?.next === 'suspended' ? 'Suspend account' : 'Activate account'}
        title={confirm?.next === 'suspended' ? 'Suspend this account?' : 'Activate this account?'}
        message={confirm?.next === 'suspended' ? `${confirm?.email} will not be able to sign in or update applications until reactivated.` : `${confirm?.email} will be able to sign in again.`} />
    </div>
  )
}
