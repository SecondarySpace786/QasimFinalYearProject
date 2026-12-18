import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, ChevronDown, Clock, Gauge } from 'lucide-react'
import { cn, formatDateTime } from '../../lib/utils'
import { AgentOutput } from './AgentOutput'
import { AgentIcon, AgentStatusBadge, ms, pct } from './agentUi'
import { LogConsole } from './LogConsole'

function Section({ title, children }) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-400">{title}</p>
      {children}
    </div>
  )
}

/** Expandable card for one agent's result inside the AI Verification tab. */
export function AgentResultCard({ agent, result, config, defaultOpen = false, action }) {
  const [open, setOpen] = useState(defaultOpen)
  const status = result?.status || 'idle'
  const skipped = status === 'skipped'
  return (
    <div className="card overflow-hidden">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full flex-wrap items-center gap-3 px-5 py-4 text-left hover:bg-ivory-50">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: agent.color }}><AgentIcon agent={agent} /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-semibold uppercase tracking-wide text-ink-400">{agent.code}</span>
          <span className="block font-semibold text-ink-900">{agent.name}</span>
        </span>
        <span className="flex flex-wrap items-center gap-3 text-xs text-ink-500">
          {!skipped && result && <span className="flex items-center gap-1"><Gauge className="h-3.5 w-3.5" aria-hidden />{pct(result.confidence)}</span>}
          {!skipped && result && <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" aria-hidden />{ms(result.durationMs)}</span>}
          <AgentStatusBadge status={status} />
          <ChevronDown className={cn('h-5 w-5 text-ink-400 transition-transform', open && 'rotate-180')} aria-hidden />
        </span>
        {result?.summary && <span className="w-full text-sm text-ink-600 sm:pl-[3.25rem]">{result.summary}</span>}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
            <div className="space-y-5 border-t border-ink-100 px-5 py-5">
              {!result ? (
                <p className="text-sm text-ink-500">This agent has not run for this application yet.</p>
              ) : skipped ? (
                <div className="rounded-xl border border-dashed border-ink-200 bg-ink-50 p-4 text-sm text-ink-600">
                  <p className="font-semibold text-ink-800">Why was this agent skipped?</p>
                  <p className="mt-1">{result.summary} {/Agent 1/.test(result.summary) ? 'Per the proposal’s gatekeeper rule, a high tamper-risk score at Agent 1 routes the application straight to Flagged for Manual Review, so extraction, cross-verification and eligibility are not attempted.' : 'Enable the agent in its configuration and re-run to include it.'}</p>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-500">
                    <span>Started {formatDateTime(result.startedAt)}</span>
                    {action}
                  </div>
                  <Section title="Processing steps">
                    <ol className="grid gap-1.5 sm:grid-cols-2">
                      {agent.steps.map((s, i) => (
                        <li key={s} className="flex items-center gap-2 text-sm text-ink-700">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden />
                          <span className="text-ink-400">{i + 1}.</span>{s}
                        </li>
                      ))}
                    </ol>
                  </Section>
                  <Section title="Output"><AgentOutput agentId={agent.id} result={result} config={config} /></Section>
                  {result.explanation?.length > 0 && (
                    <Section title="How this decision was made">
                      <ul className="list-disc space-y-1 pl-5 text-sm text-ink-600">{result.explanation.map((e) => <li key={e}>{e}</li>)}</ul>
                    </Section>
                  )}
                  <Section title="Logs"><LogConsole logs={result.logs || []} title={`${agent.code} log (simulated)`} /></Section>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
