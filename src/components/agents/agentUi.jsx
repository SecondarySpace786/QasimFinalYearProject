import { useMemo } from 'react'
import { Bot, GitCompareArrows, Scale, ScanText, ShieldCheck } from 'lucide-react'
import { AGENTS } from '../../config/agents'
import { useDb } from '../../store/db'
import { Badge } from '../ui/Display'

const ICONS = { ShieldCheck, ScanText, GitCompareArrows, Scale }

export function AgentIcon({ agent, className = 'h-5 w-5' }) {
  const Icon = ICONS[agent?.icon] || Bot
  return <Icon className={className} aria-hidden />
}

export const RESULT_STATUS = {
  passed: { label: 'Passed', tone: 'emerald' },
  warning: { label: 'Warning', tone: 'gold' },
  failed: { label: 'Failed', tone: 'red' },
  flagged: { label: 'High risk', tone: 'orange' },
  skipped: { label: 'Skipped', tone: 'neutral' },
  running: { label: 'Running', tone: 'violet' },
  idle: { label: 'Waiting', tone: 'neutral' },
}

export const AgentStatusBadge = ({ status }) => {
  const s = RESULT_STATUS[status] || { label: status, tone: 'neutral' }
  return <Badge tone={s.tone} dot pulse={status === 'running'}>{s.label}</Badge>
}

export const pct = (v) => (v == null ? '—' : `${Math.round(v * 100)}%`)
export const ms = (v) => (v == null ? '—' : v < 1000 ? `${v} ms` : `${(v / 1000).toFixed(1)} s`)

/**
 * All agent executions: recorded runs plus results of seeded pipelines that predate run logging.
 * Newest first.
 */
export function useAgentRuns() {
  const agentRuns = useDb((db) => db.agentRuns)
  const applications = useDb((db) => db.applications)
  return useMemo(() => {
    const seen = new Set(agentRuns.map((r) => `${r.appId}|${r.agentId}`))
    const derived = applications.flatMap((app) => {
      const results = app.pipeline?.results
      if (!results) return []
      return AGENTS.filter((a) => results[a.id] && !seen.has(`${app.id}|${a.id}`)).map((a) => {
        const r = results[a.id]
        return { id: `pl_${app.id}_${a.id}`, appId: app.id, agentId: a.id, at: r.startedAt || app.pipeline.completedAt || app.updatedAt, status: r.status, durationMs: r.durationMs ?? null, confidence: r.confidence ?? null, summary: r.summary, actor: 'Agent Pipeline', simulated: true }
      })
    })
    return [...agentRuns, ...derived].sort((x, y) => new Date(y.at) - new Date(x.at))
  }, [agentRuns, applications])
}

export function agentStats(runs, agentId) {
  const mine = runs.filter((r) => r.agentId === agentId)
  const executed = mine.filter((r) => r.status !== 'skipped')
  const ok = executed.filter((r) => ['passed', 'warning'].includes(r.status)).length
  const timed = executed.filter((r) => r.durationMs)
  const conf = executed.filter((r) => r.confidence != null)
  const avg = (list, k) => (list.length ? list.reduce((s, r) => s + r[k], 0) / list.length : null)
  return {
    total: mine.length,
    executed: executed.length,
    successRate: executed.length ? ok / executed.length : null,
    avgMs: timed.length ? Math.round(avg(timed, 'durationMs')) : null,
    avgConfidence: avg(conf, 'confidence'),
    last: mine[0] || null,
  }
}
