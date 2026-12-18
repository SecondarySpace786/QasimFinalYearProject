import { useState } from 'react'
import { AlertCircle, CheckCircle2, PenLine } from 'lucide-react'
import { DOCUMENT_TYPES } from '../../config/constants'
import { formatDate, percentage } from '../../lib/utils'
import { DocumentPreviewModal, DocumentThumb, VerificationBadge } from '../documents/DocumentPreview'
import { Badge, KeyValue } from '../ui/Display'
import { Button } from '../ui/Button'
import { STEPS } from './applyModel'

function Section({ stepIndex, title, onEdit, invalid, children }) {
  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-100 px-5 py-3.5 sm:px-6">
        <h3 className="flex items-center gap-2 font-semibold text-ink-900">
          {onEdit && (invalid ? <AlertCircle className="h-4 w-4 text-red-500" aria-label="Incomplete" /> : <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-label="Complete" />)}
          {title}
        </h3>
        {onEdit && <Button size="xs" variant="outline" icon={PenLine} onClick={() => onEdit(stepIndex)} aria-label={`Edit ${title}`}>Edit</Button>}
      </div>
      <div className="px-5 py-4 sm:px-6">{children}</div>
    </section>
  )
}

const KV = ({ items }) => (
  <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
    {items.map(([label, value]) => <KeyValue key={label} label={label} value={value} />)}
  </dl>
)

const pctText = (q) => {
  const p = percentage(q.obtained, q.total)
  return p === '' ? '—' : `${p}%`
}

function AcademicTable({ academic }) {
  const rows = [
    ['Matric / SSC', academic.matric],
    ['Intermediate / HSSC', academic.inter],
    ...academic.additional.map((r) => [r.qualification || 'Additional', { ...r, board: '—', rollNo: '—' }]),
  ]
  if (academic.entryTest.name) rows.push([`Entry test: ${academic.entryTest.name}`, { ...academic.entryTest, institute: '—', board: '—', year: academic.entryTest.date ? formatDate(academic.entryTest.date) : '' }])
  return (
    <div className="overflow-x-auto">
      <table className="table-base min-w-[640px]">
        <thead><tr><th>Qualification</th><th>Institute / Board</th><th>Roll no.</th><th>Year</th><th>Marks</th><th>%</th></tr></thead>
        <tbody>
          {rows.map(([label, q], i) => (
            <tr key={`${i}-${label}`}>
              <td className="font-medium text-ink-800">{label}{q.group && <span className="block text-xs font-normal text-ink-400">{q.group}{q.grade && ` · Grade ${q.grade}`}</span>}</td>
              <td>{q.institute || '—'}<span className="block text-xs text-ink-400">{q.board}</span></td>
              <td>{q.rollNo || '—'}</td>
              <td>{q.year || '—'}</td>
              <td className="tabular-nums">{q.obtained || '—'} / {q.total || '—'}</td>
              <td className="font-semibold tabular-nums">{pctText(q)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function DocumentsGrid({ form }) {
  const [preview, setPreview] = useState(null)
  const uploaded = DOCUMENT_TYPES.filter((t) => form.documents[t.key])
  if (!uploaded.length) return <p className="text-sm text-ink-400">No documents uploaded.</p>
  return (
    <>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {uploaded.map((t) => {
          const doc = form.documents[t.key]
          return (
            <li key={t.key}>
              <button type="button" onClick={() => setPreview(t)} className="flex w-full items-center gap-3 rounded-xl border border-ink-100 p-2.5 text-left transition hover:border-ink-200 hover:bg-ivory-50" aria-label={`Preview ${t.name}`}>
                <DocumentThumb doc={doc} docKey={t.key} form={form} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink-800">{t.name}</span>
                  <span className="block truncate text-xs text-ink-400">{doc.name}</span>
                  <span className="mt-1 block"><VerificationBadge value={doc.verification} /></span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <DocumentPreviewModal open={Boolean(preview)} onClose={() => setPreview(null)} doc={preview && form.documents[preview.key]} docKey={preview?.key} form={form} title={preview?.name} />
    </>
  )
}

/** Read-only presentation of the whole form; pass `onEdit` to show per-section Edit buttons. */
export function ReviewSummary({ form, db, onEdit, errorsByStep = {} }) {
  const p = form.personal
  const c = form.contact
  const g = form.guardian
  const pr = form.program
  const programName = (id) => db.programs.find((x) => x.id === id)?.name || '—'
  const dept = db.departments.find((d) => d.id === pr.departmentId)
  const invalid = (id) => Object.keys(errorsByStep[id] || {}).length > 0
  const sectionProps = (id) => {
    const index = STEPS.findIndex((s) => s.id === id)
    return { stepIndex: index, title: STEPS[index].title, onEdit, invalid: invalid(id) }
  }

  return (
    <div className="space-y-5">
      <Section {...sectionProps('personal')}>
        <KV items={[
          ['Full name', p.fullName], ['Father’s name', p.fatherName], ['Mother’s name', p.motherName],
          ['Date of birth', p.dob && formatDate(p.dob)], ['Gender', p.gender], ['CNIC / B-Form', p.cnic],
          ['Nationality', p.nationality], ['Religion', p.religion], ['Domicile', p.domicile], ['Marital status', p.maritalStatus],
        ]} />
      </Section>
      <Section {...sectionProps('contact')}>
        <KV items={[
          ['Email', c.email], ['Mobile', c.mobile && `${c.countryCode} ${c.mobile}`], ['Alternative number', c.altMobile && `${c.countryCode} ${c.altMobile}`],
          ['Permanent address', c.permanentAddress], ['Current address', c.sameAsPermanent ? 'Same as permanent' : c.currentAddress],
          ['City / district', [c.city, c.district].filter(Boolean).join(', ')], ['Province', c.province], ['Country', c.country], ['Postal code', c.postalCode],
        ]} />
      </Section>
      <Section {...sectionProps('guardian')}>
        <KV items={[
          ['Name', g.name], ['Relationship', g.relationship], ['CNIC', g.cnic], ['Occupation', g.occupation],
          ['Contact', g.phone && `+92 ${g.phone}`], ['Email', g.email], ['Monthly income', g.monthlyIncome && `PKR ${Number(g.monthlyIncome).toLocaleString('en-PK')}`],
        ]} />
      </Section>
      <Section {...sectionProps('academic')}>
        <AcademicTable academic={form.academic} />
      </Section>
      <Section {...sectionProps('program')}>
        <KV items={[
          ['First choice', programName(pr.programId)], ['Department', dept?.name], ['Faculty', pr.faculty],
          ['Campus', pr.campus], ['Degree level', pr.degreeLevel], ['Shift', pr.shift],
          ['Other preferences', pr.preferences.map(programName).join(', ') || 'None'], ['Admission category', pr.category], ['Quota', pr.quota],
        ]} />
      </Section>
      <Section {...sectionProps('documents')}>
        <DocumentsGrid form={form} />
        {invalid('documents') && <div className="mt-3"><Badge tone="red">Required documents missing</Badge></div>}
      </Section>
    </div>
  )
}
