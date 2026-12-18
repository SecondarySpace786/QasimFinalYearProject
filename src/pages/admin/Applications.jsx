import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Bot, ChevronRight, Download, FileSearch, FilterX, Printer, X } from 'lucide-react'
import { DecisionModal } from '../../components/admin/DecisionModal'
import { DECISIONS, joinApplication, useFirstLoad } from '../../components/admin/appData'
import { Button } from '../../components/ui/Button'
import { Avatar, Card, EmptyState, PageHeader, ProgressBar, RecommendationBadge, SimulatedTag, SkeletonRows, StatusBadge } from '../../components/ui/Display'
import { Input, Select } from '../../components/ui/Field'
import { Pagination, SearchInput, usePagination } from '../../components/ui/Inputs'
import { useToast } from '../../components/ui/Overlay'
import { STATUS } from '../../config/constants'
import { cn, downloadText, formatDate, toCsv } from '../../lib/utils'
import { bulkSetStatus } from '../../services/applicationService'
import { runPipeline } from '../../services/pipelineService'
import { useDb } from '../../store/db'

const SORTS = [
  { value: 'date_desc', label: 'Newest first' },
  { value: 'date_asc', label: 'Oldest first' },
  { value: 'name', label: 'Name (A–Z)' },
  { value: 'aggregate', label: 'Aggregate (high → low)' },
  { value: 'status', label: 'Status' },
]
const BULK = ['under_review', 'approved', 'rejected', 'documents_required']
const STATUS_ORDER = Object.keys(STATUS)

const sorters = {
  date_desc: (a, b) => new Date(b.submittedAt) - new Date(a.submittedAt),
  date_asc: (a, b) => new Date(a.submittedAt) - new Date(b.submittedAt),
  name: (a, b) => a.name.localeCompare(b.name),
  aggregate: (a, b) => (b.aggregate ?? -1) - (a.aggregate ?? -1),
  status: (a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status),
}

const CSV_COLUMNS = [
  { label: 'Application ID', value: (r) => r.id },
  { label: 'Name', value: (r) => r.name },
  { label: 'Email', value: (r) => r.email },
  { label: 'CNIC', value: (r) => r.cnic },
  { label: 'Department', value: (r) => r.department?.name },
  { label: 'Programme', value: (r) => r.program?.name },
  { label: 'Submitted', value: (r) => r.submittedAt },
  { label: 'Status', value: (r) => STATUS[r.status]?.label },
  { label: 'AI recommendation (simulated)', value: (r) => r.recommendation || '' },
  { label: 'Aggregate', value: (r) => r.aggregate ?? '' },
]

