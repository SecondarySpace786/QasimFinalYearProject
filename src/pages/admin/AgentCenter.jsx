import { Fragment, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Cpu, ExternalLink, Lock, Play, PlayCircle, Server, Settings2, Workflow } from 'lucide-react'
import { AppSelect } from '../../components/agents/AppSelect'
import { AgentIcon, AgentStatusBadge, agentStats, ms, pct, useAgentRuns } from '../../components/agents/agentUi'
import { PipelineLivePanel } from '../../components/agents/PipelineLive'
import { RunHistoryTable } from '../../components/agents/RunHistoryTable'
import { VerificationScorecard } from '../../components/agents/Scorecard'
import { usePipelineLive } from '../../components/agents/usePipelineLive'
import { WorkflowDiagram } from '../../components/agents/WorkflowDiagram'
import { Button } from '../../components/ui/Button'
import { Badge, Card, CardHeader, PageHeader, RecommendationBadge, SimulatedTag } from '../../components/ui/Display'
import { Toggle } from '../../components/ui/Field'
import { Modal, useToast } from '../../components/ui/Overlay'
import { AGENTS, agentById } from '../../config/agents'
import { timeAgo } from '../../lib/utils'
import { runPipeline, runQueue, runSingleAgent, updateAgentConfig } from '../../services/pipelineService'
import { getDb, useDb } from '../../store/db'

const queuedIds = () => getDb().applications.filter((a) => ['queued', 'submitted'].includes(a.status)).map((a) => a.id)

