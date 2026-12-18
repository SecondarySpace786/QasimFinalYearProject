import { motion } from 'framer-motion'
import { ArrowRight, CalendarClock, CheckCircle2, GraduationCap, LogIn, ShieldCheck, UserCheck } from 'lucide-react'
import { admissionState, UniversityLogo, useCountdown, useUniversity } from '../brand/Brand'
import { Button } from '../ui/Button'
import { cn, formatDate } from '../../lib/utils'

const CHIP = {
  open: { label: 'Admissions Open', dot: 'bg-emerald-400', ring: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-100' },
  upcoming: { label: 'Admissions Opening Soon', dot: 'bg-gold-400', ring: 'border-gold-400/30 bg-gold-400/10 text-gold-100' },
  closed: { label: 'Admissions Closed', dot: 'bg-red-400', ring: 'border-red-400/30 bg-red-400/10 text-red-100' },
}

const fadeUp = { hidden: { opacity: 0, y: 22 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } } }

/** Decorative campus line-art built from SVG primitives. */
function Backdrop() {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      <div className="absolute inset-0 bg-grid opacity-70" />
      <div className="absolute -left-40 top-20 h-[520px] w-[520px] rounded-full bg-brand-2/20 blur-[120px]" />
      <div className="absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full bg-gold-500/10 blur-[110px]" />
      <svg className="absolute bottom-0 right-0 h-[70%] w-[60%] text-white/[0.05]" viewBox="0 0 600 400" preserveAspectRatio="xMaxYMax meet">
        <path d="M120 400V230h360v170" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M100 230 300 120l200 110Z" fill="none" stroke="currentColor" strokeWidth="2" />
        {[160, 220, 280, 340, 400, 440].map((x) => <path key={x} d={`M${x} 250v150`} stroke="currentColor" strokeWidth="10" />)}
        <circle cx="300" cy="185" r="26" fill="none" stroke="currentColor" strokeWidth="2" />
        {[60, 120, 180].map((r) => <circle key={r} cx="300" cy="185" r={r + 120} fill="none" stroke="currentColor" strokeWidth="0.75" strokeDasharray="4 8" />)}
      </svg>
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/20 to-transparent" />
    </div>
  )
}

