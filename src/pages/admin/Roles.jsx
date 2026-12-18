import { useState } from 'react'
import { Ban, Copy, Mail, UserCheck, UserPlus, Users, UserX, Workflow } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Avatar, Badge, Card, CardHeader, EmptyState, PageHeader, SimulatedTag } from '../../components/ui/Display'
import { Input, Select } from '../../components/ui/Field'
import { ConfirmDialog, Modal, useToast } from '../../components/ui/Overlay'
import { Notice, useRunner } from '../../components/modules/common'
import { RolesMatrix } from '../../components/modules/roles/RolesMatrix'
import { inviteAdmin, setAdminStatus, updateAdmin } from '../../services/authService'
import { EMAIL_RE } from '../../lib/validators'
import { useDb } from '../../store/db'
import { useSession } from '../../store/session'
import { formatDate, formatDateTime } from '../../lib/utils'

const STATUS_TONE = { active: ['emerald', 'Active'], pending: ['gold', 'Pending approval'], invited: ['royal', 'Invited'], suspended: ['red', 'Suspended'], rejected: ['neutral', 'Rejected'] }

function InviteModal({ onClose }) {
  const roles = useDb((db) => db.roles)
  const university = useDb((db) => db.university)
  const [f, setF] = useState({ name: '', email: '', designation: '', roleId: 'role_officer' })
  const [errors, setErrors] = useState({})
  const [sent, setSent] = useState(null)
  const { busy, run } = useRunner()
  const toast = useToast()
  const link = `${window.location.origin}/admin/register`

  const submit = async () => {
    const e = {}
    if (!f.name.trim()) e.name = 'Name is required'
    if (!EMAIL_RE.test(f.email)) e.email = 'Enter a valid email address'
    if (!f.designation.trim()) e.designation = 'Designation is required'
    setErrors(e)
    if (Object.keys(e).length) return
    const { ok, result } = await run('invite', () => inviteAdmin({ ...f, name: f.name.trim() }), 'Invitation created')
    if (ok) setSent(result.inviteCode)
  }

  return (
    <Modal open onClose={onClose} icon={UserPlus} size="lg" title={sent ? 'Invitation ready' : 'Invite administrator'}
      footer={sent ? <Button onClick={onClose}>Done</Button> : <><Button variant="outline" onClick={onClose}>Cancel</Button><Button icon={Mail} loading={busy === 'invite'} onClick={submit}>Send invitation</Button></>}>
      {sent ? (
        <div className="space-y-4">
          <Notice tone="violet" title="Simulated invitation email">No email is sent in this demo. Share the code and link below with the invitee.</Notice>
          <div className="rounded-2xl border border-ink-100 bg-ivory-50 p-5 text-sm text-ink-700">
            <p className="text-xs text-ink-400">To: {f.name} &lt;{f.email}&gt;</p>
            <p className="mt-1 font-semibold text-ink-900">You’re invited to administer {university.name} admissions</p>
            <p className="mt-3">Dear {f.name},</p>
            <p className="mt-2">You have been invited to join the {university.shortName} admissions portal as <strong>{roles.find((r) => r.id === f.roleId)?.name}</strong>. Register at the link below with this email address and enter your invitation code to activate your account immediately.</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span className="rounded-xl bg-white px-4 py-2 font-mono text-lg font-bold tracking-[0.3em] text-brand ring-1 ring-ink-100">{sent}</span>
              <Button size="sm" variant="outline" icon={Copy} onClick={() => { navigator.clipboard?.writeText(`${link}\nInvitation code: ${sent}`); toast.success('Invitation copied') }}>Copy link & code</Button>
            </div>
            <p className="mt-3 break-all text-xs text-brand-2">{link}</p>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Full name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} error={errors.name} />
          <Input label="Email" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} error={errors.email} />
          <Input label="Designation" required value={f.designation} onChange={(e) => setF({ ...f, designation: e.target.value })} error={errors.designation} placeholder="e.g. Admission Officer" />
          <Select label="Role" placeholder={null} options={roles.map((r) => ({ value: r.id, label: r.name }))} value={f.roleId} onChange={(e) => setF({ ...f, roleId: e.target.value })} />
        </div>
      )}
    </Modal>
  )
}

