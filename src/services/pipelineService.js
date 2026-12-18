/**
 * Orchestrates the SIMULATED agent pipeline with realistic timing, step progress and logs.
 * Order and gating follow proposal §7.1: Agent 1 high risk → Flagged for Manual Review, Agents 2–4 skipped.
 * Future: POST /api/applications/{id}/pipeline on FastAPI; stream progress over SSE/WebSocket.
 */
import { AGENTS } from '../config/agents'
import { nowIso, sleep, uid } from '../lib/utils'
import { getDb, update } from '../store/db'
import { AGENT_RUNNERS, buildScorecard } from './agentEngine'
import { currentActorName, logActivity, pushNotification, ServiceError } from './core'

const listeners = new Map() // appId → live progress subscribers
const active = new Set() // appIds with a run in progress
export const isRunning = (appId) => active.has(appId)

function emit(appId, event) {
  listeners.get(appId)?.forEach((fn) => fn(event))
}

export function onPipelineProgress(appId, fn) {
  if (!listeners.has(appId)) listeners.set(appId, new Set())
  listeners.get(appId).add(fn)
  return () => listeners.get(appId)?.delete(fn)
}

const stepDelay = () => 280 + Math.random() * 420

async function executeAgent(appId, agent, results, { speed = 1 } = {}) {
  const db = getDb()
  const app = db.applications.find((a) => a.id === appId)
  const config = db.agentConfig[agent.id]
  const startedAt = Date.now()
  if (!config.enabled) {
    return { status: 'skipped', summary: 'Agent disabled in configuration.', output: {}, explanation: [], logs: [{ level: 'warn', msg: 'Agent disabled — skipped' }], durationMs: 0, startedAt: nowIso() }
  }
  emit(appId, { type: 'agent-start', agentId: agent.id })
  for (let i = 0; i < agent.steps.length; i++) {
    emit(appId, { type: 'step', agentId: agent.id, step: i, label: agent.steps[i], progress: (i + 1) / agent.steps.length })
    await sleep(stepDelay() / speed)
  }
  const result = AGENT_RUNNERS[agent.id](app, { config, previous: results, db, closingDate: db.university.admissionCloses })
  result.durationMs = Date.now() - startedAt
  result.startedAt = new Date(startedAt).toISOString()
  result.logs.forEach((l) => emit(appId, { type: 'log', agentId: agent.id, ...l }))
  emit(appId, { type: 'agent-done', agentId: agent.id, result })
  return result
}

function recordRun(db, appId, agentId, result) {
  db.agentRuns.unshift({ id: uid('run'), appId, agentId, at: nowIso(), status: result.status, durationMs: result.durationMs || 0, confidence: result.confidence ?? null, summary: result.summary, actor: currentActorName(), simulated: true })
  db.agentRuns = db.agentRuns.slice(0, 500)
}

