import { motion } from 'framer-motion'
import { CheckCircle2, ClipboardCheck, Info, UserCog, XCircle } from 'lucide-react'
import { RECOMMENDATION } from '../../config/constants'
import { formatDateTime } from '../../lib/utils'
import { Badge, ProgressRing, RecommendationBadge, SimulatedTag } from '../ui/Display'

/** Semi-circular gauge for the 0–100 tamper-risk score, with the configured threshold marked. */
export function TamperGauge({ value, threshold = 60, size = 150 }) {
  const r = size / 2 - 12
  const cx = size / 2
  const cy = size / 2 + 4
  const len = Math.PI * r
  const v = Math.max(0, Math.min(100, value ?? 0))
  const color = v >= threshold ? '#C93C3C' : v >= threshold * 0.6 ? '#C9A24B' : '#16896A'
  const angle = Math.PI * (1 - threshold / 100)
  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size / 2 + 18} viewBox={`0 0 ${size} ${size / 2 + 18}`} role="img" aria-label={`Tamper risk ${v} out of 100, threshold ${threshold}`}>
        <path d={`M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r} ${cy}`} fill="none" stroke="#E4E8F0" strokeWidth="12" strokeLinecap="round" />
        <motion.path d={`M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r} ${cy}`} fill="none" stroke={color} strokeWidth="12" strokeLinecap="round"
          strokeDasharray={len} initial={{ strokeDashoffset: len }} animate={{ strokeDashoffset: len - (len * v) / 100 }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }} />
        <line x1={cx + (r - 10) * Math.cos(angle)} y1={cy - (r - 10) * Math.sin(angle)} x2={cx + (r + 10) * Math.cos(angle)} y2={cy - (r + 10) * Math.sin(angle)} stroke="#0B1F3A" strokeWidth="2" />
        <text x={cx} y={cy - 8} textAnchor="middle" fontSize="24" fontWeight="700" fill="#0B1F3A">{value ?? '—'}</text>
      </svg>
      <p className="-mt-1 text-xs text-ink-500">Tamper risk / 100 · threshold {threshold}</p>
    </div>
  )
}

function Metric({ label, children }) {
  return (
    <div className="rounded-xl border border-ink-100 bg-white p-3.5">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">{label}</p>
      <div className="mt-1.5">{children}</div>
    </div>
  )
}

/** Verification Scorecard summary (proposal §6) with any manual override shown on top. */
export function VerificationScorecard({ scorecard, threshold, action }) {
  const override = scorecard.override
  const rec = override?.recommendation || scorecard.recommendation
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ivory-200 text-brand"><ClipboardCheck className="h-5 w-5" aria-hidden /></span>
          <div>
            <p className="font-display text-lg font-semibold text-ink-900">Verification Scorecard</p>
            <p className="text-xs text-ink-500">Generated {formatDateTime(scorecard.generatedAt)}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2"><SimulatedTag />{action}</div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Recommendation">
          <RecommendationBadge value={rec} />
          {override && <p className="mt-1.5 text-[11px] text-ink-500">AI said {RECOMMENDATION[override.original]?.label}; overridden</p>}
        </Metric>
        <Metric label="Overall confidence">
          <div className="flex items-center gap-3"><ProgressRing value={(scorecard.confidence || 0) * 100} size={52} stroke={6} label="Overall confidence" /><span className="text-xs text-ink-500">mean of executed agents</span></div>
        </Metric>
        <Metric label="Merit aggregate">
          <p className="font-display text-2xl font-semibold text-ink-900">{scorecard.aggregate ?? '—'}</p>
          <p className="text-[11px] text-ink-500">{scorecard.aggregate == null ? 'Not computed (Agent 4 did not run)' : 'Programme merit formula'}</p>
        </Metric>
        <Metric label="Eligibility">
          {scorecard.eligible == null ? <Badge>Not evaluated</Badge> : scorecard.eligible
            ? <Badge tone="emerald"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden />Eligible</Badge>
            : <Badge tone="red"><XCircle className="h-3.5 w-3.5" aria-hidden />Ineligible</Badge>}
        </Metric>
      </div>
      <div className="grid gap-4 md:grid-cols-[180px_1fr]">
        <div className="flex items-center justify-center rounded-xl border border-ink-100 bg-white p-3"><TamperGauge value={scorecard.tamperRisk} threshold={threshold} /></div>
        <div className="rounded-xl border border-ink-100 bg-white p-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-400">Reasons</p>
          <ul className="space-y-1.5">
            {scorecard.reasons.map((r) => <li key={r} className="flex gap-2 text-sm text-ink-700"><Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" aria-hidden />{r}</li>)}
          </ul>
          {override && (
            <div className="mt-3 rounded-lg border border-gold-300 bg-gold-50 p-3 text-sm text-gold-700">
              <p className="flex items-center gap-1.5 font-semibold"><UserCog className="h-4 w-4" aria-hidden />Manual override by {override.by}</p>
              <p className="mt-0.5 text-xs">{formatDateTime(override.at)} — {override.reason}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
