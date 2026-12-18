import { useState } from 'react'
import { Calculator, GraduationCap } from 'lucide-react'
import { Button } from '../ui/Button'
import { Checkbox, Input, Select, Toggle } from '../ui/Field'
import { Modal } from '../ui/Overlay'
import { DEGREE_LEVELS } from '../../config/constants'
import { saveProgram } from '../../services/adminService'
import { useDb } from '../../store/db'
import { round } from '../../lib/utils'
import { ChipSelect, formatPkr, useRunner, weightsTotal, WeightsEditor } from './common'
import { SUBJECTS } from './rag/ruleMeta'

const SHIFTS = ['Morning', 'Evening']
const EXAMPLE = { matric: 85, inter: 78, test: 65 }

export const programCost = (p) => (Number(p.fee?.admission) || 0) + (Number(p.fee?.semester) || 0) * (Number(p.durationYears) || 0) * 2

export const meritAggregate = (merit, scores = EXAMPLE) =>
  round(((merit.matric || 0) * scores.matric + (merit.inter || 0) * scores.inter + (merit.test || 0) * scores.test) / 100, 2)

const blank = (session) => ({
  name: '', degreeLevel: 'BS', departmentId: '', durationYears: 4, seats: 60, minPercentage: 45, requiredSubjects: [],
  entryTest: { required: false, name: '', minScore: 0 }, merit: { matric: 25, inter: 75, test: 0 },
  fee: { admission: 25000, semester: 65000 }, session, shifts: ['Morning'], status: 'active',
})

function validate(p) {
  const e = {}
  const num = (v, min, max) => v !== '' && Number(v) >= min && Number(v) <= max
  if (!p.name.trim()) e.name = 'Programme name is required'
  if (!p.departmentId) e.departmentId = 'Select a department'
  if (!num(p.durationYears, 1, 7)) e.durationYears = '1–7 years'
  if (!num(p.seats, 1, 2000)) e.seats = '1–2000 seats'
  if (!num(p.minPercentage, 0, 100)) e.minPercentage = '0–100%'
  if (p.entryTest.required && !p.entryTest.name.trim()) e.testName = 'Name the entry test'
  if (p.entryTest.required && !num(p.entryTest.minScore, 0, 100)) e.testScore = '0–100%'
  if (weightsTotal(p.merit) !== 100) e.merit = `Weights must sum to 100 (currently ${weightsTotal(p.merit)})`
  else if (!p.entryTest.required && Number(p.merit.test) > 0) e.merit = 'Entry test weight must be 0 when no entry test is required'
  if (!num(p.fee.admission, 0, 10000000) || !num(p.fee.semester, 0, 10000000)) e.fee = 'Enter valid fee amounts'
  if (!p.shifts.length) e.shifts = 'Select at least one shift'
  if (!p.session) e.session = 'Select an admission session'
  return e
}

