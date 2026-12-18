import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, BookOpenCheck, CalendarDays, FilePlus2, GraduationCap, Pencil } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Card, EmptyState, PageHeader, ProgressBar, StatusBadge } from '../../components/ui/Display'
import { ACTION_REQUIRED, documentStats, studentStatus } from '../../components/student/studentData'
import { formatDate } from '../../lib/utils'
import { useDb } from '../../store/db'
import { useSession } from '../../store/session'

function ApplicationCard({ app, program, index }) {
  const stats = documentStats(app)
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }}>
      <Card className="group flex h-full flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-lift sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <span className="rounded-lg bg-ink-50 px-2.5 py-1 font-mono text-xs font-semibold text-ink-700">{app.id}</span>
          <StatusBadge status={studentStatus(app.status)} />
        </div>
        <h2 className="mt-4 flex items-start gap-2 font-display text-lg font-semibold text-ink-900">
          <GraduationCap className="mt-1 h-5 w-5 shrink-0 text-gold-600" />{program?.name || 'Programme not selected'}
        </h2>
        <p className="mt-1 text-sm text-ink-500">{app.session} · {app.form.program.shift || '—'} shift · {app.form.program.campus || '—'}</p>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
          <div><dt className="text-ink-400">Submitted</dt><dd className="mt-0.5 flex items-center gap-1 font-medium text-ink-700"><CalendarDays className="h-3.5 w-3.5" />{formatDate(app.submittedAt)}</dd></div>
          <div><dt className="text-ink-400">Last update</dt><dd className="mt-0.5 font-medium text-ink-700">{formatDate(app.updatedAt)}</dd></div>
        </dl>
        <div className="mt-4">
          <div className="mb-1.5 flex justify-between text-xs text-ink-500"><span>Documents verified</span><span className="font-semibold text-ink-700">{stats.verified}/{stats.total}</span></div>
          <ProgressBar value={stats.total ? (stats.verified / stats.total) * 100 : 0} label="Documents verified" />
        </div>
        <div className="mt-5 flex flex-wrap gap-2 border-t border-ink-100 pt-4">
          <Button to={`/student/applications/${app.id}`} size="sm" variant="outline" iconRight={ArrowRight}>View details</Button>
          {ACTION_REQUIRED.includes(app.status) && <Button to="/student/apply" size="sm" icon={Pencil}>Update &amp; resubmit</Button>}
        </div>
      </Card>
    </motion.div>
  )
}

export default function StudentApplications() {
  const { user } = useSession()
  const apps = useDb((db) => db.applications.filter((a) => a.studentId === user.id))
  const programs = useDb((db) => db.programs)
  const hasDraft = useDb((db) => Boolean(db.drafts[user.id]))
  const sorted = [...apps].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))

  return (
    <div>
      <PageHeader eyebrow="My Admission" title="My Applications" subtitle="Every application you have submitted this session, with its current status."
        actions={<Button to="/student/apply" icon={hasDraft ? Pencil : FilePlus2}>{hasDraft ? 'Continue saved draft' : 'New application'}</Button>} />
      {sorted.length === 0 ? (
        <Card>
          <EmptyState icon={BookOpenCheck} title="No submitted applications" description={hasDraft ? 'You have a saved draft. Finish the remaining steps and submit it for verification.' : 'Start your application — it takes about 15 minutes with your documents ready.'}
            action={<Button to="/student/apply" icon={hasDraft ? Pencil : FilePlus2}>{hasDraft ? 'Continue Saved Application' : 'Start New Application'}</Button>} />
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {sorted.map((app, i) => <ApplicationCard key={app.id} app={app} index={i} program={programs.find((p) => p.id === app.form.program.programId)} />)}
        </div>
      )}
      {sorted.length > 0 && <p className="mt-6 text-xs text-ink-400">Need help? Read the <Link to="/#faq" className="font-medium text-brand-2 hover:underline">admissions FAQ</Link> or <Link to="/#contact" className="font-medium text-brand-2 hover:underline">contact the admissions office</Link>.</p>}
    </div>
  )
}
