import { motion, useReducedMotion } from 'framer-motion'
import { Download, Eye, Printer } from 'lucide-react'
import { STUDENT_TIMELINE } from '../../config/constants'
import { formatDateTime, seededRandom } from '../../lib/utils'
import { downloadApplicationPdf } from '../../lib/applicationPdf'
import { getDb } from '../../store/db'
import { Button } from '../ui/Button'
import { KeyValue, StatusBadge } from '../ui/Display'

const PARTICLE_COLORS = ['#C9A24B', '#0E7C66', '#3B63DB', '#E2C886']
const PARTICLES = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2
  const dist = 70 + seededRandom(`p${i}`) * 60
  return { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, color: PARTICLE_COLORS[i % PARTICLE_COLORS.length], size: 4 + (i % 3) * 2 }
})

function AnimatedCheck() {
  const reduce = useReducedMotion()
  return (
    <div className="relative mx-auto flex h-28 w-28 items-center justify-center">
      {!reduce && PARTICLES.map((p, i) => (
        <motion.span key={i} className="absolute rounded-full" style={{ width: p.size, height: p.size, background: p.color }} aria-hidden
          initial={{ x: 0, y: 0, opacity: 0, scale: 0 }} animate={{ x: p.x, y: p.y, opacity: [0, 1, 0], scale: [0, 1, 0.6] }}
          transition={{ duration: 1.4, delay: 0.45 + (i % 6) * 0.03, ease: 'easeOut' }} />
      ))}
      <svg viewBox="0 0 112 112" className="h-28 w-28" role="img" aria-label="Application submitted">
        <motion.circle cx="56" cy="56" r="50" fill="none" stroke="#0E7C66" strokeWidth="5" strokeLinecap="round"
          initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, ease: 'easeOut' }} />
        <motion.circle cx="56" cy="56" r="44" fill="#ECF8F4" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3, type: 'spring', stiffness: 260, damping: 18 }} />
        <motion.path d="M36 58 L50 72 L77 44" fill="none" stroke="#0E7C66" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"
          initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.55, duration: 0.45, ease: 'easeOut' }} />
      </svg>
    </div>
  )
}

const NEXT_STEPS = [
  'Your documents are screened by the four verification agents (simulated in this demonstration).',
  'The Admissions Committee reviews the Verification Scorecard and makes the final decision.',
  'You receive an email and a portal notification at every status change.',
]

export function SubmitSuccess({ app, programName, resubmitted }) {
  return (
    <div className="mx-auto max-w-3xl">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card print-area overflow-hidden">
        <div className="px-6 pb-6 pt-8 text-center sm:px-10">
          <AnimatedCheck />
          <h1 className="mt-4 font-display text-2xl font-semibold text-ink-900 sm:text-3xl">{resubmitted ? 'Application resubmitted' : 'Application submitted'}</h1>
          <p className="mx-auto mt-2 max-w-lg text-sm text-ink-500">Thank you. Keep your reference number for all correspondence with the admissions office.</p>
          <div className="mx-auto mt-5 inline-flex flex-col items-center rounded-2xl border border-gold-300 bg-gold-50 px-6 py-3">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">Reference number</span>
            <span className="mt-1 font-mono text-xl font-bold tracking-wide text-ink-900 sm:text-2xl">{app.id}</span>
          </div>
        </div>
        <dl className="grid gap-4 border-y border-ink-100 bg-ivory-50 px-6 py-5 sm:grid-cols-2 sm:px-10">
          <KeyValue label="Applicant" value={app.form.personal.fullName} />
          <KeyValue label="Programme" value={programName} />
          <KeyValue label="Submitted" value={formatDateTime(app.updatedAt || app.submittedAt)} />
          <div><dt className="text-xs font-medium uppercase tracking-wide text-ink-400">Status</dt><dd className="mt-1"><StatusBadge status={app.status} /></dd></div>
        </dl>
        <div className="px-6 py-6 sm:px-10">
          <h2 className="font-semibold text-ink-900">What happens next</h2>
          <ol className="mt-3 space-y-2.5">
            {NEXT_STEPS.map((s, i) => (
              <li key={s} className="flex gap-3 text-sm text-ink-600">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">{i + 1}</span>{s}
              </li>
            ))}
          </ol>
          <p className="mt-4 text-xs text-ink-400">Track progress through: {STUDENT_TIMELINE.map((t) => t.label).join(' → ')}.</p>
        </div>
        <div className="no-print flex flex-wrap justify-center gap-2 border-t border-ink-100 px-6 py-4 sm:justify-end">
          <Button variant="ghost" icon={Printer} onClick={() => window.print()}>Print summary</Button>
          <Button variant="outline" icon={Download} onClick={() => downloadApplicationPdf(getDb().applications.find((a) => a.id === app.id) || app, getDb())}>Download PDF</Button>
          <Button icon={Eye} to={`/student/applications/${app.id}`}>View application status</Button>
        </div>
      </motion.div>
    </div>
  )
}
