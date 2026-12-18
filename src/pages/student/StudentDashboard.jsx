import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  AlertTriangle, ArrowRight, Bell, CalendarClock, Download, FilePlus2, FileText, Inbox, ListChecks, Megaphone, Pencil, UserCircle,
} from 'lucide-react'
import { useCountdown, useUniversity } from '../../components/brand/Brand'
import { Button } from '../../components/ui/Button'
import { Badge, Card, CardHeader, EmptyState, ProgressRing, StatusBadge } from '../../components/ui/Display'
import { StatusTimeline } from '../../components/student/StatusTimeline'
import { DocumentList } from '../../components/student/DocumentList'
import { ACTION_REQUIRED, documentStats, draftCompletion, studentStatus } from '../../components/student/studentData'
import { downloadApplicationPdf } from '../../lib/applicationPdf'
import { cn, formatDate, formatDateTime, timeAgo } from '../../lib/utils'
import { getDb, useDb } from '../../store/db'
import { useSession } from '../../store/session'

function WelcomeHero({ user, university, app, completion }) {
  const firstName = user.name.split(' ')[0]
  return (
    <div className="relative overflow-hidden rounded-2xl bg-brand text-white shadow-lift">
      <div className="absolute inset-0 bg-grid opacity-60" aria-hidden />
      <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-gold-400/10 blur-3xl" aria-hidden />
      <div className="relative flex flex-col gap-6 p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-300">{university.session} · {university.academicYear}</p>
          <h1 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">Welcome back, {firstName}</h1>
          <p className="mt-2 max-w-xl text-sm text-ink-200">
            {app ? 'Track your application, documents and messages from the admissions office in one place.' : `Your admission journey at ${university.name} starts here.`}
          </p>
          {app && (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
              <span className="rounded-lg bg-white/10 px-2.5 py-1 font-mono text-xs tracking-wide">{app.id}</span>
              <StatusBadge status={studentStatus(app.status)} />
            </div>
          )}
          <div className="mt-6 flex flex-wrap gap-2">
            {!app && <Button to="/student/apply" variant="gold" icon={completion > 0 ? Pencil : FilePlus2}>{completion > 0 ? 'Continue Saved Application' : 'Start New Application'}</Button>}
            {app && ACTION_REQUIRED.includes(app.status) && <Button to="/student/apply" variant="gold" icon={Pencil}>Update &amp; Resubmit</Button>}
            {app && <Button to={`/student/applications/${app.id}`} variant="outline-light" iconRight={ArrowRight}>View application</Button>}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-4 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
          <div className="rounded-full bg-white p-1"><ProgressRing value={completion} size={88} stroke={8} label={`Application ${completion}% complete`} /></div>
          <div>
            <p className="text-sm font-semibold">Application completion</p>
            <p className="mt-0.5 max-w-[11rem] text-xs text-ink-300">{app ? 'Submitted — all steps completed.' : completion ? 'Draft saved automatically.' : 'Not started yet.'}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

function ActionBanner({ app }) {
  return (
    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} role="alert" className="flex flex-col gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-4 sm:flex-row sm:items-center">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-700"><AlertTriangle className="h-5 w-5" /></span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-orange-900">Action required: {app.status === 'documents_required' ? 'documents required' : 'correction requested'}</p>
        <p className="text-sm text-orange-800">{app.decision?.remarks || 'The admissions office has asked you to update your application.'} Resubmitting keeps your reference number {app.id}.</p>
      </div>
      <Button to="/student/apply" variant="primary" iconRight={ArrowRight}>Update application</Button>
    </motion.div>
  )
}

function Deadlines({ university, announcements }) {
  const c = useCountdown(university.admissionCloses)
  const testNotice = announcements.find((a) => /entry test/i.test(a.title))
  const items = [
    { icon: CalendarClock, title: 'Admission closing date', date: formatDate(university.admissionCloses), note: c.closed ? 'Applications are closed' : `${c.days} days ${c.hours} hrs remaining`, urgent: !c.closed && c.days < 14 },
    testNotice && { icon: ListChecks, title: testNotice.title, date: formatDate(testNotice.publishedAt), note: testNotice.body },
    { icon: FileText, title: 'Session commencement', date: university.academicYear, note: `${university.session} classes begin after merit lists are finalised.` },
  ].filter(Boolean)
  return (
    <ul className="divide-y divide-ink-50">
      {items.map((d) => (
        <li key={d.title} className="flex gap-3 px-5 py-3.5 sm:px-6">
          <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', d.urgent ? 'bg-red-50 text-red-600' : 'bg-gold-50 text-gold-700')}><d.icon className="h-4 w-4" /></span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink-800">{d.title}</p>
            <p className="text-xs font-medium text-ink-500">{d.date}</p>
            <p className="mt-0.5 line-clamp-2 text-xs text-ink-400">{d.note}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}

function QuickActions({ app }) {
  const actions = [
    { label: app ? 'View my application' : 'Open application form', to: app ? `/student/applications/${app.id}` : '/student/apply', icon: FilePlus2 },
    { label: 'Messages & notifications', to: '/student/inbox', icon: Inbox },
    { label: 'Profile & settings', to: '/student/profile', icon: UserCircle },
  ]
  return (
    <div className="grid gap-2 p-5 sm:p-6">
      {actions.map((a) => (
        <Link key={a.label} to={a.to} className="group flex items-center gap-3 rounded-xl border border-ink-100 px-3.5 py-3 text-sm font-medium text-ink-700 transition hover:border-brand-2/40 hover:bg-ivory-50">
          <a.icon className="h-4 w-4 text-brand-2" />{a.label}<ArrowRight className="ml-auto h-4 w-4 text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-ink-600" />
        </Link>
      ))}
      {app && (
        <button type="button" onClick={() => downloadApplicationPdf(app, getDb())} className="group flex items-center gap-3 rounded-xl border border-ink-100 px-3.5 py-3 text-left text-sm font-medium text-ink-700 transition hover:border-brand-2/40 hover:bg-ivory-50">
          <Download className="h-4 w-4 text-brand-2" />Download application form (PDF)
        </button>
      )}
    </div>
  )
}

export default function StudentDashboard() {
  const { user } = useSession()
  const university = useUniversity()
  const apps = useDb((db) => db.applications.filter((a) => a.studentId === user.id))
  const draft = useDb((db) => db.drafts[user.id])
  const notifications = useDb((db) => db.notifications.filter((n) => n.userId === user.id).slice(0, 5))
  const announcements = useDb((db) => db.announcements.filter((a) => a.status === 'published'))
  const app = [...apps].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
  const completion = app ? 100 : draftCompletion(draft)
  const stats = documentStats(app)

  return (
    <div className="space-y-6">
      <WelcomeHero user={user} university={university} app={app} completion={completion} />
      {app && ACTION_REQUIRED.includes(app.status) && <ActionBanner app={app} />}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader title="Application progress" subtitle={app ? `Last updated ${timeAgo(app.updatedAt)}` : 'Your progress appears here once you submit.'} icon={ListChecks} />
            <div className="p-5 sm:p-6">
              {app ? <StatusTimeline app={app} orientation="horizontal" /> : (
                <EmptyState icon={FilePlus2} title={draft ? 'Draft in progress' : 'No application submitted yet'} description={draft ? `Saved ${formatDateTime(draft.savedAt)}. Complete all seven steps and submit before the deadline.` : 'Complete the seven-step application form and upload your documents to begin.'}
                  action={<Button to="/student/apply" icon={draft ? Pencil : FilePlus2}>{draft ? 'Continue Saved Application' : 'Start New Application'}</Button>} className="py-8" />
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Document verification" icon={FileText}
              subtitle={app ? `${stats.verified} of ${stats.total} verified · ${stats.pending} pending` : 'Upload documents in the application form'}
              action={app && <Badge tone="violet">AI-assisted · simulated</Badge>} />
            {app ? <DocumentList form={app.form} limit={6} /> : <EmptyState icon={FileText} title="No documents yet" description="Your uploaded documents and their verification status will be listed here." className="py-8" />}
            {app && stats.total > 6 && <Link to={`/student/applications/${app.id}`} className="block border-t border-ink-100 px-6 py-3 text-center text-xs font-semibold text-brand-2 hover:bg-ink-50">View all {stats.total} documents</Link>}
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Important deadlines" icon={CalendarClock} />
            <Deadlines university={university} announcements={announcements} />
          </Card>
          <Card>
            <CardHeader title="Recent notifications" icon={Bell} action={<Link to="/student/inbox" className="text-xs font-semibold text-brand-2 hover:underline">View all</Link>} />
            {notifications.length === 0 ? <EmptyState icon={Bell} title="You're all caught up" className="py-8" /> : (
              <ul className="divide-y divide-ink-50">
                {notifications.map((n) => (
                  <li key={n.id} className="flex gap-3 px-5 py-3 sm:px-6">
                    <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-ink-200' : 'bg-gold-500')} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink-800">{n.title}</p>
                      <p className="line-clamp-2 text-xs text-ink-500">{n.body}</p>
                      <p className="mt-0.5 text-[11px] text-ink-400">{timeAgo(n.at)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card>
            <CardHeader title="Quick actions" icon={Megaphone} />
            <QuickActions app={app} />
          </Card>
        </div>
      </div>
    </div>
  )
}
