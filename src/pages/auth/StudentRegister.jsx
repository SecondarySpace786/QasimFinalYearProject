import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, User, UserPlus } from 'lucide-react'
import { AuthLayout, FormAlert } from '../../components/auth/AuthLayout'
import { Button } from '../../components/ui/Button'
import { Checkbox, Input } from '../../components/ui/Field'
import { PasswordField } from '../../components/ui/Inputs'
import { useToast } from '../../components/ui/Overlay'
import { registerStudent } from '../../services/authService'
import { EMAIL_RE, validatePassword } from '../../lib/validators'

function validate(f) {
  const e = {}
  if (f.name.trim().length < 3) e.name = 'Enter your full name as on your CNIC / B-Form'
  if (!EMAIL_RE.test(f.email.trim())) e.email = 'Enter a valid email address'
  if (validatePassword(f.password)) e.password = 'Password does not meet all requirements'
  if (!f.confirmPassword) e.confirmPassword = 'Confirm your password'
  else if (f.confirmPassword !== f.password) e.confirmPassword = 'Passwords do not match'
  if (!f.acceptTerms) e.acceptTerms = 'You must accept the terms and privacy notice'
  return e
}

export default function StudentRegister() {
  const navigate = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', acceptTerms: false })
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState('')
  const [loading, setLoading] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
  const confirmState = form.confirmPassword ? (form.confirmPassword === form.password ? 'match' : 'mismatch') : null

  const submit = async (e) => {
    e.preventDefault()
    const next = validate(form)
    setErrors(next)
    setFailure('')
    if (Object.keys(next).length) return
    setLoading(true)
    try {
      const res = await registerStudent({ ...form, email: form.email.trim() })
      toast.email('Verification code sent', 'Check the simulated inbox on the next screen.')
      navigate(`/verify-email?email=${encodeURIComponent(res.email)}&role=student`)
    } catch (err) {
      setFailure(err.message)
      setLoading(false)
    }
  }

  return (
    <AuthLayout portal="student" title="Create your applicant account" subtitle="One account for your application, documents and admission updates."
      footer={<>Already registered? <Link to="/student/login" className="font-semibold text-brand-2 hover:underline">Sign in</Link></>}>
      {failure && <FormAlert title="Registration failed">{failure}</FormAlert>}
      <form onSubmit={submit} noValidate className="space-y-4">
        <Input label="Full name" leading={User} value={form.name} onChange={set('name')} error={errors.name} autoComplete="name" required />
        <Input label="Email address" type="email" leading={Mail} value={form.email} onChange={set('email')} error={errors.email} autoComplete="email" hint="We send your verification code and admission updates here." required />
        <PasswordField value={form.password} onChange={set('password')} error={errors.password} autoComplete="new-password" showStrength />
        <PasswordField label="Confirm password" name="confirmPassword" value={form.confirmPassword} onChange={set('confirmPassword')} autoComplete="new-password"
          error={errors.confirmPassword || (confirmState === 'mismatch' ? 'Passwords do not match' : '')} hint={confirmState === 'match' ? 'Passwords match' : ''} />
        <Checkbox checked={form.acceptTerms} onChange={set('acceptTerms')} error={errors.acceptTerms}
          label={<>I accept the <Link to="/terms" target="_blank" className="text-brand-2 underline-offset-2 hover:underline">terms &amp; privacy notice</Link></>}
          description="Your information is used only to process your admission." />
        <Button type="submit" size="lg" className="w-full" icon={UserPlus} loading={loading}>Create account</Button>
      </form>
    </AuthLayout>
  )
}
