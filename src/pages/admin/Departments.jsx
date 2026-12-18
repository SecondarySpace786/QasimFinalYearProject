import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Building2, Globe, GraduationCap, Pencil, Plus, Trash2, User } from 'lucide-react'
import { Button, IconButton } from '../../components/ui/Button'
import { Badge, Card, EmptyState, PageHeader, SkeletonRows } from '../../components/ui/Display'
import { Input, Select, Textarea, Toggle } from '../../components/ui/Field'
import { SearchInput } from '../../components/ui/Inputs'
import { ConfirmDialog, Modal } from '../../components/ui/Overlay'
import { FilterSelect, Notice, useRunner, useSimulatedLoad, ViewToggle } from '../../components/modules/common'
import { FACULTIES } from '../../data/catalog'
import { deleteDepartment, saveDepartment } from '../../services/adminService'
import { useDb } from '../../store/db'

const EMPTY = { name: '', code: '', description: '', hod: '', faculty: FACULTIES[0], status: 'active' }

function DepartmentModal({ department, onClose }) {
  const departments = useDb((db) => db.departments)
  const programs = useDb((db) => db.programs.filter((p) => department?.id && p.departmentId === department.id))
  const knownFaculties = [...new Set([...FACULTIES, ...departments.map((d) => d.faculty)])]
  const [d, setD] = useState(department ? { ...department } : EMPTY)
  const [customFaculty, setCustomFaculty] = useState(!knownFaculties.includes(d.faculty))
  const [errors, setErrors] = useState({})
  const { busy, run } = useRunner()
  const set = (k) => (e) => setD({ ...d, [k]: e.target.value })

  const submit = async () => {
    const e = {}
    if (!d.name.trim()) e.name = 'Department name is required'
    if (!/^[A-Za-z]{2,6}$/.test(d.code.trim())) e.code = 'Use 2–6 letters, e.g. CS'
    else if (departments.some((x) => x.code.toLowerCase() === d.code.trim().toLowerCase() && x.id !== d.id)) e.code = 'This code is already in use'
    if (!d.faculty.trim()) e.faculty = 'Faculty is required'
    setErrors(e)
    if (Object.keys(e).length) return
    const { ok } = await run('save', () => saveDepartment({ ...d, name: d.name.trim(), code: d.code.trim().toUpperCase(), faculty: d.faculty.trim() }), department ? 'Department updated' : 'Department created')
    if (ok) onClose()
  }

  return (
    <Modal open onClose={onClose} icon={Building2} size="lg" title={department ? `Edit ${department.name}` : 'Add department'}
      description="Changes appear immediately on the public programmes page and the student application form."
      footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button loading={busy === 'save'} onClick={submit}>{department ? 'Save changes' : 'Create department'}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_8rem]">
        <Input label="Department name" required value={d.name} onChange={set('name')} error={errors.name} />
        <Input label="Code" required value={d.code} onChange={(e) => setD({ ...d, code: e.target.value.toUpperCase() })} error={errors.code} maxLength={6} />
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          {customFaculty ? (
            <Input label="Faculty" required value={d.faculty} onChange={set('faculty')} error={errors.faculty} placeholder="e.g. Faculty of Law" />
          ) : (
            <Select label="Faculty" required placeholder={null} options={knownFaculties} value={d.faculty} onChange={set('faculty')} />
          )}
          <button type="button" className="mt-1 text-xs font-medium text-brand-2 hover:underline" onClick={() => { setCustomFaculty(!customFaculty); setD({ ...d, faculty: customFaculty ? FACULTIES[0] : '' }) }}>
            {customFaculty ? 'Choose an existing faculty' : 'Enter a new faculty'}
          </button>
        </div>
        <Input label="Head of department" value={d.hod} onChange={set('hod')} placeholder="e.g. Dr. Sana Rauf" />
      </div>
      <Textarea className="mt-4" label="Description" rows={3} value={d.description} onChange={set('description')} />
      <div className="mt-4 rounded-xl bg-ink-50 p-3.5">
        <Toggle label="Active" description="Inactive departments are hidden from the application form." checked={d.status === 'active'} onChange={(on) => setD({ ...d, status: on ? 'active' : 'inactive' })} />
      </div>
      {department && (
        <div className="mt-4">
          <p className="label">Available programmes ({programs.length})</p>
          {programs.length ? <div className="flex flex-wrap gap-1.5">{programs.map((p) => <Badge key={p.id} tone={p.status === 'active' ? 'royal' : 'neutral'}>{p.name}</Badge>)}</div> : <p className="text-sm text-ink-400">No programmes yet. Add them from Programmes.</p>}
        </div>
      )}
    </Modal>
  )
}