export function ProgramModal({ program, onClose }) {
  const departments = useDb((db) => db.departments)
  const sessions = useDb((db) => db.sessions)
  const activeSession = sessions.find((s) => s.status === 'active')?.name || sessions[0]?.name || ''
  const [p, setP] = useState(() => (program ? structuredClone(program) : blank(activeSession)))
  const [errors, setErrors] = useState({})
  const { busy, run } = useRunner()
  const set = (patch) => setP((x) => ({ ...x, ...patch }))
  const num = (v) => (v === '' ? '' : Number(v))

  const submit = async () => {
    const e = validate(p)
    setErrors(e)
    if (Object.keys(e).length) return
    const { ok } = await run('save', () => saveProgram({ ...p, name: p.name.trim() }), program ? 'Programme updated' : 'Programme created')
    if (ok) onClose()
  }

  return (
    <Modal open onClose={onClose} size="xl" icon={GraduationCap} title={program ? `Edit ${program.name}` : 'Add programme'}
      description="Saved changes update the public programmes page and the student application form immediately."
      footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button loading={busy === 'save'} onClick={submit}>{program ? 'Save changes' : 'Create programme'}</Button></>}>
      <div className="space-y-6">
        <section className="grid gap-4 sm:grid-cols-6">
          <Input className="sm:col-span-4" label="Programme name" required value={p.name} onChange={(e) => set({ name: e.target.value })} error={errors.name} placeholder="e.g. BS Cyber Security" />
          <Select className="sm:col-span-2" label="Degree level" required placeholder={null} options={DEGREE_LEVELS} value={p.degreeLevel} onChange={(e) => set({ degreeLevel: e.target.value })} />
          <Select className="sm:col-span-3" label="Department" required options={departments.map((d) => ({ value: d.id, label: `${d.name}${d.status === 'active' ? '' : ' (inactive)'}` }))} value={p.departmentId} onChange={(e) => set({ departmentId: e.target.value })} error={errors.departmentId} />
          <Select className="sm:col-span-3" label="Admission session" required options={sessions.map((s) => ({ value: s.name, label: `${s.name} (${s.status})` }))} value={p.session} onChange={(e) => set({ session: e.target.value })} error={errors.session} />
          <Input className="sm:col-span-2" label="Duration (years)" type="number" min={1} max={7} required value={p.durationYears} onChange={(e) => set({ durationYears: num(e.target.value) })} error={errors.durationYears} />
          <Input className="sm:col-span-2" label="Seats" type="number" min={1} required value={p.seats} onChange={(e) => set({ seats: num(e.target.value) })} error={errors.seats} />
          <Input className="sm:col-span-2" label="Minimum eligibility %" type="number" min={0} max={100} required value={p.minPercentage} onChange={(e) => set({ minPercentage: num(e.target.value) })} error={errors.minPercentage} />
        </section>

        <ChipSelect label="Required Intermediate subjects" options={SUBJECTS} values={p.requiredSubjects} onChange={(requiredSubjects) => set({ requiredSubjects })} />

        <section className="rounded-2xl border border-ink-100 p-4">
          <Toggle label="Entry test required" description="Applicants must report an entry test score; Agent 4 checks the minimum." checked={p.entryTest.required}
            onChange={(required) => set({ entryTest: { ...p.entryTest, required }, merit: required ? p.merit : { ...p.merit, test: 0 } })} />
          {p.entryTest.required && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Input label="Test name" required value={p.entryTest.name} onChange={(e) => set({ entryTest: { ...p.entryTest, name: e.target.value } })} error={errors.testName} placeholder="e.g. ECAT" />
              <Input label="Minimum score (%)" type="number" min={0} max={100} required value={p.entryTest.minScore} onChange={(e) => set({ entryTest: { ...p.entryTest, minScore: num(e.target.value) } })} error={errors.testScore} />
            </div>
          )}
        </section>

        <section className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div>
            <p className="label">Merit formula</p>
            <WeightsEditor value={p.merit} onChange={(merit) => set({ merit })} showTest={p.entryTest.required} />
            {errors.merit && <p className="error-text" role="alert">{errors.merit}</p>}
          </div>
          <div className="rounded-2xl bg-ivory-50 p-4 ring-1 ring-gold-100">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gold-700"><Calculator className="h-3.5 w-3.5" />Example aggregate</p>
            <p className="mt-1 text-xs text-ink-500">Matric {EXAMPLE.matric}% · Inter {EXAMPLE.inter}%{p.entryTest.required ? ` · Test ${EXAMPLE.test}%` : ''}</p>
            <p className="mt-2 font-display text-3xl font-semibold text-ink-900">{meritAggregate(p.merit)}<span className="text-base text-ink-400">%</span></p>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          <Input label="Admission fee (PKR)" type="number" min={0} value={p.fee.admission} onChange={(e) => set({ fee: { ...p.fee, admission: num(e.target.value) } })} error={errors.fee} />
          <Input label="Per-semester fee (PKR)" type="number" min={0} value={p.fee.semester} onChange={(e) => set({ fee: { ...p.fee, semester: num(e.target.value) } })} />
          <div className="rounded-xl bg-ink-50 px-4 py-3">
            <p className="text-xs font-medium text-ink-500">Total programme cost</p>
            <p className="mt-1 font-semibold text-ink-900">{formatPkr(programCost(p))}</p>
            <p className="text-[11px] text-ink-400">{(Number(p.durationYears) || 0) * 2} semesters + admission</p>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <fieldset>
            <legend className="label">Shifts</legend>
            <div className="flex gap-6">
              {SHIFTS.map((s) => <Checkbox key={s} label={s} checked={p.shifts.includes(s)} onChange={(e) => set({ shifts: e.target.checked ? [...p.shifts, s] : p.shifts.filter((x) => x !== s) })} />)}
            </div>
            {errors.shifts && <p className="error-text" role="alert">{errors.shifts}</p>}
          </fieldset>
          <div className="rounded-xl bg-ink-50 p-3.5">
            <Toggle label="Active" description="Inactive programmes are hidden from applicants." checked={p.status === 'active'} onChange={(on) => set({ status: on ? 'active' : 'inactive' })} />
          </div>
        </section>
      </div>
    </Modal>
  )
}
