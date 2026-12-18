import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Activity, AlertTriangle, ArrowRight, Bot, CalendarClock, CheckCircle2, Clock, FileCheck2, FileClock, FolderKanban, GraduationCap, Hourglass,
  Inbox, Mail, Palette, Play, PlusCircle, ShieldAlert, Sparkles, UserCheck, UserX, XCircle,
} from 'lucide-react'
import { DashboardCharts } from '../../components/admin/DashboardCharts'
import { isNew, joinApplication } from '../../components/admin/appData'
import { AgentIcon, AgentStatusBadge, agentStats, ms, useAgentRuns } from '../../components/agents/agentUi'
import { usePipelineLive } from '../../components/agents/usePipelineLive'
import { admissionState, useCountdown } from '../../components/brand/Brand'
import { Button } from '../../components/ui/Button'
import { Avatar, Badge, Card, CardHeader, EmptyState, ProgressBar, RecommendationBadge, SimulatedTag, StatCard, StatusBadge } from '../../components/ui/Display'
import { useToast } from '../../components/ui/Overlay'
import { AGENTS, agentById } from '../../config/agents'
import { formatDate, timeAgo } from '../../lib/utils'
import { runQueue } from '../../services/pipelineService'
import { getDb, useDb } from '../../store/db'
import { useSession } from '../../store/session'

const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