export default function Departments() {
  const departments = useDb((db) => db.departments)
  const programs = useDb((db) => db.programs)
  const loading = useSimulatedLoad()
  const { busy, run } = useRunner()
  const [q, setQ] = useState('')
  const [faculty, setFaculty] = useState('')
  const [status, setStatus] = useState('')
  const [view, setView] = useState('cards')
  const [editing, setEditing] = useState(null)
  const [confirm, setConfirm] = useState(null)

  const faculties = [...new Set(departments.map((d) => d.faculty))]
  const progsOf = (id) => programs.filter((p) => p.departmentId === id)
  const list = useMemo(() => departments.filter((d) => {
    const term = q.trim().toLowerCase()
    return (!term || `${d.name} ${d.code} ${d.hod}`.toLowerCase().includes(term)) && (!faculty || d.faculty === faculty) && (!status || d.status === status)
  }), [departments, q, faculty, status])

  const actions = (d) => (
    <div className="flex">
      <IconButton icon={Pencil} label={`Edit ${d.name}`} onClick={() => setEditing({ department: d })} />
      <IconButton icon={Trash2} label={`Delete ${d.name}`} onClick={() => setConfirm(d)} className="hover:text-red-600" />
    </div>
  )

  return (
    <div>
      <PageHeader eyebrow="Catalogue" title="Departments" subtitle="Academic departments offering programmes in this admission cycle."
        actions={<Button icon={Plus} onClick={() => setEditing({ department: null })}>Add department</Button>} />
      <Notice icon={Globe} tone="royal" className="mb-5">Changes are live: the public programmes page and the student application form read departments directly from this catalogue.</Notice>

      <Card className="mb-5 flex flex-wrap items-center gap-2 p-3">
        <SearchInput value={q} onChange={setQ} placeholder="Search by name, code or head…" className="min-w-[12rem] flex-1" />
        <FilterSelect label="Faculty" allLabel="All faculties" value={faculty} onChange={setFaculty} options={faculties} />
        <FilterSelect label="Status" allLabel="Any status" value={status} onChange={setStatus} options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]} />
        <ViewToggle value={view} onChange={setView} />
      </Card>

      {loading ? <Card><SkeletonRows /></Card> : list.length === 0 ? (
        <Card><EmptyState icon={Building2} title="No departments found" description="Try a different search or add a department." /></Card>
      ) : view === 'cards' ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((d, i) => (
            <motion.div key={d.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 9) * 0.03 }}>
              <Card className="flex h-full flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand/10 font-display text-sm font-bold text-brand">{d.code}</span>
                  <Badge tone={d.status === 'active' ? 'emerald' : 'neutral'} dot>{d.status === 'active' ? 'Active' : 'Inactive'}</Badge>
                </div>
                <h3 className="mt-3 font-semibold text-ink-900">{d.name}</h3>
                <p className="text-xs text-gold-700">{d.faculty}</p>
                <p className="mt-2 line-clamp-2 text-sm text-ink-500">{d.description}</p>
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-ink-50 pt-3 text-xs text-ink-500">
                  <span className="flex flex-col gap-1">
                    <span className="flex items-center gap-1"><User className="h-3.5 w-3.5" />{d.hod || '—'}</span>
                    <span className="flex items-center gap-1"><GraduationCap className="h-3.5 w-3.5" />{progsOf(d.id).length} programmes</span>
                  </span>
                  {actions(d)}
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      ) : (
        <Card className="overflow-x-auto">
          <table className="table-base">
            <thead><tr><th>Code</th><th>Department</th><th>Faculty</th><th>Head</th><th>Programmes</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {list.map((d) => (
                <tr key={d.id}>
                  <td className="font-semibold text-ink-900">{d.code}</td>
                  <td>{d.name}</td>
                  <td className="text-xs">{d.faculty}</td>
                  <td>{d.hod || '—'}</td>
                  <td>{progsOf(d.id).length}</td>
                  <td><Badge tone={d.status === 'active' ? 'emerald' : 'neutral'} dot>{d.status === 'active' ? 'Active' : 'Inactive'}</Badge></td>
                  <td>{actions(d)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {editing && <DepartmentModal key={editing.department?.id || 'new'} department={editing.department} onClose={() => setEditing(null)} />}
      <ConfirmDialog open={Boolean(confirm)} onClose={() => setConfirm(null)} title={`Delete ${confirm?.name}?`} confirmLabel="Delete department" loading={busy === 'del'}
        message="Departments that still have programmes cannot be deleted. Consider setting it inactive instead."
        onConfirm={async () => { await run('del', () => deleteDepartment(confirm.id), 'Department deleted'); setConfirm(null) }} />
    </div>
  )
}