export default function Roles() {
  const { user: me } = useSession()
  const admins = useDb((db) => db.users.filter((u) => u.role === 'admin'))
  const roles = useDb((db) => db.roles)
  const toast = useToast()
  const { busy, run } = useRunner()
  const [inviting, setInviting] = useState(false)
  const [confirm, setConfirm] = useState(null)
  const pending = admins.filter((u) => u.status === 'pending')
  const roleName = (id) => roles.find((r) => r.id === id)?.name || '—'

  const changeRole = (u, roleId) => run(`role-${u.id}`, () => updateAdmin(u.id, { roleId }), `${u.name} is now ${roleName(roleId)}`)
  const confirmAction = async () => {
    const { user, status } = confirm
    await run('status', () => setAdminStatus(user.id, status), { active: `${user.name} activated`, suspended: `${user.name} suspended`, rejected: `Request from ${user.name} rejected` }[status])
    setConfirm(null)
  }

  return (
    <div>
      <PageHeader eyebrow="Administration" title="Roles & Access" subtitle="Who can administer admissions, and what each role may do."
        actions={<Button icon={UserPlus} onClick={() => setInviting(true)}>Invite administrator</Button>} />

      <Notice icon={Workflow} tone="royal" title="Approval & invitation workflow" className="mb-6">
        The very first administrator is activated automatically. Anyone else who registers at /admin/register stays <strong>Pending</strong> until a Super Administrator approves them here. Invited administrators receive a one-time code; registering with that code activates the account immediately. A future FastAPI backend would enforce these permissions server-side on every endpoint and send the invitation email via SMTP. <SimulatedTag className="ml-1" />
      </Notice>

      {pending.length > 0 && (
        <Card className="mb-6 border-gold-200">
          <CardHeader icon={UserCheck} title={`Pending approvals (${pending.length})`} subtitle="Administrators who registered without an invitation" />
          <ul className="divide-y divide-ink-50">
            {pending.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5 sm:px-6">
                <Avatar name={u.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink-800">{u.name}</p>
                  <p className="text-xs text-ink-400">{u.email} · {u.designation} · requested {formatDate(u.createdAt)}</p>
                </div>
                <Button size="sm" variant="outline" icon={UserX} onClick={() => setConfirm({ user: u, status: 'rejected' })}>Reject</Button>
                <Button size="sm" variant="secondary" icon={UserCheck} loading={busy === `ok-${u.id}`} onClick={() => run(`ok-${u.id}`, () => setAdminStatus(u.id, 'active'), `${u.name} approved`)}>Approve</Button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card className="mb-6">
        <CardHeader icon={Users} title="Administrators" subtitle={`${admins.length} accounts`} />
        {admins.length === 0 ? <EmptyState title="No administrators" /> : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead><tr><th>Administrator</th><th>Designation</th><th>Role</th><th>Status</th><th>Last sign-in</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {admins.map((u) => {
                  const [tone, label] = STATUS_TONE[u.status] || ['neutral', u.status]
                  const self = u.id === me?.id
                  return (
                    <tr key={u.id}>
                      <td><div className="flex items-center gap-3"><Avatar name={u.name} src={u.avatar} size="sm" /><div><p className="font-semibold text-ink-900">{u.name}{self && <span className="ml-1.5 text-xs font-normal text-ink-400">(you)</span>}</p><p className="text-xs text-ink-400">{u.email}</p></div></div></td>
                      <td className="text-xs">{u.designation || '—'}</td>
                      <td>
                        <label className="sr-only" htmlFor={`role-${u.id}`}>Role for {u.name}</label>
                        <select id={`role-${u.id}`} value={u.roleId || ''} disabled={self || busy === `role-${u.id}`} onChange={(e) => changeRole(u, e.target.value)} className="input w-48 py-1.5">
                          {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                        </select>
                      </td>
                      <td><Badge tone={tone} dot>{label}</Badge></td>
                      <td className="whitespace-nowrap text-xs">{u.lastLoginAt ? formatDateTime(u.lastLoginAt) : 'Never'}</td>
                      <td className="text-right">
                        {self ? null : u.status === 'active' ? (
                          <Button size="xs" variant="outline" icon={Ban} onClick={() => setConfirm({ user: u, status: 'suspended' })}>Suspend</Button>
                        ) : ['suspended', 'rejected'].includes(u.status) ? (
                          <Button size="xs" variant="outline" icon={UserCheck} onClick={() => setConfirm({ user: u, status: 'active' })}>Activate</Button>
                        ) : u.status === 'invited' && u.inviteCode ? (
                          <Button size="xs" variant="ghost" icon={Copy} onClick={() => { navigator.clipboard?.writeText(u.inviteCode || ''); toast.info('Invitation code copied', `Code ${u.inviteCode}`) }}>Copy code</Button>
                        ) : null}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <RolesMatrix />

      {inviting && <InviteModal onClose={() => setInviting(false)} />}
      <ConfirmDialog open={Boolean(confirm)} onClose={() => setConfirm(null)} loading={busy === 'status'} tone={confirm?.status === 'active' ? 'gold' : 'danger'}
        title={{ active: 'Activate administrator?', suspended: 'Suspend administrator?', rejected: 'Reject this request?' }[confirm?.status] || ''}
        confirmLabel={{ active: 'Activate', suspended: 'Suspend', rejected: 'Reject' }[confirm?.status] || 'Confirm'}
        message={confirm && ({ active: `${confirm.user.name} will be able to sign in again.`, suspended: `${confirm.user.name} will be signed out of new sessions and cannot sign in until reactivated.`, rejected: `${confirm.user.name} will not be able to sign in. You can activate the account later.` }[confirm.status])}
        onConfirm={confirmAction} />
    </div>
  )
}