export default function AdminDashboard() {
  const db = useDb()
  const { user } = useSession()
  const navigate = useNavigate()
  const rows = useMemo(() => db.applications.map((a) => joinApplication(db, a)), [db])
  const u = db.university
  const state = admissionState(u)

  const stats = useMemo(() => {
    const docs = db.applications.flatMap((a) => Object.values(a.form?.documents || {}).filter(Boolean))
    const by = (s) => db.applications.filter((a) => a.status === s).length
    return {
      total: db.applications.length,
      fresh: db.applications.filter((a) => isNew(a)).length,
      pending: db.applications.filter((a) => ['queued', 'submitted'].includes(a.status)).length,
      review: by('under_review'),
      approved: by('approved'),
      rejected: by('rejected'),
      eligible: db.applications.filter((a) => a.pipeline?.scorecard?.eligible === true).length,
      ineligible: db.applications.filter((a) => a.pipeline?.scorecard?.eligible === false).length,
      verifiedDocs: docs.filter((d) => d.verification === 'verified').length,
      pendingDocs: docs.filter((d) => d.verification === 'pending').length,
      flagged: by('flagged'),
    }
  }, [db.applications])

  const go = (status) => () => navigate(status ? `/admin/applications?status=${status}` : '/admin/applications')
  const cards = [
    { label: 'Total applications', value: stats.total, icon: FolderKanban, tone: 'brand', onClick: go() },
    { label: 'New (24 hours)', value: stats.fresh, icon: Sparkles, tone: 'royal', onClick: go() },
    { label: 'Pending processing', value: stats.pending, icon: Hourglass, tone: 'violet', onClick: go('queued') },
    { label: 'Under review', value: stats.review, icon: Clock, tone: 'gold', onClick: go('under_review') },
    { label: 'Approved', value: stats.approved, icon: CheckCircle2, tone: 'emerald', onClick: go('approved') },
    { label: 'Rejected', value: stats.rejected, icon: XCircle, tone: 'red', onClick: go('rejected') },
    { label: 'Eligible (AI)', value: stats.eligible, icon: UserCheck, tone: 'emerald', sub: 'Agent 4 · simulated' },
    { label: 'Ineligible (AI)', value: stats.ineligible, icon: UserX, tone: 'orange', sub: 'Agent 4 · simulated' },
    { label: 'Verified documents', value: stats.verifiedDocs, icon: FileCheck2, tone: 'emerald', onClick: () => navigate('/admin/documents') },
    { label: 'Pending documents', value: stats.pendingDocs, icon: FileClock, tone: 'gold', onClick: () => navigate('/admin/documents') },
    { label: 'Flagged for review', value: stats.flagged, icon: ShieldAlert, tone: 'orange', onClick: go('flagged') },
  ]

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-2xl bg-brand p-6 text-white shadow-lift sm:p-8">
        <div className="bg-grid absolute inset-0 opacity-60" aria-hidden />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-300">{u.name} · Admissions {u.session}</p>
            <h1 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">{greeting()}, {user?.name?.split(' ').slice(0, 2).join(' ') || 'Administrator'}</h1>
            <p className="mt-1.5 max-w-xl text-sm text-white/75">
              {stats.flagged} application{stats.flagged === 1 ? '' : 's'} flagged for manual review and {stats.pending} waiting for the agent pipeline. Final decisions remain with your committee.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={state === 'open' ? 'emerald' : state === 'upcoming' ? 'gold' : 'red'} dot pulse={state === 'open'}>Admissions {state}</Badge>
            <Badge tone="navy">{u.academicYear}</Badge>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {cards.map((c, i) => (
          <motion.div key={c.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
            <StatCard {...c} />
          </motion.div>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <AgentStatusPanel />
        <QuickActions flagged={stats.flagged} />
      </div>

      <DashboardCharts rows={rows} />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <RecentApplications rows={rows} />
        <div className="space-y-5">
          <Deadlines />
          <RecentActivity items={db.activity} />
        </div>
      </div>
    </div>
  )
}

function AgentStatusPanel() {
  const runs = useAgentRuns()
  const queue = useDb((db) => db.applications.filter((a) => ['queued', 'submitted'].includes(a.status)).length)
  const toast = useToast()
  const { live, track, clear } = usePipelineLive()
  const [progress, setProgress] = useState(null)

  const runAll = async () => {
    const ids = getDb().applications.filter((a) => ['queued', 'submitted'].includes(a.status)).map((a) => a.id)
    if (!ids.length) { toast.info('Queue is empty', 'There are no applications waiting for the agents.'); return }
    track(ids)
    setProgress({ done: 0, total: ids.length })
    try {
      const n = await runQueue(() => setProgress((p) => ({ ...p, done: p.done + 1 })))
      toast.success('Queue processed', `${n} application(s) verified (simulated)`)
    } catch (err) {
      toast.error('Queue run stopped', err.message)
    } finally {
      setProgress(null)
      clear()
    }
  }

  const current = live?.current && agentById(live.current.agentId)
  return (
    <Card>
      <CardHeader title="AI agent processing status" icon={Bot} subtitle="Last execution of each agent" action={<SimulatedTag />} />
      <div className="space-y-4 p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          {AGENTS.map((a) => {
            const s = agentStats(runs, a.id)
            return (
              <Link key={a.id} to={`/admin/agents/${a.id}`} className="group flex items-start gap-3 rounded-xl border border-ink-100 p-3 transition hover:border-ink-200 hover:bg-ivory-50">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: a.color }}><AgentIcon agent={a} className="h-4 w-4" /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink-800">{a.code}: {a.name}</p>
                  <p className="text-xs text-ink-500">{s.last ? `${timeAgo(s.last.at)} · ${ms(s.avgMs)} avg` : 'No runs yet'}</p>
                </div>
                {live?.agents[a.id]?.status === 'running' ? <AgentStatusBadge status="running" /> : s.last ? <AgentStatusBadge status={s.last.status} /> : null}
              </Link>
            )
          })}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ivory-50 p-3.5">
          <div>
            <p className="text-sm font-semibold text-ink-800">{queue} application{queue === 1 ? '' : 's'} in the queue</p>
            <p className="text-xs text-ink-500">{progress ? `Processing ${live?.appId || ''}${current ? ` · ${current.code}: ${live.current.label}` : ''}` : 'Queued and submitted applications awaiting verification'}</p>
          </div>
          <Button icon={Play} loading={Boolean(progress)} disabled={!queue && !progress} onClick={runAll}>Run queue</Button>
        </div>
        {progress && (
          <div aria-live="polite">
            <div className="mb-1 flex justify-between text-xs text-ink-500"><span>{progress.done} of {progress.total} processed</span><span>{Math.round((progress.done / progress.total) * 100)}%</span></div>
            <ProgressBar value={(progress.done / progress.total) * 100} label="Queue progress" tone="bg-violet-500" />
          </div>
        )}
      </div>
    </Card>
  )
}

