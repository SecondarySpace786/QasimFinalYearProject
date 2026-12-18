import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Armchair, Download, ListOrdered, Megaphone, RefreshCw, Trophy } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Badge, Card, CardHeader, EmptyState, PageHeader, ProgressBar, SimulatedTag, StatusBadge } from '../../components/ui/Display'
import { Select } from '../../components/ui/Field'
import { ConfirmDialog, useToast } from '../../components/ui/Overlay'
import { STATUS } from '../../config/constants'
import { downloadText, formatDateTime, toCsv } from '../../lib/utils'
import { generateMeritList, publishMeritList } from '../../services/adminService'
import { useDb } from '../../store/db'

export default function MeritLists() {
  const db = useDb()
  const toast = useToast()
  const programs = useMemo(() => db.programs.filter((p) => p.status === 'active'), [db.programs])
  const seatRows = useMemo(() => programs.map((p) => {
    const apps = db.applications.filter((a) => a.form.program.programId === p.id)
    return {
      program: p,
      applications: apps.length,
      eligible: apps.filter((a) => a.pipeline?.scorecard?.eligible).length,
      approved: apps.filter((a) => a.status === 'approved').length,
      list: db.meritLists.find((m) => m.programId === p.id),
    }
  }), [programs, db.applications, db.meritLists])
  const [programId, setProgramId] = useState(() => seatRows.find((r) => r.eligible)?.program.id || programs[0]?.id || '')
  const [generating, setGenerating] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const program = programs.find((p) => p.id === programId)
  const list = db.meritLists.find((m) => m.programId === programId)

  const generate = async () => {
    setGenerating(true)
    try {
      const m = await generateMeritList(programId)
      toast.success('Merit list generated', `${m.entries.length} eligible applicant(s) ranked for ${m.programName}`)
    } catch (err) {
      toast.error('Could not generate merit list', err.message)
    } finally {
      setGenerating(false)
    }
  }

  const publish = async () => {
    setPublishing(true)
    try {
      await publishMeritList(list.id)
      toast.success('Merit list published', list.programName)
      setConfirm(false)
    } catch (err) {
      toast.error('Publish failed', err.message)
    } finally {
      setPublishing(false)
    }
  }

  const exportCsv = () => {
    downloadText(`merit-${list.programName.replace(/\W+/g, '-').toLowerCase()}.csv`, toCsv(list.entries, [
      { label: 'Rank', value: (r) => r.rank }, { label: 'Application ID', value: (r) => r.appId }, { label: 'Name', value: (r) => r.name },
      { label: 'Aggregate', value: (r) => r.aggregate }, { label: 'Status', value: (r) => STATUS[r.status]?.label }, { label: 'Seat', value: (r) => (r.allocated ? 'Allocated' : 'Waiting list') },
    ]), 'text/csv')
    toast.success('CSV exported', `${list.entries.length} row(s)`)
  }

  const allocated = list?.entries.filter((e) => e.allocated).length || 0

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Admissions" title="Merit Lists & Seat Allocation" subtitle="Rank eligible applicants by merit aggregate and allocate seats per programme. Aggregates come from the simulated Agent 4." actions={<SimulatedTag />} />

      <Card>
        <CardHeader title="Generate merit list" icon={ListOrdered} />
        <div className="flex flex-wrap items-end gap-3 p-5">
          <Select label="Programme" value={programId} onChange={(e) => setProgramId(e.target.value)} placeholder={null} className="min-w-0 flex-1 basis-64"
            options={programs.map((p) => ({ value: p.id, label: `${p.name} (${p.seats} seats)` }))} />
          <Button icon={list ? RefreshCw : Trophy} loading={generating} disabled={!programId} onClick={generate}>{list ? 'Regenerate' : 'Generate merit list'}</Button>
          {list && <Button variant="outline" icon={Download} onClick={exportCsv} disabled={!list.entries.length}>Export CSV</Button>}
          {list && <Button variant="gold" icon={Megaphone} disabled={list.published || !list.entries.length} onClick={() => setConfirm(true)}>{list.published ? 'Published' : 'Publish'}</Button>}
        </div>
      </Card>

      {program && (
        <Card className="overflow-hidden">
          <CardHeader title={program.name} icon={Trophy}
            subtitle={list ? `Generated ${formatDateTime(list.generatedAt)} by ${list.generatedBy}` : 'No merit list generated yet'}
            action={list && <Badge tone={list.published ? 'emerald' : 'gold'} dot>{list.published ? `Published ${formatDateTime(list.publishedAt)}` : 'Draft'}</Badge>} />
          {!list ? (
            <EmptyState icon={ListOrdered} title="Generate the merit list" description="Eligible applicants (Agent 4) who are not rejected are ranked by aggregate; ties are broken by Intermediate marks."
              action={<Button icon={Trophy} loading={generating} onClick={generate}>Generate merit list</Button>} />
          ) : (
            <>
              <div className="grid gap-4 border-b border-ink-100 p-5 sm:grid-cols-3">
                <div><p className="text-xs font-semibold uppercase tracking-wide text-ink-400">Closing merit</p><p className="font-display text-2xl font-semibold text-ink-900">{list.closingMerit ?? '—'}</p></div>
                <div><p className="text-xs font-semibold uppercase tracking-wide text-ink-400">Ranked applicants</p><p className="font-display text-2xl font-semibold text-ink-900">{list.entries.length}</p></div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">Seats allocated</p>
                  <p className="font-display text-2xl font-semibold text-ink-900">{allocated} <span className="text-base text-ink-400">/ {list.seats}</span></p>
                  <ProgressBar value={(allocated / list.seats) * 100} label="Seats allocated" className="mt-1.5" />
                </div>
              </div>
              {list.entries.length === 0 ? <EmptyState title="No eligible applicants" description="No applicant for this programme has a passing eligibility result yet. Run the agents on queued applications first." /> : (
                <div className="overflow-x-auto">
                  <table className="table-base">
                    <thead><tr><th className="w-16">Rank</th><th>Applicant</th><th className="text-right">Aggregate</th><th>Status</th><th>Seat</th></tr></thead>
                    <tbody>
                      {list.entries.map((e, i) => (
                        <motion.tr key={e.appId} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i, 15) * 0.02 }}>
                          <td><span className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${e.rank <= 3 ? 'bg-gold-100 text-gold-700' : 'bg-ink-50 text-ink-600'}`}>{e.rank}</span></td>
                          <td><Link to={`/admin/applications/${e.appId}`} className="font-semibold text-ink-900 hover:text-brand-2">{e.name}</Link><span className="block font-mono text-[11px] text-ink-400">{e.appId}</span></td>
                          <td className="text-right font-semibold tabular-nums text-ink-900">{e.aggregate}</td>
                          <td><StatusBadge status={e.status} /></td>
                          <td>{e.allocated ? <Badge tone="emerald"><Armchair className="h-3 w-3" aria-hidden />Seat allocated</Badge> : <Badge>Waiting list</Badge>}</td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </Card>
      )}

      <Card className="overflow-hidden">
        <CardHeader title="Seats overview" icon={Armchair} subtitle="Approved applications against available seats, per active programme" />
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead><tr><th>Programme</th><th className="text-right">Applications</th><th className="text-right">Eligible</th><th className="text-right">Approved</th><th className="text-right">Seats</th><th className="min-w-[180px]">Seats filled</th><th>Merit list</th></tr></thead>
            <tbody>
              {seatRows.map((r) => {
                const fill = r.program.seats ? (r.approved / r.program.seats) * 100 : 0
                return (
                  <tr key={r.program.id} className="cursor-pointer" onClick={() => setProgramId(r.program.id)}>
                    <td className="font-medium text-ink-800">{r.program.name}</td>
                    <td className="text-right tabular-nums">{r.applications}</td>
                    <td className="text-right tabular-nums">{r.eligible}</td>
                    <td className="text-right tabular-nums">{r.approved}</td>
                    <td className="text-right tabular-nums">{r.program.seats}</td>
                    <td><div className="flex items-center gap-2"><ProgressBar value={fill} label={`${r.program.name} seats filled`} /><span className="w-12 text-right text-xs tabular-nums text-ink-500">{Math.round(fill)}%</span></div></td>
                    <td>{r.list ? <Badge tone={r.list.published ? 'emerald' : 'gold'}>{r.list.published ? 'Published' : 'Draft'}</Badge> : <span className="text-xs text-ink-400">None</span>}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} onConfirm={publish} loading={publishing} tone="gold" confirmLabel="Publish merit list"
        title="Publish merit list?" message={list ? `${list.programName}: ${allocated} seat(s) allocated, closing merit ${list.closingMerit ?? '—'}. Publishing makes the list official for this session.` : ''} />
    </div>
  )
}
