import { motion } from 'framer-motion'
import { ArrowRight, Armchair, Banknote, Clock, GraduationCap, Percent, Sun } from 'lucide-react'
import { Badge } from '../ui/Display'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Overlay'
import { useSession } from '../../store/session'

export const formatPkr = (n) => `PKR ${Number(n || 0).toLocaleString('en-PK')}`

/** Active programmes joined with their (active) department. */
export function activeCatalogue(db) {
  return db.programs
    .filter((p) => p.status === 'active')
    .map((p) => ({ ...p, department: db.departments.find((d) => d.id === p.departmentId) }))
    .filter((p) => p.department && p.department.status !== 'inactive')
}

function Fact({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-2 text-xs text-ink-500">
      <Icon className="h-3.5 w-3.5 shrink-0 text-gold-600" aria-hidden />
      <span className="sr-only">{label}: </span>{value}
    </div>
  )
}

export function ProgramCard({ program, onOpen, index = 0 }) {
  return (
    <motion.article layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.35, delay: Math.min(index, 8) * 0.04 }}
      className="card group flex flex-col p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
      <div className="flex items-start justify-between gap-2">
        <Badge tone="navy">{program.degreeLevel}</Badge>
        {program.entryTest.required ? <Badge tone="gold">{program.entryTest.name}</Badge> : <Badge tone="emerald">No entry test</Badge>}
      </div>
      <h3 className="mt-4 font-display text-lg font-semibold leading-snug text-ink-900">{program.name}</h3>
      <p className="mt-1 text-sm text-ink-500">{program.department.name}</p>
      <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2">
        <Fact icon={Clock} label="Duration" value={`${program.durationYears} years`} />
        <Fact icon={Armchair} label="Seats" value={`${program.seats} seats`} />
        <Fact icon={Percent} label="Minimum marks" value={`Min. ${program.minPercentage}%`} />
        <Fact icon={Sun} label="Shifts" value={program.shifts.join(' / ')} />
      </div>
      <div className="mt-5 flex items-center justify-between gap-2 border-t border-ink-100 pt-4">
        <span className="text-xs text-ink-500"><span className="block font-semibold text-ink-800">{formatPkr(program.fee.semester)}</span>per semester</span>
        <Button size="sm" variant="outline" iconRight={ArrowRight} onClick={() => onOpen(program)} aria-label={`View details of ${program.name}`}>Details</Button>
      </div>
    </motion.article>
  )
}

export function ProgramDetailModal({ program, onClose }) {
  const { user } = useSession()
  const applyTo = user?.role === 'student' ? '/student/apply' : '/student/register'
  if (!program) return <Modal open={false} onClose={onClose} />
  const { merit, fee } = program
  const semesters = program.durationYears * 2
  const formula = [merit.matric && `${merit.matric}% Matric`, merit.inter && `${merit.inter}% Intermediate`, merit.test && `${merit.test}% ${program.entryTest.name || 'Entry Test'}`].filter(Boolean).join(' + ')
  return (
    <Modal open onClose={onClose} title={program.name} description={`${program.department.name} · ${program.department.faculty}`} icon={GraduationCap} size="lg"
      footer={<><Button variant="outline" onClick={onClose}>Close</Button><Button to={applyTo} variant="gold" iconRight={ArrowRight}>Apply now</Button></>}>
      <div className="space-y-6">
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[['Degree', program.degreeLevel], ['Duration', `${program.durationYears} years`], ['Seats', program.seats], ['Session', program.session]].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-ivory-100 p-3"><dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">{k}</dt><dd className="mt-0.5 font-semibold text-ink-900">{v}</dd></div>
          ))}
        </dl>
        <section>
          <h3 className="font-semibold text-ink-900">Eligibility</h3>
          <ul className="mt-2 space-y-1.5 text-sm text-ink-600">
            <li>• Intermediate (HSSC) or equivalent with at least <strong>{program.minPercentage}%</strong> marks.</li>
            {program.requiredSubjects.length > 0 && <li>• Required subjects: <strong>{program.requiredSubjects.join(', ')}</strong>.</li>}
            <li>• {program.entryTest.required ? <>Valid <strong>{program.entryTest.name}</strong> score of at least <strong>{program.entryTest.minScore}%</strong>.</> : 'No entry test required.'}</li>
            <li>• Shifts offered: {program.shifts.join(', ')}.</li>
          </ul>
        </section>
        <section>
          <h3 className="font-semibold text-ink-900">Merit formula</h3>
          <p className="mt-2 rounded-xl border border-gold-100 bg-gold-50 px-4 py-3 font-mono text-sm text-ink-800">Aggregate = {formula}</p>
          <div className="mt-3 flex h-2.5 overflow-hidden rounded-full" aria-hidden>
            <span className="bg-brand" style={{ width: `${merit.matric}%` }} />
            <span className="bg-brand-2" style={{ width: `${merit.inter}%` }} />
            <span className="bg-gold-500" style={{ width: `${merit.test}%` }} />
          </div>
        </section>
        <section>
          <h3 className="flex items-center gap-2 font-semibold text-ink-900"><Banknote className="h-4 w-4 text-gold-600" />Fee structure</h3>
          <div className="mt-2 overflow-x-auto rounded-xl border border-ink-100">
            <table className="table-base">
              <tbody>
                <tr><td>Admission fee (one-time)</td><td className="text-right font-semibold">{formatPkr(fee.admission)}</td></tr>
                <tr><td>Tuition per semester</td><td className="text-right font-semibold">{formatPkr(fee.semester)}</td></tr>
                <tr><td>Estimated total ({semesters} semesters)</td><td className="text-right font-semibold text-ink-900">{formatPkr(fee.admission + fee.semester * semesters)}</td></tr>
              </tbody>
            </table>
          </div>
          <p className="hint">Indicative fees for the current session; examination and hostel charges are billed separately.</p>
        </section>
      </div>
    </Modal>
  )
}
