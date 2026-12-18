import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { AlertCircle, ArrowLeft, Check, CheckCircle2, FileCheck2, Lock, ShieldCheck, UserCheck } from 'lucide-react'
import { UniversityLogo, useUniversity } from '../brand/Brand'
import { cn } from '../../lib/utils'

const FEATURES = {
  student: [
    { icon: FileCheck2, title: 'One online application', text: 'Fill the form, upload documents and track progress in one portal.' },
    { icon: ShieldCheck, title: 'Privacy-preserving verification', text: 'Documents are pre-screened on university infrastructure, never sent to third parties.' },
    { icon: UserCheck, title: 'Decided by people', text: 'Every admission decision is made by the Admissions Committee.' },
  ],
  admin: [
    { icon: ShieldCheck, title: 'Four-agent verification pipeline', text: 'Integrity, extraction, cross-verification and eligibility — all on-premise.' },
    { icon: UserCheck, title: 'Human-in-the-loop decisions', text: 'Review AI scorecards, override recommendations and record remarks.' },
    { icon: Lock, title: 'Role-based access', text: 'New administrators are approved or invited by a Super Administrator.' },
  ],
}

function BrandPanel({ portal }) {
  const u = useUniversity()
  return (
    <aside className="relative hidden overflow-hidden bg-brand text-white lg:flex lg:w-[46%] lg:flex-col xl:w-[44%]">
      <div className="absolute inset-0 bg-grid opacity-70" aria-hidden />
      <motion.div className="absolute -right-24 top-1/4 h-96 w-96 rounded-full bg-gold-400/10 blur-3xl" animate={{ scale: [1, 1.12, 1] }} transition={{ duration: 9, repeat: Infinity }} aria-hidden />
      <svg className="absolute -bottom-24 -left-24 h-[420px] w-[420px] text-white/[0.06]" viewBox="0 0 200 200" aria-hidden>
        {[90, 70, 50, 30].map((r) => <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="currentColor" strokeWidth="0.6" />)}
      </svg>
      <div className="relative flex flex-1 flex-col p-10 xl:p-14">
        <Link to="/" className="flex items-center gap-3">
          <UniversityLogo className={cn('h-12', u.logo ? 'w-[4.5rem]' : 'w-12')} />
          <span className="leading-tight">
            <span className="block font-display text-xl font-semibold">{u.name}</span>
            <span className="block text-xs font-medium uppercase tracking-[0.18em] text-gold-300">Admissions {u.session} · {u.academicYear}</span>
          </span>
        </Link>
        <motion.div className="my-auto py-12" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <p className="eyebrow text-gold-300">{portal === 'admin' ? 'Administration Portal' : 'Applicant Portal'}</p>
          <h2 className="mt-3 max-w-md font-display text-3xl font-semibold leading-tight xl:text-4xl">
            {portal === 'admin' ? 'Verify faster. Decide with confidence.' : u.tagline || 'Your future begins with one application.'}
          </h2>
          <div className="gold-rule mt-6" />
          <ul className="mt-8 space-y-5">
            {FEATURES[portal].map((f, i) => (
              <motion.li key={f.title} className="flex gap-4" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.12 }}>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-gold-300 ring-1 ring-white/10"><f.icon className="h-5 w-5" /></span>
                <span>
                  <span className="block font-semibold">{f.title}</span>
                  <span className="block text-sm text-ink-200">{f.text}</span>
                </span>
              </motion.li>
            ))}
          </ul>
        </motion.div>
        <p className="text-xs text-ink-300">Demonstration deployment of AgentAdmit — data is stored only in this browser.</p>
      </div>
    </aside>
  )
}

/** Split-screen shell for every authentication page. */
export function AuthLayout({ portal = 'student', title, subtitle, children, footer, wide = false }) {
  const u = useUniversity()
  return (
    <div className="flex min-h-screen bg-ivory">
      <BrandPanel portal={portal} />
      <main className="flex flex-1 flex-col">
        <div className="flex items-center justify-between px-5 py-5 sm:px-8">
          <Link to="/" className="flex items-center gap-2.5 lg:hidden">
            <UniversityLogo className="h-9 w-9" />
            <span className="font-display text-base font-semibold text-ink-900">{u.shortName}</span>
          </Link>
          <Link to="/" className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-ink-500 hover:text-ink-900"><ArrowLeft className="h-4 w-4" />Back to home</Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-4 pb-10 sm:px-8">
          <motion.div className={cn('w-full', wide ? 'max-w-xl' : 'max-w-md')} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
            <div className="card p-6 sm:p-8">
              {title && (
                <header className="mb-6">
                  <h1 className="font-display text-2xl font-semibold text-ink-900 sm:text-[28px]">{title}</h1>
                  {subtitle && <p className="mt-1.5 text-sm text-ink-500">{subtitle}</p>}
                </header>
              )}
              {children}
            </div>
            {footer && <div className="mt-5 text-center text-sm text-ink-500">{footer}</div>}
          </motion.div>
        </div>
      </main>
    </div>
  )
}

export function FormAlert({ title, children, tone = 'error' }) {
  const styles = tone === 'error' ? 'border-red-200 bg-red-50 text-red-800' : tone === 'warning' ? 'border-orange-200 bg-orange-50 text-orange-900' : 'border-emerald-200 bg-emerald-50 text-emerald-900'
  const Icon = tone === 'success' ? CheckCircle2 : AlertCircle
  return (
    <motion.div role="alert" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className={cn('mb-5 flex gap-3 rounded-xl border px-3.5 py-3 text-sm', styles)}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0">{title && <p className="font-semibold">{title}</p>}<div>{children}</div></div>
    </motion.div>
  )
}

/** Animated check mark used on success screens. */
export function SuccessCheck({ className }) {
  return (
    <div className={cn('relative mx-auto flex h-20 w-20 items-center justify-center', className)}>
      <span className="absolute inset-0 animate-pulse-ring rounded-full bg-emerald-200" aria-hidden />
      <motion.span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lift" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }}>
        <motion.span initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.25 }}><Check className="h-10 w-10" strokeWidth={3} /></motion.span>
      </motion.span>
    </div>
  )
}

/** Card mimicking an email inbox, used where email delivery is simulated. */
export function SimulatedEmailCard({ to, subject, children }) {
  return (
    <div className="overflow-hidden rounded-xl border border-violet-200 bg-violet-50/60">
      <div className="flex items-center justify-between gap-2 border-b border-violet-100 bg-violet-100/60 px-4 py-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-violet-800">Simulated email</p>
        <p className="truncate text-xs text-violet-700">to {to}</p>
      </div>
      <div className="px-4 py-3 text-sm text-ink-700">
        <p className="mb-1.5 font-semibold text-ink-900">{subject}</p>
        {children}
      </div>
    </div>
  )
}