export default function Applications() {
  const db = useDb()
  const navigate = useNavigate()
  const toast = useToast()
  const ready = useFirstLoad()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') || ''
  const status = params.get('status') || ''
  const [dept, setDept] = useState('')
  const [program, setProgram] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [sort, setSort] = useState('date_desc')
  const [selected, setSelected] = useState(() => new Set())
  const [bulk, setBulk] = useState(null)
  const [bulkSaving, setBulkSaving] = useState(false)
  const [runProgress, setRunProgress] = useState(null)

  const setParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value); else next.delete(key)
    setParams(next, { replace: true })
  }

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return db.applications.map((a) => joinApplication(db, a)).filter((r) => {
      if (term && ![r.name, r.email, r.cnic, r.id].some((v) => v.toLowerCase().includes(term))) return false
      if (status && r.status !== status) return false
      if (dept && r.department?.id !== dept) return false
      if (program && r.program?.id !== program) return false
      const day = r.submittedAt.slice(0, 10)
      if (from && day < from) return false
      if (to && day > to) return false
      return true
    }).sort(sorters[sort])
  }, [db, q, status, dept, program, from, to, sort])

  const { page, setPage, pageCount, pageItems, total, pageSize } = usePagination(rows, db.settings.pageSize || 10)
  const filtersOn = q || status || dept || program || from || to
  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id))
  const selectedIds = [...selected].filter((id) => db.applications.some((a) => a.id === id))

  const toggle = (id) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(rows.map((r) => r.id)))
  const reset = () => { setParams({}, { replace: true }); setDept(''); setProgram(''); setFrom(''); setTo('') }

  const applyBulk = async ({ remarks, sendEmail }) => {
    setBulkSaving(true)
    try {
      await bulkSetStatus(selectedIds, bulk, { remarks, sendEmail })
      toast.success(`${selectedIds.length} application(s) updated`, `Status: ${STATUS[bulk].label}${sendEmail ? ' · emails queued (simulated)' : ''}`)
      setSelected(new Set())
      setBulk(null)
    } catch (err) {
      toast.error('Bulk update failed', err.message)
    } finally {
      setBulkSaving(false)
    }
  }

  const runSelected = async () => {
    const ids = selectedIds
    let failed = 0
    for (let i = 0; i < ids.length; i++) {
      setRunProgress({ done: i, total: ids.length, current: ids[i] })
      try { await runPipeline(ids[i], { speed: 3 }) } catch { failed++ }
    }
    setRunProgress(null)
    setSelected(new Set())
    if (failed) toast.warning('Agent runs finished with errors', `${failed} of ${ids.length} failed`)
    else toast.success('Agent pipeline completed', `${ids.length} application(s) processed (simulated)`)
  }

  const exportCsv = () => {
    downloadText(`applications-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows, CSV_COLUMNS), 'text/csv')
    toast.success('CSV exported', `${rows.length} row(s)`)
  }

  const programs = db.programs.filter((p) => !dept || p.departmentId === dept)

  return (
    <div>
      <PageHeader eyebrow="Admissions" title="Applications" subtitle="Search, filter and review every application. Decisions are made by staff; AI recommendations are simulated pre-screening."
        actions={<>
          <Button variant="outline" icon={Download} onClick={exportCsv} disabled={!rows.length}>Export CSV</Button>
          <Button variant="ghost" icon={Printer} onClick={() => window.print()}>Print list</Button>
        </>} />

      <Card className="no-print mb-4 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SearchInput value={q} onChange={(v) => setParam('q', v)} placeholder="Search name, email, CNIC or application ID" className="sm:col-span-2" />
          <Select aria-label="Status" value={status} onChange={(e) => setParam('status', e.target.value)} placeholder="All statuses" options={Object.entries(STATUS).filter(([k]) => k !== 'draft').map(([value, s]) => ({ value, label: s.label }))} />
          <Select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)} placeholder={null} options={SORTS} />
          <Select aria-label="Department" value={dept} onChange={(e) => { setDept(e.target.value); setProgram('') }} placeholder="All departments" options={db.departments.map((d) => ({ value: d.id, label: d.name }))} />
          <Select aria-label="Programme" value={program} onChange={(e) => setProgram(e.target.value)} placeholder="All programmes" options={programs.map((p) => ({ value: p.id, label: p.name }))} />
          <Input aria-label="Submitted from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <Input aria-label="Submitted to" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
        </div>
        {filtersOn && (
          <div className="mt-3 flex items-center justify-between text-xs text-ink-500">
            <span>{rows.length} matching application{rows.length === 1 ? '' : 's'}</span>
            <button type="button" onClick={reset} className="inline-flex items-center gap-1 font-semibold text-brand-2 hover:underline"><FilterX className="h-3.5 w-3.5" aria-hidden />Clear filters</button>
          </div>
        )}
      </Card>

      <AnimatePresence>
        {(selectedIds.length > 0 || runProgress) && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="no-print mb-4 rounded-2xl border border-brand/20 bg-brand/5 p-3.5">
            {runProgress ? (
              <div className="space-y-2" aria-live="polite">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <p className="font-semibold text-ink-800">Running agents on {runProgress.current} ({runProgress.done + 1} of {runProgress.total})</p>
                  <SimulatedTag />
                </div>
                <ProgressBar value={(runProgress.done / runProgress.total) * 100} label="Bulk agent run progress" tone="bg-violet-500" />
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <p className="mr-2 text-sm font-semibold text-ink-800">{selectedIds.length} selected</p>
                {BULK.map((s) => <Button key={s} size="sm" variant={s === 'rejected' ? 'danger' : s === 'approved' ? 'secondary' : 'outline'} icon={DECISIONS[s].icon} onClick={() => setBulk(s)}>{DECISIONS[s].label}</Button>)}
                <Button size="sm" variant="primary" icon={Bot} onClick={runSelected}>Run agents</Button>
                <Button size="sm" variant="ghost" icon={X} onClick={() => setSelected(new Set())}>Clear</Button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <Card className="print-area overflow-hidden">
        {!ready ? <SkeletonRows rows={8} /> : rows.length === 0 ? (
          <EmptyState icon={FileSearch} title={filtersOn ? 'No applications match' : 'No applications yet'}
            description={filtersOn ? 'Try a different search term or clear the filters.' : 'Submitted applications will appear here.'}
            action={filtersOn && <Button variant="outline" icon={FilterX} onClick={reset}>Clear filters</Button>} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th className="no-print w-10"><input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Select all matching applications" className="h-4 w-4 rounded border-ink-300 text-brand-2" /></th>
                    <th>Applicant</th><th>Application ID</th><th>Programme</th><th>Submitted</th><th className="text-right">Aggregate</th><th>AI recommendation</th><th>Status</th><th className="no-print" aria-label="Open" />
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((r) => (
                    <tr key={r.id} onClick={() => navigate(`/admin/applications/${r.id}`)} className={cn('cursor-pointer', selected.has(r.id) && 'bg-brand/5')}>
                      <td className="no-print" onClick={(e) => e.stopPropagation()}>
                        <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggle(r.id)} aria-label={`Select ${r.name}`} className="h-4 w-4 rounded border-ink-300 text-brand-2" />
                      </td>
                      <td>
                        <div className="flex min-w-[12rem] items-center gap-3">
                          <Avatar name={r.name} size="sm" />
                          <div className="min-w-0">
                            <Link to={`/admin/applications/${r.id}`} onClick={(e) => e.stopPropagation()} className="block truncate font-semibold text-ink-900 hover:text-brand-2">{r.name}</Link>
                            <p className="truncate text-xs text-ink-400">{r.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap font-mono text-xs">{r.id}</td>
                      <td><p className="min-w-[10rem] text-ink-800">{r.program?.name || '—'}</p><p className="text-xs text-ink-400">{r.department?.name}</p></td>
                      <td className="whitespace-nowrap">{formatDate(r.submittedAt)}</td>
                      <td className="text-right font-semibold tabular-nums text-ink-900">{r.aggregate ?? '—'}</td>
                      <td>{r.recommendation ? <RecommendationBadge value={r.recommendation} /> : <span className="text-xs text-ink-400">Pending</span>}</td>
                      <td><StatusBadge status={r.status} /></td>
                      <td className="no-print text-ink-300"><ChevronRight className="h-4 w-4" aria-hidden /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="no-print border-t border-ink-100"><Pagination page={page} pageCount={pageCount} onPage={setPage} total={total} pageSize={pageSize} /></div>
          </>
        )}
      </Card>

      <DecisionModal key={bulk || 'none'} open={Boolean(bulk)} status={bulk} onClose={() => setBulk(null)} loading={bulkSaving} onConfirm={applyBulk}
        subject={`${selectedIds.length} selected application(s)`} />
    </div>
  )
}
