import { useEffect, useRef, useState } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'
import { Inbox, Loader2 } from 'lucide-react'
import { RECOMMENDATION, STATUS } from '../../config/constants'
import { cn, initials } from '../../lib/utils'

const TONES = {
  neutral: 'bg-ink-50 text-ink-600 ring-ink-200',
  royal: 'bg-royal-50 text-royal-700 ring-royal-100',
  violet: 'bg-violet-50 text-violet-700 ring-violet-100',
  gold: 'bg-gold-50 text-gold-700 ring-gold-100',
  orange: 'bg-orange-50 text-orange-700 ring-orange-100',
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
  red: 'bg-red-50 text-red-700 ring-red-100',
  navy: 'bg-ink-900 text-white ring-ink-900',
}
const DOTS = { neutral: 'bg-ink-400', royal: 'bg-royal-500', violet: 'bg-violet-500', gold: 'bg-gold-500', orange: 'bg-orange-500', emerald: 'bg-emerald-500', red: 'bg-red-500', navy: 'bg-gold-400' }

export function Badge({ tone = 'neutral', dot = false, pulse = false, className, children }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset', TONES[tone], className)}>
      {dot && (
        <span className="relative flex h-1.5 w-1.5">
          {pulse && <span className={cn('absolute inline-flex h-full w-full animate-ping rounded-full opacity-60', DOTS[tone])} />}
          <span className={cn('relative inline-flex h-1.5 w-1.5 rounded-full', DOTS[tone])} />
        </span>
      )}
      {children}
    </span>
  )
}

export const StatusBadge = ({ status, className }) => {
  const s = STATUS[status] || { label: status, tone: 'neutral' }
  return <Badge tone={s.tone} dot pulse={status === 'processing'} className={className}>{s.label}</Badge>
}

export const RecommendationBadge = ({ value }) => {
  const r = RECOMMENDATION[value]
  return r ? <Badge tone={r.tone} dot>{r.label}</Badge> : <Badge>Not evaluated</Badge>
}

export const SimulatedTag = ({ className }) => (
  <Badge tone="violet" className={className}>Simulated</Badge>
)

export function Card({ className, children, as: Tag = 'div', ...props }) {
  return <Tag className={cn('card', className)} {...props}>{children}</Tag>
}

export function CardHeader({ title, subtitle, action, icon: Icon, className }) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-3 border-b border-ink-100 px-5 py-4 sm:px-6', className)}>
      <div className="flex items-start gap-3">
        {Icon && <span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-ivory-200 text-brand"><Icon className="h-[18px] w-[18px]" /></span>}
        <div>
          <h3 className="font-semibold text-ink-900">{title}</h3>
          {subtitle && <p className="mt-0.5 text-sm text-ink-500">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  )
}

export function PageHeader({ title, subtitle, eyebrow, actions, className }) {
  return (
    <div className={cn('mb-6 flex flex-wrap items-end justify-between gap-4', className)}>
      <div>
        {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
        <h1 className="font-display text-2xl font-semibold text-ink-900 sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-sm text-ink-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function Skeleton({ className }) {
  return <div className={cn('skeleton', className)} aria-hidden />
}

export function SkeletonRows({ rows = 5 }) {
  return (
    <div className="space-y-3 p-5" aria-label="Loading" role="status">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4">
          <Skeleton className="h-9 w-9 rounded-full" />
          <div className="flex-1 space-y-2"><Skeleton className="h-3 w-1/3" /><Skeleton className="h-3 w-2/3" /></div>
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
      ))}
    </div>
  )
}

export function Spinner({ className, label = 'Loading' }) {
  return <Loader2 className={cn('h-5 w-5 animate-spin text-brand-2', className)} aria-label={label} role="status" />
}

