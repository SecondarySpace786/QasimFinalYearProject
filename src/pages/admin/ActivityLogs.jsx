import { useMemo, useState } from 'react'
import { Activity, Download, RotateCcw } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Avatar, Card, EmptyState, PageHeader, SkeletonRows } from '../../components/ui/Display'
import { Pagination, SearchInput, usePagination } from '../../components/ui/Inputs'
import { exportCsv, FilterSelect, useSimulatedLoad } from '../../components/modules/common'
import { useDb } from '../../store/db'
import { formatDateTime, timeAgo } from '../../lib/utils'

const EMPTY = { q: '', actor: '', action: '', from: '', to: '' }

export default function ActivityLogs() {
  const activity = useDb((db) => db.activity)
  const pageSize = useDb((db) => db.settings.pageSize || 10)
  const loading = useSimulatedLoad()
  const [f, setF] = useState(EMPTY)

  const actors = useMemo(() => [...new Set(activity.map((a) => a.actor))].sort(), [activity])
  const actions = useMemo(() => [...new Set(activity.map((a) => a.action))].sort(), [activity])
  const list = useMemo(() => activity.filter((a) => {
    const term = f.q.trim().toLowerCase()
    const day = a.at.slice(0, 10)
    return (!term || `${a.actor} ${a.action} ${a.target}`.toLowerCase().includes(term))
      && (!f.actor || a.actor === f.actor) && (!f.action || a.action === f.action)
      && (!f.from || day >= f.from) && (!f.to || day <= f.to)
  }), [activity, f])
  const { pageItems, ...pager } = usePagination(list, pageSize)
  const filtered = JSON.stringify(f) !== JSON.stringify(EMPTY)

  const download = () => exportCsv(`activity-log-${new Date().toISOString().slice(0, 10)}.csv`, list, [
    { label: 'Timestamp', value: (a) => a.at }, { label: 'Actor', value: (a) => a.actor }, { label: 'Action', value: (a) => a.action }, { label: 'Target', value: (a) => a.target },
  ])

  return (
    <div>
      <PageHeader eyebrow="Insights" title="Activity Logs" subtitle="Audit trail of administrative actions, agent runs and system events (latest 300 entries kept in browser storage)."
        actions={<Button variant="outline" icon={Download} disabled={!list.length} onClick={download}>Export CSV</Button>} />

      <Card className="mb-5 flex flex-wrap items-end gap-2 p-3">
        <SearchInput value={f.q} onChange={(q) => setF({ ...f, q })} placeholder="Search actor, action or target…" className="min-w-[12rem] flex-1" />
        <FilterSelect label="Actor" allLabel="All actors" value={f.actor} onChange={(actor) => setF({ ...f, actor })} options={actors} />
        <FilterSelect label="Action" allLabel="All actions" value={f.action} onChange={(action) => setF({ ...f, action })} options={actions} />
        <label className="text-xs text-ink-500">From<input type="date" value={f.from} max={f.to || undefined} onChange={(e) => setF({ ...f, from: e.target.value })} className="input mt-0.5 py-2" /></label>
        <label className="text-xs text-ink-500">To<input type="date" value={f.to} min={f.from || undefined} onChange={(e) => setF({ ...f, to: e.target.value })} className="input mt-0.5 py-2" /></label>
        {filtered && <Button variant="ghost" size="sm" icon={RotateCcw} onClick={() => setF(EMPTY)}>Reset</Button>}
      </Card>

      <Card>
        {loading ? <SkeletonRows /> : list.length === 0 ? (
          <EmptyState icon={Activity} title="No activity found" description={filtered ? 'Try clearing the filters.' : 'Actions will be recorded here as you use the portal.'} />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead><tr><th>When</th><th>Actor</th><th>Action</th><th>Target</th></tr></thead>
              <tbody>
                {pageItems.map((a) => (
                  <tr key={a.id}>
                    <td className="whitespace-nowrap"><p className="text-ink-800">{formatDateTime(a.at)}</p><p className="text-xs text-ink-400">{timeAgo(a.at)}</p></td>
                    <td><div className="flex items-center gap-2"><Avatar name={a.actor} size="sm" /><span className="whitespace-nowrap">{a.actor}</span></div></td>
                    <td className="font-medium text-ink-900">{a.action}</td>
                    <td className="max-w-xs truncate text-ink-500" title={a.target}>{a.target || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination {...pager} onPage={pager.setPage} />
      </Card>
    </div>
  )
}
