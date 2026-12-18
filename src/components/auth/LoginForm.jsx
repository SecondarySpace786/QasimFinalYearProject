import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { LogIn, Mail, Sparkles } from 'lucide-react'
import { Button } from '../ui/Button'
import { Checkbox, Input } from '../ui/Field'
import { PasswordField } from '../ui/Inputs'
import { useToast } from '../ui/Overlay'
import { login } from '../../services/authService'
import { DEMO_ACCOUNTS } from '../../data/seed'
import { EMAIL_RE } from '../../lib/validators'
import { FormAlert } from './AuthLayout'

function DemoAccountBox({ role, onFill }) {
  const demo = DEMO_ACCOUNTS[role]
  return (
    <div className="mt-6 rounded-xl border border-dashed border-gold-300 bg-gold-50/60 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-ink-800"><Sparkles className="h-4 w-4 text-gold-600" />Demo account</p>
          <p className="mt-1 truncate text-xs text-ink-500">{demo.name} · {demo.email}</p>
        </div>
        <Button size="xs" variant="outline" onClick={() => onFill(demo)}>Use demo</Button>
      </div>
    </div>
  )
}

function describeError(err, email, role) {
  if (err.code === 'unverified') {
    return {
      title: 'Email not verified',
      body: <>Please verify your email address first. <Link className="font-semibold underline" to={`/verify-email?email=${encodeURIComponent(email)}&role=${role}`}>Verify now</Link></>,
      tone: 'warning',
    }
  }
  if (/approval/i.test(err.message)) return { title: 'Account pending approval', body: `${err.message}. You will be able to sign in once approved.`, tone: 'warning' }
  if (/suspended/i.test(err.message)) return { title: 'Account suspended', body: 'This account has been suspended. Contact a Super Administrator to restore access.', tone: 'error' }
  return { title: 'Sign-in failed', body: err.message, tone: 'error' }
}

/** Shared email + password sign-in used by both portals. */
export function LoginForm({ portal: role }) {
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()
  const [form, setForm] = useState({ email: '', password: '', remember: false })
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState(null)
  const [loading, setLoading] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    const next = {}
    if (!EMAIL_RE.test(form.email.trim())) next.email = 'Enter a valid email address'
    if (!form.password) next.password = 'Enter your password'
    setErrors(next)
    setFailure(null)
    if (Object.keys(next).length) return
    setLoading(true)
    try {
      const user = await login({ ...form, email: form.email.trim(), role })
      toast.success(`Welcome, ${user.name.split(' ')[0]}`)
      navigate(location.state?.from || `/${role}`, { replace: true })
    } catch (err) {
      setFailure(describeError(err, form.email.trim(), role))
      setLoading(false)
    }
  }

  return (
    <>
      {failure && <FormAlert title={failure.title} tone={failure.tone}>{failure.body}</FormAlert>}
      <form onSubmit={submit} noValidate className="space-y-4">
        <Input label={role === 'admin' ? 'Official email' : 'Email address'} type="email" leading={Mail} value={form.email} onChange={set('email')} error={errors.email} autoComplete="email" required />
        <PasswordField value={form.password} onChange={set('password')} error={errors.password} />
        <div className="flex items-center justify-between gap-3">
          <Checkbox label="Remember me" checked={form.remember} onChange={set('remember')} />
          <Link to={`/forgot-password?role=${role}`} className="text-sm font-medium text-brand-2 hover:underline">Forgot password?</Link>
        </div>
        <Button type="submit" size="lg" className="w-full" icon={LogIn} loading={loading}>Sign in</Button>
      </form>
      <DemoAccountBox role={role} onFill={(d) => { setForm((f) => ({ ...f, email: d.email, password: d.password })); setErrors({}); setFailure(null) }} />
    </>
  )
}
