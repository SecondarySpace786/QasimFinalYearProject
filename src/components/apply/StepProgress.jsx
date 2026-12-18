import { motion } from 'framer-motion'
import { BookOpen, Check, ClipboardCheck, FileUp, GraduationCap, Phone, UserRound, Users } from 'lucide-react'
import { cn } from '../../lib/utils'

const ICONS = { personal: UserRound, contact: Phone, guardian: Users, academic: BookOpen, program: GraduationCap, documents: FileUp, review: ClipboardCheck }

/** Wizard header: animated progress bar plus a step list; visited steps are clickable. */
export function StepProgress({ steps, current, maxReached, isComplete, onJump }) {
  const progress = (current / (steps.length - 1)) * 100
  return (
    <nav aria-label="Application steps" className="card overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-6 md:hidden">
        <p className="text-sm font-semibold text-ink-900">Step {current + 1} of {steps.length} · <span className="text-brand-2">{steps[current].short}</span></p>
        <p className="text-xs font-medium text-ink-400">{Math.round(progress)}%</p>
      </div>
      <div className="px-4 pb-1 pt-3 sm:px-6 md:hidden">
        <div className="h-1.5 overflow-hidden rounded-full bg-ink-100">
          <motion.div className="h-full rounded-full bg-brand-2" animate={{ width: `${Math.max(4, progress)}%` }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} />
        </div>
      </div>

      <div className="relative">
        <div className="absolute left-[calc(1.5rem_+_(100%_-_3rem)/14)] right-[calc(1.5rem_+_(100%_-_3rem)/14)] top-[2.875rem] hidden h-0.5 bg-ink-100 md:block" aria-hidden>
          <motion.div className="h-full bg-brand-2" animate={{ width: `${progress}%` }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} />
        </div>
        <ol className="flex gap-1 overflow-x-auto px-3 py-3 scrollbar-thin md:grid md:grid-cols-7 md:gap-0 md:overflow-visible md:px-6 md:py-5">
        {steps.map((s, i) => {
          const Icon = ICONS[s.id]
          const done = i !== current && i <= maxReached && isComplete(i)
          const active = i === current
          const reachable = i <= maxReached && !active
          return (
            <li key={s.id} className="relative shrink-0 md:flex md:justify-center">
              <button type="button" disabled={!reachable} onClick={() => onJump(i)} aria-current={active ? 'step' : undefined}
                aria-label={`Step ${i + 1}: ${s.title}${done ? ' (completed)' : ''}`}
                className={cn('group flex items-center gap-2 rounded-xl px-2 py-1.5 text-left transition md:flex-col md:gap-2 md:px-1 md:text-center',
                  reachable && 'hover:bg-ink-50', !reachable && !active && 'cursor-default')}>
                <span className={cn('relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors duration-300 md:h-10 md:w-10',
                  active ? 'border-brand bg-brand text-white shadow-lift' : done ? 'border-brand-2 bg-brand-2 text-white' : i <= maxReached ? 'border-gold-400 bg-white text-gold-700' : 'border-ink-200 bg-white text-ink-400')}>
                  {done ? <Check className="h-4 w-4" strokeWidth={3} /> : <Icon className="h-4 w-4" />}
                  {active && <motion.span layoutId="step-ring" className="absolute -inset-1 rounded-full ring-2 ring-gold-400/60" />}
                </span>
                <span className={cn('hidden whitespace-nowrap text-xs font-semibold sm:block md:whitespace-normal', active ? 'text-ink-900' : done ? 'text-ink-700' : 'text-ink-400')}>{s.short}</span>
              </button>
            </li>
          )
        })}
        </ol>
      </div>
    </nav>
  )
}
