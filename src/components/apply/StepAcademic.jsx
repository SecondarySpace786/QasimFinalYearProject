import { AnimatePresence, motion } from 'framer-motion'
import { Plus, Trash2 } from 'lucide-react'
import { BOARDS, GRADES, SUBJECT_GROUPS } from '../../config/constants'
import { percentage, uid } from '../../lib/utils'
import { Badge } from '../ui/Display'
import { Button, IconButton } from '../ui/Button'
import { Input, Select } from '../ui/Field'
import { FormSection, Grid } from './FormSection'
import { CURRENT_YEAR, FIRST_YEAR, selectedProgram } from './applyModel'

const TODAY = new Date().toISOString().slice(0, 10)
const marks = (v) => v.replace(/[^\d.]/g, '').slice(0, 7)
const yearOnly = (v) => v.replace(/\D/g, '').slice(0, 4)

const suggestedGrade = (p) => (p === '' ? '' : p >= 80 ? 'A+' : p >= 70 ? 'A' : p >= 60 ? 'B' : p >= 50 ? 'C' : p >= 40 ? 'D' : 'E')

function PercentageBox({ obtained, total }) {
  const p = percentage(obtained, total)
  return (
    <div>
      <p className="label">Percentage</p>
      <div className="flex h-[42px] items-center rounded-xl border border-ink-100 bg-ivory-50 px-3.5 text-sm font-semibold tabular-nums text-ink-800" aria-live="polite">
        {p === '' ? <span className="font-normal text-ink-300">Auto-calculated</span> : `${p}%`}
      </div>
    </div>
  )
}

function MarksFields({ prefix, data, bind }) {
  return (
    <>
      <Input label="Total marks" required inputMode="decimal" {...bind(`${prefix}.total`, marks, true)} />
      <Input label="Obtained marks" required inputMode="decimal" {...bind(`${prefix}.obtained`, marks, true)} />
      <PercentageBox obtained={data.obtained} total={data.total} />
    </>
  )
}

function QualificationBlock({ title, description, prefix, data, bind }) {
  const grade = suggestedGrade(percentage(data.obtained, data.total))
  return (
    <FormSection title={title} description={description}>
      <Grid>
        <Input label="Institute / school" required className="sm:col-span-2" {...bind(`${prefix}.institute`)} />
        <Select label="Board" required options={BOARDS} {...bind(`${prefix}.board`)} />
        <Input label="Roll number" required {...bind(`${prefix}.rollNo`)} />
        <Input label="Registration number" optional {...bind(`${prefix}.regNo`)} />
        <Input label="Passing year" required inputMode="numeric" placeholder={String(CURRENT_YEAR - 1)} hint={`${FIRST_YEAR}–${CURRENT_YEAR}`} {...bind(`${prefix}.year`, yearOnly)} />
        <MarksFields prefix={prefix} data={data} bind={bind} />
        <Select label="Grade" required options={GRADES} hint={grade && grade !== data.grade ? `Suggested from percentage: ${grade}` : undefined} {...bind(`${prefix}.grade`)} />
        <Select label="Subject group" required options={SUBJECT_GROUPS} {...bind(`${prefix}.group`)} />
      </Grid>
    </FormSection>
  )
}

const blankRow = () => ({ id: uid('q'), qualification: '', institute: '', year: '', total: '', obtained: '' })

function AdditionalQualifications({ rows, bind, set }) {
  const add = () => set('academic.additional', [...rows, blankRow()])
  const remove = (id) => set('academic.additional', rows.filter((r) => r.id !== id))
  return (
    <FormSection title="Additional qualifications" description="Diplomas, certifications or O/A-Level subjects not covered above."
      action={<Button size="sm" variant="outline" icon={Plus} onClick={add} disabled={rows.length >= 5}>Add qualification</Button>}>
      {rows.length === 0 && <p className="rounded-xl border border-dashed border-ink-200 px-4 py-5 text-center text-sm text-ink-400">No additional qualifications added.</p>}
      <div className="space-y-3">
        <AnimatePresence initial={false}>
          {rows.map((row, i) => (
            <motion.div key={row.id} layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
              <div className="rounded-xl border border-ink-100 bg-ivory-50/60 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-sm font-semibold text-ink-700">Qualification {i + 1}</p>
                  <IconButton icon={Trash2} label={`Remove qualification ${i + 1}`} className="text-red-500 hover:bg-red-50 hover:text-red-700" onClick={() => remove(row.id)} />
                </div>
                <Grid cols="sm:grid-cols-2 lg:grid-cols-3">
                  <Input label="Qualification" required placeholder="e.g. DAE Electrical" {...bind(`academic.additional.${i}.qualification`)} />
                  <Input label="Institute" required {...bind(`academic.additional.${i}.institute`)} />
                  <Input label="Year" required inputMode="numeric" {...bind(`academic.additional.${i}.year`, yearOnly)} />
                  <Input label="Total marks" optional inputMode="decimal" {...bind(`academic.additional.${i}.total`, marks, true)} />
                  <Input label="Obtained marks" optional inputMode="decimal" {...bind(`academic.additional.${i}.obtained`, marks, true)} />
                  <PercentageBox obtained={row.obtained} total={row.total} />
                </Grid>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </FormSection>
  )
}

export function StepAcademic({ form, db, bind, set }) {
  const { matric, inter, additional, entryTest } = form.academic
  const program = selectedProgram(form, db)
  const testRequired = Boolean(program?.entryTest?.required)
  return (
    <div className="space-y-5">
      <QualificationBlock title="Matric / SSC / O-Level" description="Secondary school qualification." prefix="academic.matric" data={matric} bind={bind} />
      <QualificationBlock title="Intermediate / HSSC / A-Level" description="Use Part-I marks if you are awaiting the final result." prefix="academic.inter" data={inter} bind={bind} />
      <AdditionalQualifications rows={additional} bind={bind} set={set} />
      <FormSection title="Entry test"
        description={program ? (testRequired ? `${program.name} requires the ${program.entryTest.name} (minimum ${program.entryTest.minScore}%).` : `${program.name} does not require an entry test.`) : 'Required for some programmes. You choose your programme in Step 5.'}
        action={<Badge tone={testRequired ? 'red' : 'neutral'}>{testRequired ? 'Required' : 'Optional'}</Badge>}>
        <Grid>
          <Input label="Test name" required={testRequired} optional={!testRequired} placeholder={program?.entryTest?.name || 'e.g. University Entry Test'} {...bind('academic.entryTest.name')} />
          <Input label="Test roll number" required={testRequired} optional={!testRequired} {...bind('academic.entryTest.rollNo')} />
          <Input label="Test date" type="date" required={testRequired} optional={!testRequired} max={TODAY} {...bind('academic.entryTest.date')} />
          <Input label="Total marks" required={testRequired} optional={!testRequired} inputMode="decimal" {...bind('academic.entryTest.total', marks, true)} />
          <Input label="Obtained marks" required={testRequired} optional={!testRequired} inputMode="decimal" {...bind('academic.entryTest.obtained', marks, true)} />
          <PercentageBox obtained={entryTest.obtained} total={entryTest.total} />
        </Grid>
      </FormSection>
    </div>
  )
}
