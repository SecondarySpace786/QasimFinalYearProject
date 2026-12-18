import { AlertCircle } from 'lucide-react'
import { ADMISSION_CATEGORIES, QUOTAS } from '../../config/constants'
import { KeyValue } from '../ui/Display'
import { Select } from '../ui/Field'
import { EligibilityPreview } from './EligibilityPreview'
import { FormSection, Grid } from './FormSection'
import { activeCatalog, selectedProgram } from './applyModel'

const unique = (list) => [...new Set(list)]
const money = (n) => `PKR ${Number(n || 0).toLocaleString('en-PK')}`

function ProgramFacts({ program }) {
  const w = program.merit || { matric: 25, inter: 75, test: 0 }
  return (
    <dl className="mt-5 grid grid-cols-2 gap-4 rounded-xl border border-ink-100 bg-ivory-50 p-4 sm:grid-cols-4">
      <KeyValue label="Duration" value={`${program.durationYears} years`} />
      <KeyValue label="Seats" value={program.seats} />
      <KeyValue label="Minimum %" value={`${program.minPercentage}%`} />
      <KeyValue label="Entry test" value={program.entryTest?.required ? `${program.entryTest.name} (≥ ${program.entryTest.minScore}%)` : 'Not required'} />
      <KeyValue label="Required subjects" value={program.requiredSubjects?.join(', ') || 'None'} />
      <KeyValue label="Merit formula" value={`M ${w.matric}% · I ${w.inter}% · T ${w.test}%`} />
      <KeyValue label="Admission fee" value={money(program.fee?.admission)} />
      <KeyValue label="Semester fee" value={money(program.fee?.semester)} />
    </dl>
  )
}

export function StepProgram({ form, db, bind, set, error }) {
  const pr = form.program
  const { departments, programs } = activeCatalog(db)
  const program = selectedProgram(form, db)
  const deptsWithPrograms = departments.filter((d) => programs.some((p) => p.departmentId === d.id))
  const faculties = unique(deptsWithPrograms.map((d) => d.faculty))
  const facultyDepts = deptsWithPrograms.filter((d) => d.faculty === pr.faculty)
  const levels = unique(programs.filter((p) => p.departmentId === pr.departmentId).map((p) => p.degreeLevel))
  const levelPrograms = programs.filter((p) => p.departmentId === pr.departmentId && p.degreeLevel === pr.degreeLevel)

  const patch = (changes) => set('program', { ...pr, ...changes })
  const pickProgram = (id) => {
    const next = programs.find((p) => p.id === id)
    patch({ programId: id, shift: next?.shifts.length === 1 ? next.shifts[0] : next?.shifts.includes(pr.shift) ? pr.shift : '', preferences: pr.preferences.filter((x) => x !== id) })
  }
  const pickDepartment = (id) => {
    const lv = unique(programs.filter((p) => p.departmentId === id).map((p) => p.degreeLevel))
    patch({ departmentId: id, degreeLevel: lv.includes(pr.degreeLevel) ? pr.degreeLevel : lv[0] || '', programId: '', shift: '' })
  }
  const setPreference = (index, id) => {
    const prefs = [pr.preferences[0] || '', pr.preferences[1] || '']
    prefs[index] = id
    patch({ preferences: prefs.filter(Boolean) })
  }
  const prefOptions = (index) => programs
    .filter((p) => p.id !== pr.programId && !pr.preferences.some((x, i) => i !== index && x === p.id))
    .map((p) => ({ value: p.id, label: p.name }))

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
      <div className="min-w-0 space-y-5">
        <FormSection title="Programme selection" description="Only programmes currently open for admission are listed.">
          <Grid cols="sm:grid-cols-2">
            <Select label="Campus" required options={db.university.campuses || []} {...bind('program.campus')} />
            <Select label="Faculty" required options={faculties} {...bind('program.faculty')}
              onChange={(e) => patch({ faculty: e.target.value, departmentId: '', programId: '', shift: '' })} />
            <Select label="Department" required disabled={!pr.faculty} placeholder={pr.faculty ? 'Select…' : 'Select a faculty first'}
              options={facultyDepts.map((d) => ({ value: d.id, label: d.name }))} {...bind('program.departmentId')} onChange={(e) => pickDepartment(e.target.value)} />
            <Select label="Degree level" required disabled={!pr.departmentId} options={levels} {...bind('program.degreeLevel')}
              onChange={(e) => patch({ degreeLevel: e.target.value, programId: '', shift: '' })} />
            <Select label="Programme" required disabled={!pr.departmentId} placeholder={pr.departmentId ? 'Select…' : 'Select a department first'}
              options={levelPrograms.map((p) => ({ value: p.id, label: p.name }))} {...bind('program.programId')} onChange={(e) => pickProgram(e.target.value)} />
            <Select label="Shift" required disabled={!program} options={program?.shifts || []} {...bind('program.shift')} />
          </Grid>
          {program && <ProgramFacts program={program} />}
          {error('program.entryTest') && (
            <p className="mt-4 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-3.5 py-2.5 text-sm text-red-700" role="alert">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error('program.entryTest')}
            </p>
          )}
        </FormSection>

        <FormSection title="Additional preferences" description="Optional. If you are not selected for your first choice, you are considered for these in order.">
          <Grid cols="sm:grid-cols-2">
            <Select label="Second preference" optional disabled={!pr.programId} options={prefOptions(0)} placeholder="None"
              value={pr.preferences[0] || ''} onChange={(e) => setPreference(0, e.target.value)} error={error('program.preferences')} data-path="program.preferences" />
            <Select label="Third preference" optional disabled={!pr.preferences[0]} options={prefOptions(1)} placeholder="None"
              value={pr.preferences[1] || ''} onChange={(e) => setPreference(1, e.target.value)} />
          </Grid>
        </FormSection>

        <FormSection title="Admission category">
          <Grid cols="sm:grid-cols-2">
            <Select label="Admission category" required options={ADMISSION_CATEGORIES} {...bind('program.category')} />
            <Select label="Quota" required options={QUOTAS} hint="Quota claims are verified with supporting documents." {...bind('program.quota')} />
          </Grid>
        </FormSection>
      </div>
      <div className="xl:sticky xl:top-24 xl:self-start">
        <EligibilityPreview program={program} academic={form.academic} db={db} />
      </div>
    </div>
  )
}
