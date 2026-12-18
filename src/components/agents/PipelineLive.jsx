import { Fragment } from 'react'
import { motion } from 'framer-motion'
import { Check, ClipboardCheck, FileInput, Loader2, Minus, X } from 'lucide-react'
import { AGENTS, agentById } from '../../config/agents'
import { cn } from '../../lib/utils'
import { ProgressBar, RecommendationBadge, SimulatedTag } from '../ui/Display'
import { AgentIcon, AgentStatusBadge, ms } from './agentUi'
import { LogConsole } from './LogConsole'

const NODE_TONE = {
  idle: 'border-ink-200 bg-white text-ink-400',
  running: 'border-violet-400 bg-violet-50 text-violet-700',
  passed: 'border-emerald-400 bg-emerald-50 text-emerald-700',
  warning: 'border-gold-400 bg-gold-50 text-gold-700',
  failed: 'border-red-300 bg-red-50 text-red-700',
  flagged: 'border-orange-300 bg-orange-50 text-orange-700',
  skipped: 'border-dashed border-ink-200 bg-ink-50 text-ink-400',
}

function Node({ status, label, sub, children }) {
  return (
    <div className="flex w-20 shrink-0 flex-col items-center text-center sm:w-24">
      <div className="relative">
        {status === 'running' && <span className="absolute inset-0 animate-pulse-ring rounded-2xl bg-violet-300" aria-hidden />}
        <motion.div layout className={cn('relative flex h-12 w-12 items-center justify-center rounded-2xl border-2 transition-colors duration-500', NODE_TONE[status] || NODE_TONE.idle)}
          animate={status === 'running' ? { scale: [1, 1.06, 1] } : { scale: 1 }} transition={status === 'running' ? { repeat: Infinity, duration: 1.4 } : { duration: 0.3 }}>
          {children}
        </motion.div>
      </div>
      <p className="mt-2 text-[11px] font-semibold leading-tight text-ink-800">{label}</p>
      {sub && <p className="text-[10px] leading-tight text-ink-400">{sub}</p>}
    </div>
  )
}

function Connector({ active, done }) {
  return (
    <div className="relative mt-6 h-0.5 min-w-[1rem] flex-1 overflow-hidden rounded bg-ink-100" aria-hidden>
      <motion.div className={cn('absolute inset-y-0 left-0', done ? 'bg-emerald-400' : 'bg-violet-400')} initial={{ width: 0 }} animate={{ width: done || active ? '100%' : 0 }} transition={{ duration: 0.6 }} />
      {active && <motion.div className="absolute inset-y-0 w-6 bg-white/80" animate={{ x: ['-24px', '120px'] }} transition={{ repeat: Infinity, duration: 1 }} />}
    </div>
  )
}

const statusIcon = (status) => {
  if (status === 'running') return <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
  if (status === 'skipped') return <Minus className="h-5 w-5" aria-hidden />
  if (status === 'failed') return <X className="h-5 w-5" aria-hidden />
  return null
}

/** Animated stage nodes for one pipeline run, driven by `usePipelineLive` state. */
export function PipelineStages({ live, agentIds = AGENTS.map((a) => a.id) }) {
  const agents = agentIds.map(agentById)
  const started = Boolean(live)
  const done = live?.status === 'done'
  return (
    <div className="overflow-x-auto pb-1 scrollbar-thin">
      <div className="flex min-w-[520px] items-start gap-1">
        <Node status={started ? 'passed' : 'idle'} label="Form Intake"><FileInput className="h-5 w-5" aria-hidden /></Node>
        {agents.map((a) => {
          const st = live?.agents[a.id]?.status || 'idle'
          return (
            <Fragment key={a.id}>
              <Connector active={st === 'running'} done={!['idle', 'running'].includes(st)} />
              <Node status={st} label={a.code} sub={a.name.split(' (')[0]}>{statusIcon(st) || <AgentIcon agent={a} />}</Node>
            </Fragment>
          )
        })}
        <Connector active={false} done={done} />
        <Node status={done ? 'passed' : 'idle'} label="Scorecard"><ClipboardCheck className="h-5 w-5" aria-hidden /></Node>
      </div>
    </div>
  )
}

/** Full live processing panel: stage nodes, current step, per-agent progress and streaming log. */
export function PipelineLivePanel({ live, agentIds, title = 'Live processing', className }) {
  if (!live) return null
  const ids = agentIds || AGENTS.map((a) => a.id)
  const current = live.current && agentById(live.current.agentId)
  return (
    <div className={cn('space-y-4', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-semibold text-ink-900">{title}</p>
          <p className="text-xs text-ink-500">{live.appId ? `Application ${live.appId}` : ''}{live.completed.length > 1 ? ` · ${live.completed.length} completed` : ''}</p>
        </div>
        <div className="flex items-center gap-2"><SimulatedTag />{live.status === 'running' ? <AgentStatusBadge status="running" /> : live.status === 'error' ? <AgentStatusBadge status="failed" /> : <AgentStatusBadge status="passed" />}</div>
      </div>
      <PipelineStages live={live} agentIds={ids} />
      <div className="rounded-xl border border-ink-100 bg-ivory-50 px-4 py-3 text-sm" aria-live="polite">
        {live.status === 'running' && current ? (
          <p className="flex items-center gap-2 text-ink-700"><Loader2 className="h-4 w-4 animate-spin text-violet-600" aria-hidden /><span className="font-semibold">{current.code}</span> {live.current.label}…</p>
        ) : live.status === 'done' && live.scorecard ? (
          <p className="flex flex-wrap items-center gap-2 text-ink-700"><Check className="h-4 w-4 text-emerald-600" aria-hidden />Pipeline complete — recommendation <RecommendationBadge value={live.scorecard.recommendation} /></p>
        ) : live.status === 'done' ? (
          <p className="flex items-center gap-2 text-ink-700"><Check className="h-4 w-4 text-emerald-600" aria-hidden />Run complete.</p>
        ) : live.status === 'error' ? (
          <p className="text-red-700">Run failed: {live.error}</p>
        ) : <p className="text-ink-500">Preparing…</p>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {ids.map((id) => {
          const a = agentById(id)
          const st = live.agents[id]
          return (
            <div key={id} className="rounded-xl border border-ink-100 p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="truncate text-xs font-semibold text-ink-700">{a.code}: {a.name}</p>
                <AgentStatusBadge status={st?.status || 'idle'} />
              </div>
              <ProgressBar value={(st?.progress || 0) * 100} label={`${a.code} progress`} tone={st?.status === 'skipped' ? 'bg-ink-300' : st?.status === 'running' ? 'bg-violet-500' : 'bg-brand-2'} />
              <p className="mt-1.5 truncate text-[11px] text-ink-400">{st?.status === 'running' ? st.label : st?.result ? `${ms(st.result.durationMs)} · ${st.result.summary}` : 'Waiting'}</p>
            </div>
          )
        })}
      </div>
      <LogConsole logs={live.logs} live={live.status === 'running'} />
    </div>
  )
}
