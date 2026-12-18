import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AlertOctagon, ArrowLeft, ArrowRight, Bot, FileInput, ListChecks, Play, RotateCw, ShieldAlert, Wrench } from 'lucide-react'
import { AgentConfigForm } from '../../components/agents/AgentConfigForm'
import { AgentResultCard } from '../../components/agents/AgentResultCard'
import { AppSelect } from '../../components/agents/AppSelect'
import { AgentIcon, AgentStatusBadge, agentStats, ms, pct, useAgentRuns } from '../../components/agents/agentUi'
import { PipelineLivePanel } from '../../components/agents/PipelineLive'
import { RunHistoryTable } from '../../components/agents/RunHistoryTable'
import { usePipelineLive } from '../../components/agents/usePipelineLive'
import { Button } from '../../components/ui/Button'
import { Badge, Card, CardHeader, EmptyState, SimulatedTag, StatCard } from '../../components/ui/Display'
import { Toggle } from '../../components/ui/Field'
import { useToast } from '../../components/ui/Overlay'
import { AGENTS, agentById } from '../../config/agents'
import { runSingleAgent, updateAgentConfig } from '../../services/pipelineService'
import { useDb } from '../../store/db'

const INPUTS = {
  integrity: 'Every uploaded file of the application (PDF and image), with its file metadata.',
  extraction: 'Documents that passed Agent 1 — result cards, identity card and entry-test result — rendered to page images.',
  crossverify: 'The submitted admission form plus the structured JSON produced by Agent 2.',
  eligibility: 'The applicant’s programme and academic record, verified by Agent 3, plus the department’s policy chunks from the RAG knowledge base.',
}
const REVIEW_STATUS = { integrity: ['flagged'], extraction: ['warning', 'failed'], crossverify: ['failed'], eligibility: ['failed'] }

export default function AgentDetail() {
  const { agentId } = useParams()
  const agent = agentById(agentId)
  if (!agent) {
    return (
      <Card>
        <EmptyState icon={Bot} title="Agent not found" description="The pipeline defines four agents. Choose one from the control center."
          action={<Button to="/admin/agents" icon={ArrowLeft} variant="outline">Back to control center</Button>} />
      </Card>
    )
  }
  return <AgentView key={agent.id} agent={agent} />
}