export default function AgentCenter() {
  const navigate = useNavigate()
  const toast = useToast()
  const config = useDb((db) => db.agentConfig)
  const applications = useDb((db) => db.applications)
  const threshold = config.integrity.riskThreshold
  const queue = applications.filter((a) => ['queued', 'submitted'].includes(a.status)).length
  const runs = useAgentRuns()
  const { live, track, finish, clear } = usePipelineLive()
  const [appId, setAppId] = useState('')
  const [mode, setMode] = useState(null) // 'single' | 'queue' | 'agent'
  const [agentRun, setAgentRun] = useState(null)
  const panel = useRef(null)
  const busy = live?.status === 'running'

  const reveal = () => setTimeout(() => panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)

  const runAll = async () => {
    const ids = queuedIds()
    if (!ids.length) { toast.info('Queue is empty', 'There are no queued or submitted applications.'); return }
    setMode('queue'); track(ids); reveal()
    try {
      const n = await runQueue()
      finish()
      toast.success('All agents finished', `${n} application(s) processed (simulated)`)
    } catch (err) {
      toast.error('Queue run stopped', err.message)
    }
  }

  const runOne = async () => {
    setMode('single'); track(appId); reveal()
    try {
      await runPipeline(appId)
      toast.success('Pipeline complete', `Scorecard generated for ${appId}`)
    } catch (err) {
      toast.error('Pipeline failed', err.message)
    }
  }

  const runAgentOn = async (agentId, id) => {
    setAgentRun(null)
    setMode('agent'); setAppId(id); track(id); reveal()
    try {
      const res = await runSingleAgent(id, agentId)
      finish()
      toast.success(`${agentById(agentId).code} finished`, res.summary)
    } catch (err) {
      clear()
      setMode(null)
      toast.error('Cannot run agent', err.message)
    }
  }

  const toggleAgent = (a, enabled) => {
    updateAgentConfig(a.id, { enabled })
    toast.success(`${a.code} ${enabled ? 'enabled' : 'disabled'}`, enabled ? 'It will run in the next pipeline.' : 'It will be skipped in future runs.')
  }

  const doneIds = live ? ['intake', ...Object.entries(live.agents).filter(([, s]) => s.status !== 'running').map(([id]) => id), ...(live.status === 'done' && mode !== 'agent' ? ['scorecard'] : [])] : []
  const resultApp = live?.status === 'done' && mode === 'single' ? applications.find((a) => a.id === live.appId) : null

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="AI & Policy" title="AI Agent Control Center" subtitle="Configure, run and audit the four verification agents defined in the AgentAdmit proposal."
        actions={<><Button icon={PlayCircle} loading={busy && mode === 'queue'} disabled={busy} onClick={runAll}>Run All Agents ({queue})</Button></>} />

      <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-2xl bg-brand p-6 text-white sm:p-8">
        <div className="bg-grid absolute inset-0 opacity-50" aria-hidden />
        <div className="relative grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <Badge tone="violet">Simulated in this demonstration</Badge>
            <h2 className="mt-3 font-display text-2xl font-semibold sm:text-3xl">A self-hosted, privacy-preserving multi-agent pipeline</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/75">
              Four specialised agents pre-screen every application — integrity and tampering, OCR extraction, cross-verification and policy eligibility — and compile a Verification Scorecard.
              In production every model runs on university hardware, so applicant documents never leave campus. Here the agents are deterministic browser simulations; no real model produces these results.
            </p>
          </div>
          <ul className="grid content-start gap-3 text-sm">
            {[[Lock, 'No third-party AI services', 'Documents stay on university infrastructure'], [Server, 'Local stack', 'FastAPI · SQLite · Ollama (Llama) · EasyOCR · OpenCV'], [Cpu, 'Human-in-the-Loop', 'Agents recommend; the committee decides']].map(([Icon, t, s]) => (
              <li key={t} className="flex gap-3 rounded-xl bg-white/10 p-3"><Icon className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden /><span><span className="block font-semibold">{t}</span><span className="text-xs text-white/70">{s}</span></span></li>
            ))}
          </ul>
        </div>
      </motion.section>

      <Card>
        <CardHeader title="Agent workflow" icon={Workflow} subtitle="Click an agent to open its configuration. Arrows animate while a run is in progress." action={<SimulatedTag />} />
        <div className="p-4 sm:p-5">
          <WorkflowDiagram running={busy} activeId={live?.current?.agentId} doneIds={doneIds} onSelect={(id) => navigate(`/admin/agents/${id}`)} />
        </div>
      </Card>

      <div ref={panel} className="grid scroll-mt-24 gap-5 xl:grid-cols-[360px_minmax(0,1fr)]">
        <Card>
          <CardHeader title="Run the pipeline" icon={Play} />
          <div className="space-y-5 p-5">
            <div className="rounded-xl bg-ivory-50 p-4">
              <p className="text-sm font-semibold text-ink-800">Process the queue</p>
              <p className="mt-0.5 text-xs text-ink-500">{queue} queued or submitted application{queue === 1 ? '' : 's'} run through all four agents in order.</p>
              <Button className="mt-3 w-full" icon={PlayCircle} loading={busy && mode === 'queue'} disabled={busy || !queue} onClick={runAll}>Run All Agents</Button>
            </div>
            <div className="space-y-3">
              <AppSelect label="Run on application…" value={appId} onChange={setAppId} />
              <Button className="w-full" variant="secondary" icon={Play} disabled={!appId || busy} loading={busy && mode === 'single'} onClick={runOne}>Run full pipeline</Button>
              {appId && <Link to={`/admin/applications/${appId}`} className="flex items-center gap-1 text-xs font-semibold text-brand-2 hover:underline">Open application review <ExternalLink className="h-3 w-3" aria-hidden /></Link>}
            </div>
          </div>
        </Card>
        <Card className="card-pad">
          {live ? (
            <div className="space-y-6">
              <PipelineLivePanel live={live} agentIds={mode === 'agent' ? Object.keys(live.agents) : undefined} title={mode === 'queue' ? 'Processing queue' : mode === 'agent' ? 'Single agent run' : 'Pipeline run'} />
              {mode === 'queue' && live.completed.length > 0 && <QueueSummary ids={live.completed} applications={applications} />}
              {resultApp?.pipeline?.scorecard && <VerificationScorecard scorecard={resultApp.pipeline.scorecard} threshold={threshold} action={<Button size="sm" variant="outline" to={`/admin/applications/${resultApp.id}`} iconRight={ArrowRight}>Review</Button>} />}
            </div>
          ) : (
            <div className="flex h-full min-h-[220px] flex-col items-center justify-center text-center">
              <PlayCircle className="h-10 w-10 text-ink-200" aria-hidden />
              <p className="mt-3 font-semibold text-ink-800">Live processing panel</p>
              <p className="mt-1 max-w-sm text-sm text-ink-500">Start a run to watch each agent’s steps, progress and streaming log in real time (simulated).</p>
            </div>
          )}
        </Card>
      </div>

      <section aria-labelledby="agents-heading">
        <h2 id="agents-heading" className="mb-4 font-display text-xl font-semibold text-ink-900">Agents</h2>
        <div className="grid gap-5 md:grid-cols-2">
          {AGENTS.map((a, i) => {
            const s = agentStats(runs, a.id)
            const enabled = config[a.id].enabled
            return (
              <motion.div key={a.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="card flex flex-col p-5">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: a.color }}><AgentIcon agent={a} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">{a.code}</p>
                    <Link to={`/admin/agents/${a.id}`} className="font-semibold text-ink-900 hover:text-brand-2">{a.name}</Link>
                  </div>
                  <Toggle checked={enabled} onChange={(v) => toggleAgent(a, v)} label={`${a.code} active`} />
                </div>
                <p className="mt-3 text-sm text-ink-600">{a.description}</p>
                <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[['Last run', s.last ? timeAgo(s.last.at) : 'Never'], ['Success rate', pct(s.successRate)], ['Avg time', ms(s.avgMs)], ['Avg confidence', pct(s.avgConfidence)]].map(([l, v]) => (
                    <div key={l} className="rounded-lg bg-ivory-50 px-3 py-2"><dt className="text-[11px] uppercase tracking-wide text-ink-400">{l}</dt><dd className="text-sm font-semibold text-ink-900">{v}</dd></div>
                  ))}
                </dl>
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-ink-500">
                  <Badge tone={enabled ? 'emerald' : 'neutral'} dot>{enabled ? 'Enabled' : 'Disabled'}</Badge>
                  {s.last && <AgentStatusBadge status={s.last.status} />}
                  <span>{a.dependsOn.length ? `Depends on ${a.dependsOn.map((d) => agentById(d).code).join(', ')}` : 'Gatekeeper — no dependencies'}</span>
                </div>
                <div className="mt-auto flex flex-wrap gap-2 pt-4">
                  <Button size="sm" icon={Play} disabled={busy || !enabled} onClick={() => setAgentRun(a)}>Run</Button>
                  <Button size="sm" variant="outline" icon={Settings2} to={`/admin/agents/${a.id}`}>Configure & details</Button>
                </div>
              </motion.div>
            )
          })}
        </div>
      </section>

      <Card>
        <CardHeader title="Dependencies" subtitle="Each agent consumes the previous agent’s stored output; running one alone requires its upstream results." />
        <div className="flex flex-wrap items-center gap-2 p-5">
          {AGENTS.map((a, i) => (
            <Fragment key={a.id}>
              {i > 0 && <ArrowRight className="h-4 w-4 text-ink-300" aria-hidden />}
              <span className="inline-flex items-center gap-2 rounded-full border border-ink-100 bg-white px-3 py-1.5 text-sm">
                <span className="h-2 w-2 rounded-full" style={{ background: a.color }} aria-hidden />
                <span className="font-semibold text-ink-800">{a.code}</span><span className="text-ink-500">{a.name}</span>
              </span>
            </Fragment>
          ))}
        </div>
        <p className="px-5 pb-5 text-xs text-ink-500">If Agent 1 reports high tamper risk, Agents 2–4 are skipped and the application goes straight to Flagged for Manual Review.</p>
      </Card>

      <RunHistoryTable runs={runs} />

      <RunAgentModal key={agentRun?.id || 'none'} agent={agentRun} onClose={() => setAgentRun(null)} onRun={runAgentOn} />
    </div>
  )
}

