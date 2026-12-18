import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { KeyRound, LinkIcon, LogIn } from 'lucide-react'
import { AuthLayout, FormAlert, SuccessCheck } from '../../components/auth/AuthLayout'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/Display'
import { PasswordField } from '../../components/ui/Inputs'
import { resetPassword } from '../../services/authService'
import { validatePassword } from '../../lib/validators'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const token = params.get('token')
  const [form, setForm] = useState({ password: '', confirm: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [doneRole, setDoneRole] = useState(null)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const mismatch = Boolean(form.confirm) && form.confirm !== form.password

  const submit = async (e) => {
    e.preventDefault()
    if (validatePassword(form.password)) return setError('Password does not meet all requirements')
    if (form.password !== form.confirm) return setError('Passwords do not match')
    setError('')
    setLoading(true)
    try {
      const { role } = await resetPassword(token, form.password, form.confirm)
      setDoneRole(role)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return (
      <AuthLayout>
        <EmptyState icon={LinkIcon} title="Reset link missing" description="Open the link from your password reset email, or request a new one."
          action={<Button to="/forgot-password">Request a new link</Button>} className="py-6" />
      </AuthLayout>
    )
  }

  if (doneRole) {
    return (
      <AuthLayout portal={doneRole}>
        <div className="py-4 text-center">
          <SuccessCheck />
          <h1 className="mt-6 font-display text-2xl font-semibold text-ink-900">Password updated</h1>
          <p className="mt-2 text-sm text-ink-500">Your password has been changed. Sign in with your new password.</p>
          <Button to={`/${doneRole}/login`} size="lg" icon={LogIn} className="mt-6 w-full">Continue to sign in</Button>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Choose a new password" subtitle="Use a strong password you have not used before."
      footer={<Link to="/forgot-password" className="font-semibold text-brand-2 hover:underline">Request a new link</Link>}>
      {error && <FormAlert title="Could not reset password">{error}</FormAlert>}
      <form onSubmit={submit} noValidate className="space-y-4">
        <PasswordField label="New password" value={form.password} onChange={set('password')} autoComplete="new-password" showStrength />
        <PasswordField label="Confirm new password" name="confirm" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" error={mismatch ? 'Passwords do not match' : ''} />
        <Button type="submit" size="lg" className="w-full" icon={KeyRound} loading={loading}>Update password</Button>
      </form>
    </AuthLayout>
  )
}
