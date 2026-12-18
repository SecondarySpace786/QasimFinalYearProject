import { useState } from 'react'
import { Link } from 'react-router-dom'
import { History } from 'lucide-react'
import { AGENTS, agentById } from '../../config/agents'
import { formatDateTime } from '../../lib/utils'
import { Card, CardHeader, EmptyState } from '../ui/Display'
import { Select } from '../ui/Field'
import { Pagination, usePagination } from '../ui/Inputs'
import { AgentStatusBadge, RESULT_STATUS, ms, pct } from './agentUi'

/** Filterable, paginated table of agent executions. Pass `agentId` to lock it to one agent. */
export function RunHistoryTable({ runs, agentId, title = 'Execution history', pageSize = 10 }) {
  const [agent, setAgent] = useState(agentId || '')
  const [status, setStatus] = useState('')
  const filtered = runs.filter((r) => (!agent || r.agentId === agent) && (!status || r.status === status))
  const { page, setPage, pageCount, pageItems, total } = usePagination(filtered, pageSize)
  return (
    <Card className="overflow-hidden">
      <CardHeader title={title} icon={History} subtitle="Simulated executions recorded by the pipeline"
        action={
          <div className="flex flex-wrap gap-2">
            {!agentId && <Select aria-label="Filter by agent" value={agent} onChange={(e) => { setAgent(e.target.value); setPage(1) }} placeholder="All agents" options={AGENTS.map((a) => ({ value: a.id, label: `${a.code}: ${a.name}` }))} />}
            <Select aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }} placeholder="All outcomes"
              options={Object.entries(RESULT_STATUS).filter(([k]) => !['running', 'idle'].includes(k)).map(([value, s]) => ({ value, label: s.label }))} />
          </div>
        } />
      {filtered.length === 0 ? <EmptyState icon={History} title="No executions" description="Runs will appear here once agents process applications." /> : (
        <>
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead><tr><th>Time</th>{!agentId && <th>Agent</th>}<th>Application</th><th>Outcome</th><th className="text-right">Confidence</th><th className="text-right">Duration</th><th>Summary</th></tr></thead>
              <tbody>
                {pageItems.map((r) => (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap text-xs">{formatDateTime(r.at)}<span className="block text-ink-400">{r.actor}</span></td>
                    {!agentId && <td className="whitespace-nowrap"><Link to={`/admin/agents/${r.agentId}`} className="font-medium text-ink-800 hover:text-brand-2">{agentById(r.agentId)?.code}</Link></td>}
                    <td className="whitespace-nowrap"><Link to={`/admin/applications/${r.appId}`} className="font-mono text-xs text-brand-2 hover:underline">{r.appId}</Link></td>
                    <td><AgentStatusBadge status={r.status} /></td>
                    <td className="text-right tabular-nums">{pct(r.confidence)}</td>
                    <td className="text-right tabular-nums">{ms(r.durationMs)}</td>
                    <td className="min-w-[16rem] text-xs text-ink-500">{r.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-ink-100"><Pagination page={page} pageCount={pageCount} onPage={setPage} total={total} pageSize={pageSize} /></div>
        </>
      )}
    </Card>
  )
}