/** Runs all four agents in order and builds the Verification Scorecard. */
export async function runPipeline(appId, { speed = 1 } = {}) {
  if (!getDb().applications.find((a) => a.id === appId)) throw new ServiceError('Application not found')
  if (active.has(appId)) throw new ServiceError('Agents are already running for this application')
  active.add(appId)
  update((db) => {
    const app = db.applications.find((a) => a.id === appId)
    app.status = 'processing'
    app.pipeline = { status: 'running', startedAt: nowIso(), results: {}, simulated: true }
  })
  emit(appId, { type: 'pipeline-start' })
  const results = {}
  try {
    for (const agent of AGENTS) {
      if (results.integrity?.output?.highRisk && agent.id !== 'integrity') {
        results[agent.id] = { status: 'skipped', summary: 'Skipped: Agent 1 flagged high tamper risk (gatekeeper rule).', output: {}, explanation: [], logs: [], durationMs: 0 }
        emit(appId, { type: 'agent-done', agentId: agent.id, result: results[agent.id] })
        continue
      }
      results[agent.id] = await executeAgent(appId, agent, results, { speed })
      update((db) => {
        const app = db.applications.find((a) => a.id === appId)
        app.pipeline.results = { ...results }
        recordRun(db, appId, agent.id, results[agent.id])
      })
    }
    const scorecard = buildScorecard(results)
    const app = update((db) => {
      const a = db.applications.find((x) => x.id === appId)
      a.pipeline = { ...a.pipeline, status: 'completed', completedAt: nowIso(), results, scorecard }
      a.status = scorecard.recommendation === 'flagged' ? 'flagged' : 'under_review'
      a.updatedAt = nowIso()
      for (const [k, doc] of Object.entries(a.form.documents)) {
        const docRisk = results.integrity?.output?.documents?.find((d) => d.key === k)?.risk ?? 0
        if (doc.verification === 'pending') doc.verification = docRisk >= db.agentConfig.integrity.riskThreshold ? 'rejected' : 'verified'
      }
      a.history.push({ at: nowIso(), actor: 'Agent Pipeline (simulated)', action: `Verification Scorecard generated — recommendation: ${scorecard.recommendation}` })
      pushNotification(db, a.studentId, { title: 'Verification completed', body: 'Your documents were pre-screened. The Admissions Committee will now review your application.', type: 'info', link: `/student/applications/${a.id}` })
      logActivity(db, 'Ran agent pipeline', a.id)
      return a
    })
    emit(appId, { type: 'pipeline-done', scorecard })
    return app
  } catch (err) {
    update((db) => {
      const a = db.applications.find((x) => x.id === appId)
      a.pipeline = { ...a.pipeline, status: 'failed', error: err.message }
      a.status = 'flagged'
    })
    emit(appId, { type: 'pipeline-error', error: err.message })
    throw err
  } finally {
    active.delete(appId)
  }
}

/** Re-runs a single agent using the previous agents' stored results, then rebuilds the scorecard. */
export async function runSingleAgent(appId, agentId) {
  const agent = AGENTS.find((a) => a.id === agentId)
  const app = getDb().applications.find((a) => a.id === appId)
  if (!agent || !app) throw new ServiceError('Agent or application not found')
  const previous = { ...(app.pipeline?.results || {}) }
  const missing = agent.dependsOn.find((d) => !previous[d] || previous[d].status === 'skipped')
  if (missing) throw new ServiceError(`Run ${AGENTS.find((a) => a.id === missing).name} first — this agent depends on its output`)
  active.add(appId)
  try {
    const result = await executeAgent(appId, agent, previous)
    previous[agentId] = result
    return update((db) => {
      const a = db.applications.find((x) => x.id === appId)
      const scorecard = buildScorecard(previous)
      a.pipeline = { ...a.pipeline, status: 'completed', results: previous, scorecard, completedAt: nowIso(), simulated: true }
      recordRun(db, appId, agentId, result)
      a.history.push({ at: nowIso(), actor: currentActorName(), action: `Re-ran ${agent.code}: ${agent.name} → ${result.status}` })
      logActivity(db, `Ran ${agent.code}`, a.id)
      return result
    })
  } finally {
    active.delete(appId)
  }
}

/** Processes every queued application (Run All in the control centre). */
export async function runQueue(onEach) {
  const queued = getDb().applications.filter((a) => ['queued', 'submitted'].includes(a.status)).map((a) => a.id)
  for (const id of queued) {
    await runPipeline(id, { speed: 3 })
    onEach?.(id)
  }
  return queued.length
}

export function updateAgentConfig(agentId, patch) {
  update((db) => {
    Object.assign(db.agentConfig[agentId], patch)
    logActivity(db, 'Updated agent configuration', AGENTS.find((a) => a.id === agentId)?.name)
  })
}

export function overrideRecommendation(appId, recommendation, reason) {
  update((db) => {
    const a = db.applications.find((x) => x.id === appId)
    if (!a.pipeline?.scorecard) throw new ServiceError('No scorecard to override')
    a.pipeline.scorecard.override = { recommendation, reason, by: currentActorName(), at: nowIso(), original: a.pipeline.scorecard.recommendation }
    a.history.push({ at: nowIso(), actor: currentActorName(), action: `Manual override of AI recommendation → ${recommendation}`, note: reason })
    logActivity(db, 'Overrode AI recommendation', a.id)
  })
}