function QuickActions({ flagged }) {
  const actions = [
    { to: '/admin/applications?status=flagged', label: 'Review flagged applications', sub: `${flagged} awaiting manual review`, icon: AlertTriangle },
    { to: '/admin/agents', label: 'Run AI agents', sub: 'Control center & live pipeline', icon: Bot },
    { to: '/admin/email', label: 'Compose email', sub: 'Templates and bulk messaging', icon: Mail },
    { to: '/admin/programs', label: 'Add programme', sub: 'Catalogue, seats and merit formula', icon: PlusCircle },
    { to: '/admin/branding', label: 'University branding', sub: 'Logo, colours and details', icon: Palette },
  ]
  return (
    <Card>
      <CardHeader title="Quick actions" />
      <ul className="divide-y divide-ink-50">
        {actions.map((a) => (
          <li key={a.to}>
            <Link to={a.to} className="group flex items-center gap-3 px-5 py-3 transition hover:bg-ivory-50">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ivory-200 text-brand"><a.icon className="h-4 w-4" aria-hidden /></span>
              <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-ink-800">{a.label}</span><span className="block text-xs text-ink-500">{a.sub}</span></span>
              <ArrowRight className="h-4 w-4 text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-ink-600" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}

function RecentApplications({ rows }) {
  const recent = [...rows].sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt)).slice(0, 7)
  return (
    <Card className="overflow-hidden">
      <CardHeader title="Recent applications" icon={Inbox} action={<Button size="sm" variant="ghost" to="/admin/applications" iconRight={ArrowRight}>View all</Button>} />
      {recent.length === 0 ? <EmptyState title="No applications yet" /> : (
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead><tr><th>Applicant</th><th>Programme</th><th>Submitted</th><th>AI</th><th>Status</th></tr></thead>
            <tbody>
              {recent.map((r) => (
                <tr key={r.id}>
                  <td>
                    <Link to={`/admin/applications/${r.id}`} className="flex min-w-[11rem] items-center gap-2.5">
                      <Avatar name={r.name} size="sm" />
                      <span className="min-w-0"><span className="block truncate font-semibold text-ink-900 hover:text-brand-2">{r.name}</span><span className="block font-mono text-[11px] text-ink-400">{r.id}</span></span>
                    </Link>
                  </td>
                  <td className="min-w-[10rem]">{r.program?.name || '—'}</td>
                  <td className="whitespace-nowrap">{timeAgo(r.submittedAt)}</td>
                  <td>{r.recommendation ? <RecommendationBadge value={r.recommendation} /> : <span className="text-xs text-ink-400">Pending</span>}</td>
                  <td><StatusBadge status={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}

function Deadlines() {
  const u = useDb((db) => db.university)
  const sessions = useDb((db) => db.sessions)
  const cd = useCountdown(u.admissionCloses)
  const upcoming = [...sessions].sort((a, b) => b.opens.localeCompare(a.opens)).slice(0, 3)
  return (
    <Card>
      <CardHeader title="Upcoming deadlines" icon={CalendarClock} />
      <div className="space-y-4 p-5">
        <div className="rounded-xl bg-brand p-4 text-white">
          <p className="text-xs uppercase tracking-wide text-gold-300">Admissions close · {formatDate(u.admissionCloses)}</p>
          {cd.closed ? <p className="mt-2 font-display text-xl">Admissions closed</p> : (
            <div className="mt-2 grid grid-cols-4 gap-2 text-center" role="timer" aria-label={`${cd.days} days ${cd.hours} hours remaining`}>
              {[['Days', cd.days], ['Hours', cd.hours], ['Min', cd.minutes], ['Sec', cd.seconds]].map(([l, v]) => (
                <div key={l} className="rounded-lg bg-white/10 py-1.5"><p className="font-display text-xl font-semibold tabular-nums">{String(v).padStart(2, '0')}</p><p className="text-[10px] uppercase text-white/60">{l}</p></div>
              ))}
            </div>
          )}
        </div>
        <ul className="space-y-2.5">
          {upcoming.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-2 text-sm">
              <span className="flex items-center gap-2"><GraduationCap className="h-4 w-4 text-ink-400" aria-hidden /><span><span className="font-medium text-ink-800">{s.name}</span><span className="block text-xs text-ink-500">{formatDate(s.opens)} – {formatDate(s.closes)}</span></span></span>
              <Badge tone={s.status === 'active' ? 'emerald' : s.status === 'upcoming' ? 'gold' : 'neutral'}>{s.status}</Badge>
            </li>
          ))}
        </ul>
        <Button size="sm" variant="ghost" to="/admin/sessions" iconRight={ArrowRight}>Manage sessions</Button>
      </div>
    </Card>
  )
}

function RecentActivity({ items }) {
  return (
    <Card>
      <CardHeader title="Recent admin activity" icon={Activity} action={<Button size="sm" variant="ghost" to="/admin/activity">All logs</Button>} />
      {items.length === 0 ? <EmptyState title="No activity yet" /> : (
        <ul className="divide-y divide-ink-50">
          {items.slice(0, 7).map((a) => (
            <li key={a.id} className="flex items-start gap-3 px-5 py-3">
              <Avatar name={a.actor} size="sm" />
              <div className="min-w-0 text-sm">
                <p className="text-ink-700"><span className="font-semibold text-ink-900">{a.actor}</span> {a.action.charAt(0).toLowerCase() + a.action.slice(1)}{a.target && <span className="text-ink-500"> · {a.target}</span>}</p>
                <p className="text-xs text-ink-400">{timeAgo(a.at)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
