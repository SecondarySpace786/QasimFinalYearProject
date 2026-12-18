import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpenCheck, Camera, KeyRound, Save, ShieldCheck, Trash2, UserCircle } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Field'
import { PasswordField } from '../../components/ui/Inputs'
import { Avatar, Badge, Card, CardHeader, EmptyState, KeyValue, PageHeader, StatusBadge } from '../../components/ui/Display'
import { useToast } from '../../components/ui/Overlay'
import { studentStatus } from '../../components/student/studentData'
import { changePassword, updateProfile } from '../../services/authService'
import { formatDate, formatDateTime, readFileAsDataUrl } from '../../lib/utils'
import { useDb } from '../../store/db'
import { useSession } from '../../store/session'

const MAX_AVATAR_BYTES = 200 * 1024

function ProfileForm({ user }) {
  const toast = useToast()
  const fileRef = useRef(null)
  const [form, setForm] = useState({ name: user.name, phone: user.phone || '', avatar: user.avatar || '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const pickAvatar = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) return setErrors((x) => ({ ...x, avatar: 'Use a PNG, JPG or WebP image' }))
    if (file.size > MAX_AVATAR_BYTES) return setErrors((x) => ({ ...x, avatar: 'Image must be 200 KB or smaller' }))
    setErrors((x) => ({ ...x, avatar: '' }))
    const avatar = await readFileAsDataUrl(file)
    setForm((f) => ({ ...f, avatar }))
  }

  const submit = async (e) => {
    e.preventDefault()
    const next = {}
    if (form.name.trim().length < 3) next.name = 'Enter your full name'
    if (form.phone && !/^[+\d][\d\s-]{6,17}$/.test(form.phone.trim())) next.phone = 'Enter a valid phone number'
    setErrors(next)
    if (Object.keys(next).length) return
    setSaving(true)
    try {
      await updateProfile({ name: form.name.trim(), phone: form.phone.trim(), avatar: form.avatar })
      toast.success('Profile updated')
    } catch (err) {
      toast.error('Could not save profile', err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={form.name} src={form.avatar} size="xl" />
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" icon={Camera} onClick={() => fileRef.current?.click()}>Upload photo</Button>
            {form.avatar && <Button size="sm" variant="ghost" icon={Trash2} onClick={() => setForm((f) => ({ ...f, avatar: '' }))}>Remove</Button>}
          </div>
          <p className={errors.avatar ? 'error-text' : 'hint mt-0'}>{errors.avatar || 'PNG, JPG or WebP, up to 200 KB.'}</p>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={pickAvatar} aria-label="Upload profile photo" tabIndex={-1} />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Full name" required value={form.name} onChange={set('name')} error={errors.name} autoComplete="name" />
        <Input label="Phone" value={form.phone} onChange={set('phone')} error={errors.phone} placeholder="+92 300-0000000" autoComplete="tel" optional />
        <Input label="Email address" value={user.email} disabled hint="Your sign-in email cannot be changed." className="sm:col-span-2" />
      </div>
      <div className="flex justify-end"><Button type="submit" icon={Save} loading={saving}>Save changes</Button></div>
    </form>
  )
}

function PasswordForm() {
  const toast = useToast()
  const empty = { current: '', next: '', confirm: '' }
  const [form, setForm] = useState(empty)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const mismatch = Boolean(form.confirm) && form.confirm !== form.next

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      await changePassword(form.current, form.next, form.confirm)
      setForm(empty)
      toast.success('Password changed', 'Use your new password next time you sign in.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4 p-5 sm:p-6">
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{error}</p>}
      <PasswordField label="Current password" name="current" value={form.current} onChange={set('current')} autoComplete="current-password" />
      <PasswordField label="New password" name="new" value={form.next} onChange={set('next')} autoComplete="new-password" showStrength />
      <PasswordField label="Confirm new password" name="confirm" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" error={mismatch ? 'Passwords do not match' : ''} />
      <div className="flex justify-end"><Button type="submit" icon={KeyRound} loading={saving} disabled={!form.current || !form.next || mismatch}>Update password</Button></div>
    </form>
  )
}

export default function StudentProfile() {
  const { user } = useSession()
  const apps = useDb((db) => db.applications.filter((a) => a.studentId === user.id))
  const programs = useDb((db) => db.programs)
  return (
    <div>
      <PageHeader eyebrow="Account" title="Profile & Settings" subtitle="Manage your personal details, profile photo and password." />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card><CardHeader title="Personal profile" icon={UserCircle} /><ProfileForm user={user} /></Card>
          <Card><CardHeader title="Change password" subtitle="Use at least 8 characters with upper and lower case, a number and a symbol." icon={KeyRound} /><PasswordForm /></Card>
        </div>
        <div className="space-y-6">
          <Card>
            <CardHeader title="Account information" icon={ShieldCheck} />
            <dl className="grid gap-4 p-5 sm:p-6">
              <KeyValue label="Account type" value="Applicant (student)" />
              <KeyValue label="Email verification" value={user.verified ? <Badge tone="emerald" dot>Verified</Badge> : <Badge tone="gold" dot>Not verified</Badge>} />
              <KeyValue label="Member since" value={formatDate(user.createdAt)} />
              <KeyValue label="Last sign-in" value={formatDateTime(user.lastLoginAt)} />
            </dl>
          </Card>
          <Card>
            <CardHeader title="Application history" icon={BookOpenCheck} />
            {apps.length === 0 ? <EmptyState icon={BookOpenCheck} title="No applications yet" className="py-8" action={<Button to="/student/apply" size="sm">Start application</Button>} /> : (
              <ul className="divide-y divide-ink-50">
                {apps.map((a) => (
                  <li key={a.id}>
                    <Link to={`/student/applications/${a.id}`} className="flex items-center justify-between gap-3 px-5 py-3 transition hover:bg-ivory-50 sm:px-6">
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-ink-800">{programs.find((p) => p.id === a.form.program.programId)?.name || a.id}</span>
                        <span className="block font-mono text-xs text-ink-400">{a.id} · {formatDate(a.submittedAt)}</span>
                      </span>
                      <StatusBadge status={studentStatus(a.status)} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
