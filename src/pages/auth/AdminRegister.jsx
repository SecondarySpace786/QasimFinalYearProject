import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Briefcase, Hourglass, KeyRound, Mail, MailCheck, ShieldCheck, User, UserPlus } from 'lucide-react'
import { AuthLayout, FormAlert } from '../../components/auth/AuthLayout'
import { Button } from '../../components/ui/Button'
import { Input, Select } from '../../components/ui/Field'
import { PasswordField } from '../../components/ui/Inputs'
import { useToast } from '../../components/ui/Overlay'
import { registerAdmin } from '../../services/authService'
import { EMAIL_RE, validatePassword } from '../../lib/validators'
import { useDb } from '../../store/db'

const WORKFLOW = [
  { icon: UserPlus, title: 'Request submitted', text: 'Your account was created with status “pending approval”.' },
  { icon: ShieldCheck, title: 'Super Administrator review', text: 'A Super Administrator confirms your identity and assigns a role (Admission Officer, Department Coordinator or Auditor) under Roles & Access.' },
  { icon: MailCheck, title: 'Activation', text: 'Once approved, your email is marked verified and you can sign in. Staff invited by a Super Administrator can skip this wait by entering their invitation code at registration.' },
]

function PendingApproval({ email, verifyUrl }) {
  return (
    <div className="text-center">
      <motion.span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gold-50 text-gold-700 ring-8 ring-gold-50/60" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
        <Hourglass className="h-7 w-7" />
      </motion.span>
      <h2 className="mt-5 font-display text-2xl font-semibold text-ink-900">Awaiting approval</h2>
      <p className="mt-2 text-sm text-ink-500">Your administrator request for <span className="font-semibold text-ink-800">{email}</span> has been received.</p>
      <ol className="mt-6 space-y-4 text-left">
        {WORKFLOW.map((s, i) => (
          <motion.li key={s.title} className="flex gap-3" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.12 }}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ivory-200 text-brand"><s.icon className="h-4 w-4" /></span>
            <span><span className="block text-sm font-semibold text-ink-800">{i + 1}. {s.title}</span><span className="block text-sm text-ink-500">{s.text}</span></span>
          </motion.li>
        ))}
      </ol>
      <div className="mt-7 grid gap-2 sm:grid-cols-2">
        <Button to={verifyUrl} variant="outline" icon={MailCheck}>Verify email now</Button>
        <Button to="/admin/login">Go to sign in</Button>
      </div>
    </div>
  )
}

function validate(f) {
  const e = {}
  if (!f.universityId) e.universityId = 'Select your university'
  if (f.name.trim().length < 3) e.name = 'Enter your full name'
  if (!EMAIL_RE.test(f.email.trim())) e.email = 'Enter a valid official email address'
  if (!f.designation.trim()) e.designation = 'Enter your designation'
  if (validatePassword(f.password)) e.password = 'Password does not meet all requirements'
  if (f.confirmPassword !== f.password) e.confirmPassword = 'Passwords do not match'
  return e
}

export default function AdminRegister() {
  const navigate = useNavigate()
  const toast = useToast()
  const universities = useDb((db) => db.universities)
  const currentId = useDb((db) => db.university.id)
  const [form, setForm] = useState({ universityId: currentId, name: '', email: '', designation: '', inviteCode: '', password: '', confirmPassword: '' })
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState('')
  const [loading, setLoading] = useState(false)
  const [pending, setPending] = useState(null)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    const next = validate(form)
    setErrors(next)
    setFailure('')
    if (Object.keys(next).length) return
    setLoading(true)
    try {
      const res = await registerAdmin({ ...form, email: form.email.trim(), inviteCode: form.inviteCode.trim() })
      const verifyUrl = `/verify-email?email=${encodeURIComponent(res.email)}&role=admin`
      if (res.status === 'pending') {
        setPending({ email: res.email, verifyUrl })
        return
      }
      toast.email('Verification code sent', 'Check the simulated inbox on the next screen.')
      navigate(verifyUrl)
    } catch (err) {
      setFailure(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (pending) return <AuthLayout portal="admin"><PendingApproval {...pending} /></AuthLayout>

  return (
    <AuthLayout portal="admin" wide title="Request administrator access" subtitle="Admissions staff accounts are approved by a Super Administrator or activated with an invitation code."
      footer={<>Already have access? <Link to="/admin/login" className="font-semibold text-brand-2 hover:underline">Sign in</Link></>}>
      {failure && <FormAlert title="Registration failed">{failure}</FormAlert>}
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Select label="University" required className="sm:col-span-2" value={form.universityId} onChange={set('universityId')} error={errors.universityId}
          options={universities.map((u) => ({ value: u.id, label: `${u.name} (${u.shortName})` }))} />
        <Input label="Full name" leading={User} value={form.name} onChange={set('name')} error={errors.name} autoComplete="name" required />
        <Input label="Designation" leading={Briefcase} value={form.designation} onChange={set('designation')} error={errors.designation} placeholder="e.g. Admission Officer" required />
        <Input label="Official email" type="email" leading={Mail} value={form.email} onChange={set('email')} error={errors.email} autoComplete="email" required />
        <Input label="Invitation code" leading={KeyRound} value={form.inviteCode} onChange={set('inviteCode')} inputMode="numeric" optional hint="Activates your account immediately if you were invited." />
        <PasswordField className="sm:col-span-2" value={form.password} onChange={set('password')} error={errors.password} autoComplete="new-password" showStrength />
        <PasswordField className="sm:col-span-2" label="Confirm password" name="confirmPassword" value={form.confirmPassword} onChange={set('confirmPassword')} autoComplete="new-password"
          error={errors.confirmPassword || (form.confirmPassword && form.confirmPassword !== form.password ? 'Passwords do not match' : '')}
          hint={form.confirmPassword && form.confirmPassword === form.password ? 'Passwords match' : ''} />
        <Button type="submit" size="lg" className="w-full sm:col-span-2" icon={UserPlus} loading={loading}>Submit request</Button>
      </form>
    </AuthLayout>
  )
}
