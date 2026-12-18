import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { LogIn, MailQuestion, RefreshCw, ShieldCheck } from 'lucide-react'
import { AuthLayout, FormAlert, SimulatedEmailCard, SuccessCheck } from '../../components/auth/AuthLayout'
import { CodeInput } from '../../components/auth/CodeInput'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/Display'
import { useToast } from '../../components/ui/Overlay'
import { resendVerification, verifyEmail } from '../../services/authService'
import { useDb } from '../../store/db'

export default function VerifyEmail() {
  const [params] = useSearchParams()
  const email = (params.get('email') || '').trim().toLowerCase()
  const role = params.get('role') === 'admin' ? 'admin' : 'student'
  const toast = useToast()
  const user = useDb((db) => db.users.find((u) => u.email === email))
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (code.length !== 6) return setError('Enter all 6 digits of the code')
    setError('')
    setLoading(true)
    try {
      await verifyEmail(email, code)
      setDone(true)
    } catch (err) {
      setError(err.message)
      setCode('')
    } finally {
      setLoading(false)
    }
  }

  const resend = () => {
    try {
      resendVerification(email)
      setCode('')
      setError('')
      toast.email('New code sent', 'A fresh verification code is in the simulated inbox.')
    } catch (err) {
      toast.error('Could not resend code', err.message)
    }
  }

  if (!user) {
    return (
      <AuthLayout portal={role}>
        <EmptyState icon={MailQuestion} title="Account not found" description="We could not find an account for this verification link. Check the address or register again." className="py-6"
          action={<Button to={`/${role}/register`}>Create an account</Button>} />
      </AuthLayout>
    )
  }

  if (done || user.verified) {
    const pending = role === 'admin' && user.status === 'pending'
    return (
      <AuthLayout portal={role}>
        <div className="py-4 text-center">
          <SuccessCheck />
          <h1 className="mt-6 font-display text-2xl font-semibold text-ink-900">Email verified</h1>
          <p className="mt-2 text-sm text-ink-500">
            {pending ? 'Your email is confirmed. You can sign in once a Super Administrator approves your account.' : `${email} is confirmed. You can now sign in.`}
          </p>
          <Button to={`/${role}/login`} size="lg" icon={LogIn} className="mt-6 w-full">Continue to sign in</Button>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout portal={role} title="Verify your email" subtitle={<>Enter the 6-digit code sent to <span className="font-semibold text-ink-800">{email}</span>.</>}
      footer={<>Wrong address? <Link to={`/${role}/register`} className="font-semibold text-brand-2 hover:underline">Register again</Link></>}>
      {error && <FormAlert title="Verification failed">{error}</FormAlert>}
      <form onSubmit={submit} noValidate className="space-y-5">
        <CodeInput value={code} onChange={setCode} invalid={Boolean(error)} disabled={loading} />
        <Button type="submit" size="lg" className="w-full" icon={ShieldCheck} loading={loading}>Verify email</Button>
      </form>
      <div className="mt-6 space-y-3">
        <SimulatedEmailCard to={email} subject="Your verification code">
          <p className="text-ink-600">Email delivery is simulated in this demo. Your current code is:</p>
          <p className="mt-2 font-mono text-2xl font-bold tracking-[0.4em] text-ink-900">{user.verificationCode}</p>
        </SimulatedEmailCard>
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="text-ink-500">Didn’t get it?</span>
          <Button variant="ghost" size="sm" icon={RefreshCw} onClick={resend}>Resend code</Button>
        </div>
      </div>
    </AuthLayout>
  )
}