function AgentView({ agent }) {
  const toast = useToast()
  const config = useDb((db) => db.agentConfig[agent.id])
  const applications = useDb((db) => db.applications)
  const runs = useAgentRuns()
  const stats = agentStats(runs, agent.id)
  const { live, track, finish, clear } = usePipelineLive()
  const [appId, setAppId] = useState('')
  const [lastApp, setLastApp] = useState('')
  const busy = live?.status === 'running'

  const run = async (id) => {
    setLastApp(id)
    track(id)
    try {
      const res = await runSingleAgent(id, agent.id)
      finish()
      toast.success(`${agent.code} finished`, res.summary)
    } catch (err) {
      clear()
      toast.error('Cannot run this agent', err.message)
    }
  }

  const errors = useMemo(() => applications.flatMap((a) => (a.pipeline?.results?.[agent.id]?.logs || []).filter((l) => l.level === 'error').map((l, i) => ({ ...l, appId: a.id, key: `${a.id}-${i}` }))).slice(0, 12), [applications, agent.id])
  const needsReview = applications.filter((a) => REVIEW_STATUS[agent.id].includes(a.pipeline?.results?.[agent.id]?.status) && !['approved', 'rejected'].includes(a.status))
  const resultApp = lastApp && applications.find((a) => a.id === lastApp)
  const result = resultApp?.pipeline?.results?.[agent.id]

  return (
    <div className="space-y-6">
      <Link to="/admin/agents" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-ink-900"><ArrowLeft className="h-4 w-4" aria-hidden />AI Agent Control Center</Link>

      <Card className="card-pad">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="flex items-start gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-white shadow-card" style={{ background: agent.color }}><AgentIcon agent={agent} className="h-6 w-6" /></span>
            <div>
              <p className="eyebrow">{agent.code} · {agent.module}</p>
              <h1 className="font-display text-2xl font-semibold text-ink-900 sm:text-3xl">{agent.name}</h1>
              <p className="mt-1.5 max-w-2xl text-sm text-ink-600">{agent.description}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge tone={config.enabled ? 'emerald' : 'neutral'} dot>{config.enabled ? 'Enabled' : 'Disabled'}</Badge>
                <SimulatedTag />
                <span className="text-xs text-ink-500">Future stack: <span className="font-medium text-ink-700">{agent.futureStack}</span></span>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-ink-100 px-4 py-3">
            <Toggle checked={config.enabled} label="Agent enabled" description={config.enabled ? 'Runs in every pipeline' : 'Skipped in pipelines'}
              onChange={(v) => { updateAgentConfig(agent.id, { enabled: v }); toast.success(`${agent.code} ${v ? 'enabled' : 'disabled'}`) }} />
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Executions" value={stats.total} icon={Play} />
        <StatCard label="Success rate" value={stats.successRate == null ? 0 : Math.round(stats.successRate * 100)} suffix="%" icon={ListChecks} tone="emerald" sub="passed or warning" />
        <StatCard label="Avg confidence" value={stats.avgConfidence == null ? 0 : Math.round(stats.avgConfidence * 100)} suffix="%" icon={Bot} tone="royal" />
        <StatCard label="Avg execution" value={stats.avgMs == null ? 0 : stats.avgMs / 1000} decimals={1} suffix=" s" icon={RotateCw} tone="gold" sub={stats.avgMs == null ? 'from live runs only' : undefined} />
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-5">
          <Card>
            <CardHeader title="What this agent does" icon={Wrench} />
            <div className="grid gap-6 p-5 md:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-400">Responsibilities</p>
                <ul className="list-disc space-y-1.5 pl-5 text-sm text-ink-700">{agent.responsibilities.map((r) => <li key={r}>{r}</li>)}</ul>
                <p className="mb-2 mt-5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-400"><FileInput className="h-3.5 w-3.5" aria-hidden />Input data</p>
                <p className="text-sm text-ink-700">{INPUTS[agent.id]}</p>
                <p className="mt-3 text-xs text-ink-500">{agent.dependsOn.length ? `Depends on ${agent.dependsOn.map((d) => `${agentById(d).code}: ${agentById(d).name}`).join(', ')}.` : 'Gatekeeper: runs first, with no upstream dependency.'}</p>
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-400">Processing steps</p>
                <ol className="space-y-2">
                  {agent.steps.map((s, i) => {
                    const active = busy && live.agents[agent.id]?.step === i
                    const done = live?.agents[agent.id] && (live.agents[agent.id].status !== 'running' || (live.agents[agent.id].step ?? -1) > i)
                    return (
                      <li key={s} className="flex items-center gap-3 text-sm">
                        <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-colors ${active ? 'animate-pulse bg-violet-600 text-white' : done ? 'bg-emerald-600 text-white' : 'bg-ink-100 text-ink-600'}`}>{i + 1}</span>
                        <span className={active ? 'font-semibold text-violet-700' : 'text-ink-700'}>{s}</span>
                      </li>
                    )
                  })}
                </ol>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Run this agent" icon={Play} subtitle="Uses the application’s stored upstream results" action={<SimulatedTag />} />
            <div className="space-y-4 p-5">
              <div className="flex flex-wrap items-end gap-3">
                <AppSelect value={appId} onChange={setAppId} label="Application" className="min-w-0 flex-1 basis-64" />
                <Button icon={Play} disabled={!appId || busy || !config.enabled} loading={busy && lastApp === appId} onClick={() => run(appId)}>Run on application</Button>
                {lastApp && <Button variant="outline" icon={RotateCw} disabled={busy || !config.enabled} onClick={() => run(lastApp)}>Run again</Button>}
              </div>
              {!config.enabled && <p className="text-xs text-orange-700">Enable the agent to run it.</p>}
              {live && <PipelineLivePanel live={live} agentIds={[agent.id]} title={`${agent.code} processing`} />}
            </div>
          </Card>

          {result && !busy && (
            <div className="space-y-2">
              <h2 className="font-semibold text-ink-900">Latest result · <Link to={`/admin/applications/${lastApp}`} className="font-mono text-sm text-brand-2 hover:underline">{lastApp}</Link></h2>
              <AgentResultCard agent={agent} result={result} config={config} defaultOpen />
            </div>
          )}
        </div>

        <div className="space-y-5">
          <AgentConfigForm key={JSON.stringify(config)} agent={agent} config={config} />

          <Card>
            <CardHeader title="Manual review" icon={ShieldAlert} subtitle={`${needsReview.length} open application(s) this agent could not clear`} />
            <ul className="divide-y divide-ink-50">
              {needsReview.slice(0, 6).map((a) => (
                <li key={a.id}>
                  <Link to={`/admin/applications/${a.id}`} className="flex items-center justify-between gap-2 px-5 py-2.5 text-sm hover:bg-ivory-50">
                    <span className="min-w-0"><span className="block truncate font-medium text-ink-800">{a.form.personal.fullName}</span><span className="font-mono text-[11px] text-ink-400">{a.id}</span></span>
                    <AgentStatusBadge status={a.pipeline.results[agent.id].status} />
                  </Link>
                </li>
              ))}
              {needsReview.length === 0 && <li className="px-5 py-4 text-sm text-ink-500">Nothing waiting for review.</li>}
            </ul>
            <div className="p-4"><Button size="sm" variant="outline" to="/admin/applications?status=flagged" iconRight={ArrowRight}>All flagged applications</Button></div>
          </Card>

          <Card>
            <CardHeader title="Error log" icon={AlertOctagon} subtitle="Error-level entries from recent results" />
            <ul className="max-h-80 divide-y divide-ink-50 overflow-y-auto scrollbar-thin">
              {errors.map((e) => (
                <li key={e.key} className="px-5 py-2.5 text-xs">
                  <Link to={`/admin/applications/${e.appId}`} className="font-mono text-brand-2 hover:underline">{e.appId}</Link>
                  <p className="mt-0.5 text-red-700">{e.msg}</p>
                </li>
              ))}
              {errors.length === 0 && <li className="px-5 py-4 text-sm text-ink-500">No errors recorded.</li>}
            </ul>
          </Card>

          <Card className="card-pad">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">Other agents</p>
            <ul className="mt-2 space-y-1">
              {AGENTS.filter((a) => a.id !== agent.id).map((a) => (
                <li key={a.id}><Link to={`/admin/agents/${a.id}`} className="flex items-center justify-between rounded-lg px-2 py-1.5 text-sm text-ink-700 hover:bg-ivory-50"><span>{a.code}: {a.name}</span><span className="text-xs text-ink-400">{pct(agentStats(runs, a.id).avgConfidence)} · {ms(agentStats(runs, a.id).avgMs)}</span></Link></li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <RunHistoryTable runs={runs} agentId={agent.id} title={`${agent.code} execution history`} />
    </div>
  )
}
