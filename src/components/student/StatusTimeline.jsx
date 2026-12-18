import { motion } from 'framer-motion'
import { AlertTriangle, Check, X } from 'lucide-react'
import { cn, formatDateTime } from '../../lib/utils'
import { buildTimeline } from './studentData'

const DOT = {
  done: 'bg-emerald-600 text-white ring-emerald-100',
  current: 'bg-white text-brand-2 ring-brand-2/30 border-2 border-brand-2',
  upcoming: 'bg-white text-ink-300 ring-ink-100 border border-ink-200',
  failed: 'bg-red-600 text-white ring-red-100',
  action: 'bg-orange-500 text-white ring-orange-100',
}
const CAPTION = { done: 'Completed', current: 'In progress', upcoming: 'Pending', failed: 'Closed', action: 'Action required' }

function StepIcon({ state, index }) {
  if (state === 'done') return <Check className="h-4 w-4" />
  if (state === 'failed') return <X className="h-4 w-4" />
  if (state === 'action') return <AlertTriangle className="h-3.5 w-3.5" />
  if (state === 'current') return <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-2 opacity-60" /><span className="relative h-2.5 w-2.5 rounded-full bg-brand-2" /></span>
  return <span className="text-xs font-semibold">{index + 1}</span>
}

/** Animated application progress. `orientation` switches between a horizontal strip and a vertical list. */
export function StatusTimeline({ app, orientation = 'vertical' }) {
  const steps = buildTimeline(app)
  const horizontal = orientation === 'horizontal'
  return (
    <ol className={cn(horizontal ? 'grid gap-4 sm:grid-cols-5 sm:gap-2' : 'space-y-0')}>
      {steps.map((s, i) => {
        const last = i === steps.length - 1
        const lineDone = s.state === 'done'
        return (
          <motion.li key={s.key} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08, duration: 0.4 }}
            className={cn('relative flex gap-3', horizontal ? 'sm:flex-col sm:items-center sm:text-center' : 'pb-6 last:pb-0')}>
            {!last && (
              <span aria-hidden className={cn('absolute bg-ink-100', horizontal ? 'left-4 top-9 h-[calc(100%-1rem)] w-0.5 sm:left-[calc(50%+1.25rem)] sm:top-4 sm:h-0.5 sm:w-[calc(100%-2.5rem)]' : 'left-4 top-9 h-[calc(100%-2.25rem)] w-0.5')}>
                <motion.span className={cn('absolute left-0 top-0 bg-emerald-500', horizontal ? 'h-full w-full sm:h-full' : 'w-full')}
                  initial={horizontal ? { scaleX: 0 } : { height: 0 }} animate={horizontal ? { scaleX: lineDone ? 1 : 0 } : { height: lineDone ? '100%' : 0 }}
                  style={{ transformOrigin: 'left' }} transition={{ delay: 0.3 + i * 0.12, duration: 0.5 }} />
              </span>
            )}
            <span className={cn('relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-4', DOT[s.state])}>
              <StepIcon state={s.state} index={i} />
            </span>
            <div className="min-w-0 pt-0.5">
              <p className={cn('text-sm font-semibold', s.state === 'upcoming' ? 'text-ink-400' : 'text-ink-900')}>{s.label}</p>
              <p className="text-xs text-ink-400">{s.at ? formatDateTime(s.at) : CAPTION[s.state]}</p>
            </div>
          </motion.li>
        )
      })}
    </ol>
  )
}