export function EmptyState({ icon: Icon = Inbox, title, description, action, className }) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-14 text-center', className)}>
      <div className="relative mb-4">
        <div className="absolute inset-0 rounded-full bg-gold-200/40 blur-xl" />
        <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-ink-100 bg-white text-ink-400 shadow-card"><Icon className="h-6 w-6" /></div>
      </div>
      <h3 className="font-semibold text-ink-800">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-ink-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Avatar({ name, src, size = 'md', className }) {
  const s = { sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-14 w-14 text-lg', xl: 'h-20 w-20 text-2xl' }[size]
  if (src) return <img src={src} alt={name} className={cn('shrink-0 rounded-full object-cover ring-2 ring-white', s, className)} />
  return (
    <span className={cn('inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-2 font-semibold text-white ring-2 ring-white', s, className)} aria-hidden>
      {initials(name)}
    </span>
  )
}

/** Animated number that counts up once scrolled into view. */
export function CountUp({ value, decimals = 0, duration = 1.2, suffix = '', prefix = '' }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true })
  const reduce = useReducedMotion()
  const [display, setDisplay] = useState(reduce ? value : 0)
  useEffect(() => {
    if (!inView || reduce) { setDisplay(value); return }
    let raf
    const start = performance.now()
    const tick = (t) => {
      const p = Math.min(1, (t - start) / (duration * 1000))
      setDisplay(value * (1 - Math.pow(1 - p, 3)))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [inView, value, duration, reduce])
  return <span ref={ref}>{prefix}{Number(display).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}{suffix}</span>
}

export function ProgressBar({ value, className, tone = 'bg-brand-2', label }) {
  return (
    <div className={cn('h-2 w-full overflow-hidden rounded-full bg-ink-100', className)} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <motion.div className={cn('h-full rounded-full', tone)} initial={{ width: 0 }} animate={{ width: `${Math.max(0, Math.min(100, value))}%` }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} />
    </div>
  )
}

export function ProgressRing({ value, size = 72, stroke = 7, color = '#0E7C66', label, children }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }} role="img" aria-label={label || `${Math.round(value)}%`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#E4E8F0" strokeWidth={stroke} fill="none" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c - (c * Math.min(100, value)) / 100 }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }} />
      </svg>
      <span className="absolute text-sm font-bold text-ink-900">{children ?? `${Math.round(value)}%`}</span>
    </div>
  )
}

/** Fades + lifts children into view on scroll. */
export function Reveal({ children, delay = 0, y = 24, className, as = 'div' }) {
  const Comp = motion[as]
  return (
    <Comp className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </Comp>
  )
}

export function StatCard({ label, value, icon: Icon, tone = 'brand', trend, sub, decimals = 0, suffix = '', onClick }) {
  const tones = {
    brand: 'from-brand/10 to-brand/5 text-brand', emerald: 'from-emerald-100 to-emerald-50 text-emerald-700', gold: 'from-gold-100 to-gold-50 text-gold-700',
    royal: 'from-royal-100 to-royal-50 text-royal-700', red: 'from-red-100 to-red-50 text-red-700', orange: 'from-orange-100 to-orange-50 text-orange-700', violet: 'from-violet-100 to-violet-50 text-violet-700',
  }
  const Comp = onClick ? 'button' : 'div'
  return (
    <Comp onClick={onClick} className={cn('card group relative overflow-hidden p-5 text-left transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift', onClick && 'cursor-pointer')}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">{label}</p>
          <p className="mt-2 font-display text-3xl font-semibold text-ink-900"><CountUp value={value} decimals={decimals} suffix={suffix} /></p>
        </div>
        {Icon && <span className={cn('flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br transition-transform duration-300 group-hover:scale-110', tones[tone])}><Icon className="h-5 w-5" /></span>}
      </div>
      {(trend !== undefined || sub) && (
        <p className="mt-3 text-xs text-ink-500">
          {trend !== undefined && <span className={cn('mr-1 font-semibold', trend >= 0 ? 'text-emerald-600' : 'text-red-600')}>{trend >= 0 ? '▲' : '▼'} {Math.abs(trend)}%</span>}
          {sub}
        </p>
      )}
    </Comp>
  )
}

export function Tabs({ tabs, value, onChange, className }) {
  return (
    <div role="tablist" className={cn('flex gap-1 overflow-x-auto rounded-xl bg-ink-50 p-1 scrollbar-thin', className)}>
      {tabs.map((t) => {
        const active = value === t.value
        return (
          <button key={t.value} role="tab" aria-selected={active} onClick={() => onChange(t.value)}
            className={cn('relative whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors', active ? 'text-ink-900' : 'text-ink-500 hover:text-ink-800')}>
            {active && <motion.span layoutId={`tab-${tabs.map((x) => x.value).join('')}`} className="absolute inset-0 rounded-lg bg-white shadow-sm" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
            <span className="relative flex items-center gap-1.5">{t.label}{t.count !== undefined && <span className="rounded-full bg-ink-100 px-1.5 text-[11px] text-ink-600">{t.count}</span>}</span>
          </button>
        )
      })}
    </div>
  )
}

export function KeyValue({ label, value, className }) {
  return (
    <div className={className}>
      <dt className="text-xs font-medium uppercase tracking-wide text-ink-400">{label}</dt>
      <dd className="mt-0.5 break-words text-sm font-medium text-ink-800">{value || <span className="text-ink-300">—</span>}</dd>
    </div>
  )
}
