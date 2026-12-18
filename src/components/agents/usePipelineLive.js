import { useCallback, useEffect, useRef, useState } from 'react'
import { agentById } from '../../config/agents'
import { onPipelineProgress } from '../../services/pipelineService'

const MAX_LOGS = 400

const fresh = (appId) => ({ appId, status: 'running', agents: {}, logs: [], current: null, scorecard: null, error: null, completed: [] })

const time = () => new Date().toLocaleTimeString('en-GB')

function addLog(s, entry) {
  return [...s.logs, { id: `${Date.now()}-${s.logs.length}-${Math.random()}`, time: time(), ...entry }].slice(-MAX_LOGS)
}

/** Folds pipelineService progress events into a renderable live state. */
export function reduceLive(s, e, appId) {
  const code = agentById(e.agentId)?.code
  switch (e.type) {
    case 'pipeline-start':
      return { ...s, appId, status: 'running', agents: {}, current: null, scorecard: null, error: null, logs: addLog(s, { level: 'head', appId, msg: `Pipeline started for ${appId}` }) }
    case 'agent-start':
      return { ...s, appId, status: 'running', agents: { ...s.agents, [e.agentId]: { status: 'running', progress: 0 } }, logs: addLog(s, { level: 'head', agentId: e.agentId, msg: `${code} started` }) }
    case 'step':
      return {
        ...s, current: { agentId: e.agentId, label: e.label, step: e.step },
        agents: { ...s.agents, [e.agentId]: { status: 'running', progress: e.progress, step: e.step, label: e.label } },
        logs: addLog(s, { level: 'step', agentId: e.agentId, msg: `${code} › ${e.label}…` }),
      }
    case 'log':
      return { ...s, logs: addLog(s, { level: e.level, agentId: e.agentId, msg: e.msg }) }
    case 'agent-done':
      return {
        ...s, agents: { ...s.agents, [e.agentId]: { status: e.result.status, progress: 1, result: e.result } },
        logs: addLog(s, { level: e.result.status === 'skipped' ? 'warn' : 'ok', agentId: e.agentId, msg: `${code} finished → ${e.result.status}. ${e.result.summary}` }),
      }
    case 'pipeline-done':
      return { ...s, status: 'done', current: null, scorecard: e.scorecard, completed: [...s.completed, appId], logs: addLog(s, { level: 'head', msg: `Verification Scorecard → ${e.scorecard.recommendation.toUpperCase()} (${appId})` }) }
    case 'pipeline-error':
      return { ...s, status: 'error', error: e.error, current: null, logs: addLog(s, { level: 'error', msg: e.error }) }
    default:
      return s
  }
}

/**
 * Subscribes to live pipeline progress. Call `track(ids)` immediately BEFORE starting a run
 * so the first events are not missed; `finish()` marks single-agent runs complete.
 */
export function usePipelineLive() {
  const [live, setLive] = useState(null)
  const subs = useRef([])

  const stop = useCallback(() => {
    subs.current.forEach((u) => u())
    subs.current = []
  }, [])

  const track = useCallback((ids) => {
    stop()
    const list = Array.isArray(ids) ? ids : [ids]
    setLive(fresh(list[0]))
    subs.current = list.map((id) => onPipelineProgress(id, (e) => setLive((s) => reduceLive(s || fresh(id), e, id))))
  }, [stop])

  const finish = useCallback((patch = {}) => setLive((s) => (s ? { ...s, status: s.status === 'error' ? 'error' : 'done', current: null, ...patch } : s)), [])
  const clear = useCallback(() => { stop(); setLive(null) }, [stop])

  useEffect(() => stop, [stop])
  return { live, track, finish, clear }
}
