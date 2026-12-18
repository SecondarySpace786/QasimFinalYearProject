import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Mail, Send } from 'lucide-react'
import { AuthLayout, FormAlert, SimulatedEmailCard } from '../../components/auth/AuthLayout'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Field'
import { requestPasswordReset } from '../../services/authService'
import { EMAIL_RE } from '../../lib/validators'

export default function ForgotPassword() {
  const [params] = useSearchParams()
  const role = params.get('role') === 'admin' ? 'admin' : 'student'
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  const submit = async (e) => {
    e.preventDefault()
    if (!EMAIL_RE.test(email.trim())) return setError('Enter a valid email address')
    setError('')
    setLoading(true)
    try {
      const { token } = await requestPasswordReset(email.trim())
      setResult({ token, email: email.trim() })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const backLink = <Link to={`/${role}/login`} className="inline-flex items-center gap-1 font-semibold text-brand-2 hover:underline"><ArrowLeft className="h-4 w-4" />Back to sign in</Link>

  return (
    <AuthLayout portal={role} title="Reset your password" subtitle="Enter the email address of your account and we will send you a secure reset link." footer={backLink}>
      {result ? (
        <div className="space-y-5">
          <FormAlert tone="success" title="Check your email">If an account exists for {result.email}, a password reset link has been sent. The link expires in 30 minutes.</FormAlert>
          {result.token && (
            <SimulatedEmailCard to={result.email} subject="Reset your admissions portal password">
              <p className="text-ink-600">Email delivery is simulated in this demo. Use the link below to choose a new password.</p>
              <Link to={`/reset-password?token=${result.token}`} className="mt-3 inline-flex items-center gap-1.5 break-all rounded-lg bg-white px-3 py-2 font-mono text-xs font-semibold text-brand-2 ring-1 ring-violet-200 hover:underline">
                /reset-password?token={result.token}
              </Link>
            </SimulatedEmailCard>
          )}
          <Button variant="outline" className="w-full" onClick={() => setResult(null)}>Use a different email</Button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <Input label="Email address" type="email" leading={Mail} value={email} onChange={(e) => setEmail(e.target.value)} error={error} autoComplete="email" required />
          <Button type="submit" size="lg" className="w-full" icon={Send} loading={loading}>Send reset link</Button>
        </form>
      )}
    </AuthLayout>
  )
}
