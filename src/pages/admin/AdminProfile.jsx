import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, Camera, KeyRound, Save, ShieldCheck, Trash2, User } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Avatar, Badge, Card, CardHeader, EmptyState, KeyValue, PageHeader } from '../../components/ui/Display'
import { Input } from '../../components/ui/Field'
import { PasswordField } from '../../components/ui/Inputs'
import { useToast } from '../../components/ui/Overlay'
import { useRunner } from '../../components/modules/common'
import { changePassword, updateProfile } from '../../services/authService'
import { passwordStrength } from '../../lib/validators'
import { useDb } from '../../store/db'
import { useSession } from '../../store/session'
import { formatBytes, formatDateTime, readFileAsDataUrl, timeAgo } from '../../lib/utils'

const MAX_AVATAR = 200 * 1024

function ProfileCard({ user }) {
  const toast = useToast()
  const input = useRef(null)
  const [p, setP] = useState({ name: user.name || '', designation: user.designation || '', phone: user.phone || '', avatar: user.avatar || '' })
  const [errors, setErrors] = useState({})
  const { busy, run } = useRunner()
  const dirty = ['name', 'designation', 'phone', 'avatar'].some((k) => (user[k] || '') !== p[k])

  const pickAvatar = async (file) => {
    if (!file) return
    if (!file.type.startsWith('image/')) return toast.error('Choose an image file')
    if (file.size > MAX_AVATAR) return toast.error('Photo is too large', `Maximum ${formatBytes(MAX_AVATAR)}`)
    setP({ ...p, avatar: await readFileAsDataUrl(file) })
  }
  const save = () => {
    const e = {}
    if (p.name.trim().length < 3) e.name = 'Enter your full name'
    if (p.phone && !/^\+?[\d\s-]{7,16}$/.test(p.phone)) e.phone = 'Enter a valid phone number'
    setErrors(e)
    if (Object.keys(e).length) return
    run('save', () => updateProfile({ ...p, name: p.name.trim(), designation: p.designation.trim() }), 'Profile updated')
  }

  return (
    <Card>
      <CardHeader icon={User} title="Profile" action={<Button size="sm" icon={Save} disabled={!dirty} loading={busy === 'save'} onClick={save}>Save profile</Button>} />
      <div className="card-pad space-y-5">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={p.name} src={p.avatar} size="xl" />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" icon={Camera} onClick={() => input.current?.click()}>{p.avatar ? 'Change photo' : 'Upload photo'}</Button>
            {p.avatar && <Button size="sm" variant="ghost" icon={Trash2} onClick={() => setP({ ...p, avatar: '' })}>Remove</Button>}
            <input ref={input} type="file" accept="image/*" className="sr-only" aria-label="Upload profile photo" onChange={(e) => { pickAvatar(e.target.files?.[0]); e.target.value = '' }} />
          </div>
          <p className="w-full text-xs text-ink-400">JPG or PNG up to 200 KB.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Full name" required value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} error={errors.name} autoComplete="name" />
          <Input label="Designation" value={p.designation} onChange={(e) => setP({ ...p, designation: e.target.value })} />
          <Input label="Phone" type="tel" value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} error={errors.phone} autoComplete="tel" placeholder="+92 300 0000000" />
          <Input label="Email" value={user.email} disabled hint="Contact a Super Administrator to change your sign-in email." />
        </div>
      </div>
    </Card>
  )
}

function PasswordCard() {
  const [f, setF] = useState({ current: '', next: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const { busy, run } = useRunner()
  const submit = async (e) => {
    e.preventDefault()
    const err = {}
    if (!f.current) err.current = 'Enter your current password'
    if (!passwordStrength(f.next).allPassed) err.next = 'Password does not meet all requirements'
    if (f.next !== f.confirm) err.confirm = 'Passwords do not match'
    setErrors(err)
    if (Object.keys(err).length) return
    const { ok } = await run('pw', () => changePassword(f.current, f.next, f.confirm), 'Password changed')
    if (ok) setF({ current: '', next: '', confirm: '' })
  }
  return (
    <Card>
      <CardHeader icon={KeyRound} title="Change password" />
      <form className="card-pad space-y-4" onSubmit={submit}>
        <PasswordField label="Current password" name="current-password" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} error={errors.current} />
        <PasswordField label="New password" name="new-password" autoComplete="new-password" showStrength value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} error={errors.next} />
        <PasswordField label="Confirm new password" name="confirm-password" autoComplete="new-password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} error={errors.confirm} />
        <div className="flex justify-end"><Button type="submit" loading={busy === 'pw'}>Update password</Button></div>
      </form>
    </Card>
  )
}

export default function AdminProfile() {
  const { user } = useSession()
  const role = useDb((db) => db.roles.find((r) => r.id === user?.roleId))
  const university = useDb((db) => db.universities?.find((u) => u.id === user?.universityId) || db.university)
  const activity = useDb((db) => db.activity.filter((a) => a.actor === user?.name).slice(0, 10))
  if (!user) return null

  return (
    <div>
      <PageHeader eyebrow="Account" title="My profile" subtitle="Your administrator details, password and recent activity." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <ProfileCard key={user.id} user={user} />
          <PasswordCard />
        </div>
        <div className="space-y-6">
          <Card>
            <CardHeader icon={ShieldCheck} title="Account details" />
            <dl className="card-pad grid grid-cols-2 gap-4">
              <KeyValue label="Role" value={role?.name} />
              <KeyValue label="Status" value={<Badge tone={user.status === 'active' ? 'emerald' : 'gold'} dot>{user.status}</Badge>} />
              <KeyValue className="col-span-2" label="University" value={university?.name} />
              <KeyValue label="Last sign-in" value={formatDateTime(user.lastLoginAt)} />
              <KeyValue label="Member since" value={formatDateTime(user.createdAt)} />
              <KeyValue className="col-span-2" label="Permissions" value={role ? `${role.permissions.length} granted` : '—'} />
            </dl>
          </Card>
          <Card>
            <CardHeader icon={Activity} title="My recent activity" action={<Link to="/admin/activity" className="text-xs font-semibold text-brand-2 hover:underline">View all</Link>} />
            {activity.length === 0 ? <EmptyState icon={Activity} title="No activity yet" className="py-10" /> : (
              <ol className="divide-y divide-ink-50">
                {activity.map((a) => (
                  <li key={a.id} className="px-5 py-3 sm:px-6">
                    <p className="text-sm font-medium text-ink-800">{a.action}</p>
                    <p className="text-xs text-ink-400">{a.target ? `${a.target} · ` : ''}{timeAgo(a.at)}</p>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