function QueueSummary({ ids, applications }) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-400">Results summary</p>
      <ul className="divide-y divide-ink-50 rounded-xl border border-ink-100">
        {ids.map((id) => {
          const a = applications.find((x) => x.id === id)
          return (
            <li key={id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm">
              <Link to={`/admin/applications/${id}`} className="font-medium text-ink-800 hover:text-brand-2">{a?.form.personal.fullName} <span className="font-mono text-xs text-ink-400">{id}</span></Link>
              <RecommendationBadge value={a?.pipeline?.scorecard?.recommendation} />
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function RunAgentModal({ agent, onClose, onRun }) {
  const [appId, setAppId] = useState('')
  return (
    <Modal open={Boolean(agent)} onClose={onClose} title={agent ? `Run ${agent.code}: ${agent.name}` : ''} description="Uses the application’s stored upstream results." icon={Play}
      footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button icon={Play} disabled={!appId} onClick={() => onRun(agent.id, appId)}>Run agent</Button></>}>
      <AppSelect value={appId} onChange={setAppId} />
      {agent?.dependsOn.length > 0 && <p className="mt-3 text-xs text-ink-500">Requires completed results from {agent.dependsOn.map((d) => agentById(d).code).join(', ')} on the selected application.</p>}
    </Modal>
  )
}
