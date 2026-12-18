import { CheckCircle2, CircleDashed, XCircle } from 'lucide-react'
import { Badge, SimulatedTag } from '../ui/Display'
import { cn } from '../../lib/utils'
import { eligibilityPreview } from './applyModel'

const STATUS_ICON = {
  pass: <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-label="Met" />,
  fail: <XCircle className="h-4 w-4 text-red-600" aria-label="Not met" />,
  missing: <CircleDashed className="h-4 w-4 text-ink-300" aria-label="Awaiting data" />,
}
const OVERALL = {
  pass: { tone: 'emerald', label: 'Likely eligible' },
  fail: { tone: 'red', label: 'Criteria not met' },
  missing: { tone: 'gold', label: 'Incomplete data' },
}

/** Live, non-binding eligibility estimate based on the academic record and programme rules. */
export function EligibilityPreview({ program, academic, db }) {
  const result = eligibilityPreview(program, academic, db)
  return (
    <aside className="card overflow-hidden" aria-label="Eligibility preview">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-100 bg-ivory-50 px-5 py-3.5">
        <h3 className="font-semibold text-ink-900">Eligibility preview</h3>
        <SimulatedTag />
      </div>
      {!result ? (
        <p className="px-5 py-8 text-center text-sm text-ink-400">Select a programme to preview eligibility.</p>
      ) : (
        <div className="space-y-4 px-5 py-4">
          <div className="flex items-center justify-between gap-3">
            <Badge tone={OVERALL[result.overall].tone} dot>{OVERALL[result.overall].label}</Badge>
            <span className="text-xs text-ink-400">{program.name}</span>
          </div>
          <ul className="space-y-2">
            {result.criteria.map((c) => (
              <li key={c.label} className="flex items-start gap-2.5 text-sm">
                <span className="mt-0.5">{STATUS_ICON[c.status]}</span>
                <span className="min-w-0 flex-1">
                  <span className="font-medium text-ink-800">{c.label}</span>
                  <span className={cn('block text-xs', c.status === 'fail' ? 'text-red-600' : 'text-ink-500')}>{c.detail}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className="rounded-xl bg-ink-900 p-4 text-white">
            <p className="text-xs uppercase tracking-wide text-gold-300">Provisional merit aggregate</p>
            <p className="mt-1 font-display text-3xl font-semibold tabular-nums">{result.aggregate}</p>
            <p className="mt-2 text-xs leading-relaxed text-ink-200">
              Matric {result.weights.matric}% × {result.matricPct || 0} + Inter {result.weights.inter}% × {result.interPct || 0}
              {result.weights.test > 0 && ` + Test ${result.weights.test}% × ${result.testPct || 0}`}
            </p>
          </div>
        </div>
      )}
      <p className="border-t border-ink-100 px-5 py-3 text-xs leading-relaxed text-ink-500">
        Preview only — final eligibility is verified by the Policy &amp; Eligibility agent and the Admissions Committee.
      </p>
    </aside>
  )
}
