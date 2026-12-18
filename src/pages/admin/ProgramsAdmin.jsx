import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Clock, Globe, GraduationCap, Pencil, Plus, Trash2, Users } from 'lucide-react'
import { Button, IconButton } from '../../components/ui/Button'
import { Badge, Card, EmptyState, PageHeader, SkeletonRows } from '../../components/ui/Display'
import { SearchInput } from '../../components/ui/Inputs'
import { ConfirmDialog } from '../../components/ui/Overlay'
import { FilterSelect, formatPkr, Notice, useRunner, useSimulatedLoad, ViewToggle } from '../../components/modules/common'
import { ProgramModal, programCost } from '../../components/modules/ProgramModal'
import { DEGREE_LEVELS } from '../../config/constants'
import { deleteProgram } from '../../services/adminService'
import { useDb } from '../../store/db'

const StatusPill = ({ status }) => <Badge tone={status === 'active' ? 'emerald' : 'neutral'} dot>{status === 'active' ? 'Active' : 'Inactive'}</Badge>
const meritText = (m) => `${m.matric}/${m.inter}${m.test ? `/${m.test}` : ''}`

export default function ProgramsAdmin() {
  const programs = useDb((db) => db.programs)
  const departments = useDb((db) => db.departments)
  const loading = useSimulatedLoad()
  const { busy, run } = useRunner()
  const [q, setQ] = useState('')
  const [f, setF] = useState({ faculty: '', department: '', level: '', status: '' })
  const [view, setView] = useState('table')
  const [editing, setEditing] = useState(null)
  const [confirm, setConfirm] = useState(null)

  const dep = (id) => departments.find((d) => d.id === id)
  const faculties = [...new Set(departments.map((d) => d.faculty))]
  const list = useMemo(() => programs.filter((p) => {
    const term = q.trim().toLowerCase()
    const d = departments.find((x) => x.id === p.departmentId)
    return (!term || `${p.name} ${d?.name || ''}`.toLowerCase().includes(term))
      && (!f.faculty || d?.faculty === f.faculty) && (!f.department || p.departmentId === f.department)
      && (!f.level || p.degreeLevel === f.level) && (!f.status || p.status === f.status)
  }), [programs, departments, q, f])

  const actions = (p) => (
    <div className="flex justify-end">
      <IconButton icon={Pencil} label={`Edit ${p.name}`} onClick={() => setEditing({ program: p })} />
      <IconButton icon={Trash2} label={`Delete ${p.name}`} onClick={() => setConfirm(p)} className="hover:text-red-600" />
    </div>
  )

  return (
    <div>
      <PageHeader eyebrow="Catalogue" title="Programmes" subtitle="Degree programmes, eligibility, merit formulas, fees and seats."
        actions={<Button icon={Plus} onClick={() => setEditing({ program: null })} disabled={!departments.length}>Add programme</Button>} />
      <Notice icon={Globe} tone="royal" className="mb-5">Changes are live: eligibility, merit weights and fees saved here are used immediately by the public site, the student form and Agent 4’s deterministic checks.</Notice>

      <Card className="mb-5 flex flex-wrap items-center gap-2 p-3">
        <SearchInput value={q} onChange={setQ} placeholder="Search programmes…" className="min-w-[12rem] flex-1" />
        <FilterSelect label="Faculty" allLabel="All faculties" value={f.faculty} onChange={(faculty) => setF({ ...f, faculty })} options={faculties} />
        <FilterSelect label="Department" allLabel="All departments" value={f.department} onChange={(department) => setF({ ...f, department })} options={departments.map((d) => ({ value: d.id, label: d.name }))} />
        <FilterSelect label="Degree level" allLabel="All levels" value={f.level} onChange={(level) => setF({ ...f, level })} options={DEGREE_LEVELS} />
        <FilterSelect label="Status" allLabel="Any status" value={f.status} onChange={(status) => setF({ ...f, status })} options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]} />
        <ViewToggle value={view} onChange={setView} />
      </Card>

      {loading ? <Card><SkeletonRows /></Card> : list.length === 0 ? (
        <Card><EmptyState icon={GraduationCap} title="No programmes found" description="Adjust the filters or add a programme." /></Card>
      ) : view === 'table' ? (
        <Card className="overflow-x-auto">
          <table className="table-base">
            <thead><tr><th>Programme</th><th>Department</th><th>Seats</th><th>Min %</th><th>Entry test</th><th>Merit (M/I/T)</th><th>Total cost</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id}>
                  <td><p className="font-semibold text-ink-900">{p.name}</p><p className="text-xs text-ink-400">{p.degreeLevel} · {p.durationYears} yrs · {p.shifts.join(', ')}</p></td>
                  <td className="text-xs">{dep(p.departmentId)?.name || '—'}</td>
                  <td>{p.seats}</td>
                  <td>{p.minPercentage}%</td>
                  <td className="text-xs">{p.entryTest.required ? `${p.entryTest.name} ≥ ${p.entryTest.minScore}%` : 'Not required'}</td>
                  <td className="font-mono text-xs">{meritText(p.merit)}</td>
                  <td className="whitespace-nowrap text-xs">{formatPkr(programCost(p))}</td>
                  <td><StatusPill status={p.status} /></td>
                  <td>{actions(p)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((p, i) => (
            <motion.div key={p.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 9) * 0.03 }}>
              <Card className="flex h-full flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <Badge tone="royal">{p.degreeLevel}</Badge>
                  <StatusPill status={p.status} />
                </div>
                <h3 className="mt-3 font-semibold text-ink-900">{p.name}</h3>
                <p className="text-xs text-gold-700">{dep(p.departmentId)?.name}</p>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-xs text-ink-600">
                  <div className="flex items-center gap-1"><Users className="h-3.5 w-3.5 text-ink-400" />{p.seats} seats</div>
                  <div className="flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-ink-400" />{p.durationYears} years</div>
                  <div>Min {p.minPercentage}%</div>
                  <div>Merit {meritText(p.merit)}</div>
                </dl>
                {p.requiredSubjects.length > 0 && <div className="mt-3 flex flex-wrap gap-1">{p.requiredSubjects.map((s) => <Badge key={s}>{s}</Badge>)}</div>}
                <div className="mt-auto flex items-center justify-between border-t border-ink-50 pt-3">
                  <span className="text-xs font-medium text-ink-700">{formatPkr(programCost(p))}</span>
                  {actions(p)}
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {editing && <ProgramModal key={editing.program?.id || 'new'} program={editing.program} onClose={() => setEditing(null)} />}
      <ConfirmDialog open={Boolean(confirm)} onClose={() => setConfirm(null)} title={`Delete ${confirm?.name}?`} confirmLabel="Delete programme" loading={busy === 'del'}
        message="Programmes with existing applications cannot be deleted; set them inactive instead."
        onConfirm={async () => { await run('del', () => deleteProgram(confirm.id), 'Programme deleted'); setConfirm(null) }} />
    </div>
  )
}