function Countdown({ target, state, opens }) {
  const c = useCountdown(target)
  if (state === 'upcoming') return <p className="text-sm text-ink-200">Applications open on <strong className="text-white">{formatDate(opens)}</strong>.</p>
  if (state === 'closed' || c.closed) return <p className="text-sm text-ink-200">Applications for this session have closed. Follow announcements for the next intake.</p>
  const parts = [['Days', c.days], ['Hours', c.hours], ['Minutes', c.minutes], ['Seconds', c.seconds]]
  return (
    <div>
      <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-gold-300"><CalendarClock className="h-4 w-4" />Applications close {formatDate(target)}</p>
      <div className="flex gap-2" role="timer" aria-label={`${c.days} days ${c.hours} hours remaining`}>
        {parts.map(([label, v]) => (
          <div key={label} className="w-16 rounded-xl border border-white/10 bg-white/5 px-2 py-2 text-center backdrop-blur sm:w-[72px]">
            <span className="block font-display text-2xl font-semibold tabular-nums text-white">{String(v).padStart(2, '0')}</span>
            <span className="text-[10px] uppercase tracking-wider text-ink-300">{label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function FloatingCard({ className, delay, children }) {
  return (
    <motion.div initial={{ opacity: 0, y: 30, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay, duration: 0.8, ease: [0.22, 1, 0.36, 1] }} className={cn('absolute', className)}>
      <div className="animate-float rounded-2xl border border-white/60 bg-white/95 p-4 shadow-lift backdrop-blur" style={{ animationDelay: `${delay}s` }}>{children}</div>
    </motion.div>
  )
}

function HeroVisual({ university }) {
  return (
    <div className="relative mx-auto hidden h-[460px] w-full max-w-md lg:block">
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9 }}
        className="absolute inset-x-6 top-8 bottom-8 flex flex-col items-center justify-center rounded-[2rem] border border-white/10 bg-white/[0.04] backdrop-blur-sm">
        <div className="absolute inset-6 rounded-[1.5rem] border border-dashed border-white/10" />
        <UniversityLogo className="h-32 w-48 p-2 drop-shadow-2xl" />
        <p className="mt-5 font-display text-xl text-white">{university.shortName}</p>
        <p className="text-xs uppercase tracking-[0.2em] text-gold-300">Admissions {university.session}</p>
      </motion.div>
      <FloatingCard className="-left-6 top-10" delay={0.5}>
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><CheckCircle2 className="h-5 w-5" /></span>
          <div><p className="text-sm font-semibold text-ink-900">Documents verified</p><p className="text-xs text-ink-500">9 of 9 · integrity checked</p></div>
        </div>
      </FloatingCard>
      <FloatingCard className="-right-8 -top-6" delay={0.75}>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Merit aggregate · sample</p>
        <p className="mt-1 font-display text-3xl font-semibold text-ink-900">82.46<span className="text-lg text-ink-400">%</span></p>
        <div className="mt-2 h-1.5 w-36 overflow-hidden rounded-full bg-ink-100"><motion.div className="h-full bg-brand-2" initial={{ width: 0 }} animate={{ width: '82%' }} transition={{ delay: 1.2, duration: 1.2 }} /></div>
      </FloatingCard>
      <FloatingCard className="-left-6 bottom-2" delay={1}>
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-50 text-gold-700"><UserCheck className="h-5 w-5" /></span>
          <div><p className="text-sm font-semibold text-ink-900">Committee decision</p><p className="text-xs text-ink-500">Reviewed by a human, always</p></div>
        </div>
      </FloatingCard>
    </div>
  )
}

export function Hero() {
  const u = useUniversity()
  const state = admissionState(u)
  const chip = CHIP[state]
  return (
    <section className="relative overflow-hidden bg-brand pb-20 pt-32 text-white sm:pt-36 lg:pb-28">
      <Backdrop />
      <div className="container-page relative grid items-center gap-12 lg:grid-cols-[1.15fr_1fr]">
        <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.12 } } }}>
          <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-2">
            <span className={cn('inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold', chip.ring)}>
              <span className="relative flex h-2 w-2"><span className={cn('absolute inline-flex h-full w-full animate-ping rounded-full opacity-70', chip.dot)} /><span className={cn('relative h-2 w-2 rounded-full', chip.dot)} /></span>
              {chip.label} · {u.session}
            </span>
            <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-ink-200">Academic year {u.academicYear}</span>
          </motion.div>
          <motion.p variants={fadeUp} className="mt-6 text-sm font-semibold uppercase tracking-[0.2em] text-gold-300">{u.name}</motion.p>
          <motion.h1 variants={fadeUp} className="mt-3 font-display text-4xl font-semibold leading-[1.1] sm:text-5xl xl:text-6xl">
            {u.tagline}. <span className="text-gold-300">Apply for {u.session}.</span>
          </motion.h1>
          <motion.p variants={fadeUp} className="mt-5 max-w-xl text-base leading-relaxed text-ink-200 sm:text-lg">
            Apply online, upload your documents once and follow every step of your admission — with privacy-preserving, AI-assisted document verification and decisions made by our Admissions Committee.
          </motion.p>
          <motion.div variants={fadeUp} className="mt-8 flex flex-wrap gap-3">
            <Button to="/student/register" variant="gold" size="lg" iconRight={ArrowRight}>Apply Now</Button>
            <Button to="/student/login" variant="outline-light" size="lg" icon={LogIn}>Student Login</Button>
            <Button to="/admin/login" variant="outline-light" size="lg" icon={ShieldCheck} className="border-transparent text-ink-200 hover:text-white">Admin Portal</Button>
          </motion.div>
          <motion.div variants={fadeUp} className="mt-10"><Countdown target={u.admissionCloses} opens={u.admissionOpens} state={state} /></motion.div>
          <motion.a variants={fadeUp} href="#programs" className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-ink-200 hover:text-white">
            <GraduationCap className="h-4 w-4 text-gold-300" />Explore programmes
          </motion.a>
        </motion.div>
        <HeroVisual university={u} />
      </div>
    </section>
  )
}
