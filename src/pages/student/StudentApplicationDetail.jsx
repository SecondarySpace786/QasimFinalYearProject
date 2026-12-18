import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, ClipboardList, Download, FileSearch, FileText, Gavel, History, Pencil, Printer, ShieldCheck, XCircle } from 'lucide-react'
import { useUniversity } from '../../components/brand/Brand'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader, EmptyState, KeyValue, ProgressBar, SimulatedTag, StatusBadge } from '../../components/ui/Display'
import { StatusTimeline } from '../../components/student/StatusTimeline'
import { DocumentList } from '../../components/student/DocumentList'
import { ACTION_REQUIRED, documentStats, studentHistory, studentStatus } from '../../components/student/studentData'
import { downloadApplicationPdf } from '../../lib/applicationPdf'
import { cn, formatDate, formatDateTime, percentage } from '../../lib/utils'
import { getDb, useDb } from '../../store/db'
import { useSession } from '../../store/session'


const DECISION_STYLE = {
  approved: { icon: CheckCircle2, box: 'border-emerald-200 bg-emerald-50', text: 'text-emerald-900', title: 'Congratulations — your application has been approved' },
  rejected: { icon: XCircle, box: 'border-red-200 bg-red-50', text: 'text-red-900', title: 'Your application was not successful' },
  documents_required: { icon: FileSearch, box: 'border-orange-200 bg-orange-50', text: 'text-orange-900', title: 'Additional documents are required' },
  correction_requested: { icon: Pencil, box: 'border-orange-200 bg-orange-50', text: 'text-orange-900', title: 'Corrections have been requested' },
}

function DecisionCard({ app }) {
  const d = app.decision
  const s = DECISION_STYLE[d?.status]
  if (!s) return null
  return (
    <div className={cn('flex flex-col gap-4 rounded-2xl border p-5 sm:flex-row sm:items-start', s.box)}>
      <s.icon className={cn('h-7 w-7 shrink-0', s.text)} />
      <div className="min-w-0 flex-1">
        <p className={cn('font-display text-lg font-semibold', s.text)}>{s.title}</p>
        {d.remarks && <p className={cn('mt-1 text-sm', s.text)}><span className="font-semibold">Remarks from the Admissions Committee:</span> {d.remarks}</p>}
        <p className="mt-2 text-xs text-ink-500">Decided {formatDateTime(d.at)} by the Admissions Committee (human review).</p>
      </div>
      {ACTION_REQUIRED.includes(app.status) && <Button to="/student/apply" icon={Pencil} className="no-print">Update &amp; resubmit</Button>}
    </div>
  )
}

function Section({ title, items }) {
  return (
    <div>
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-gold-700">{title}</h3>
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(([label, value]) => <KeyValue key={label} label={label} value={value} />)}
      </dl>
    </div>
  )
}

function Summary({ form, program, department }) {
  const { personal: p, contact: c, guardian: g, academic: a } = form
  const marks = (r) => (r.obtained ? `${r.obtained}/${r.total} (${percentage(r.obtained, r.total)}%)` : '')
  return (
    <div className="space-y-6 p-5 sm:p-6">
      <Section title="Personal" items={[['Full name', p.fullName], ['Father’s name', p.fatherName], ['Date of birth', formatDate(p.dob)], ['Gender', p.gender], ['CNIC / B-Form', p.cnic], ['Domicile', p.domicile]]} />
      <Section title="Contact" items={[['Email', c.email], ['Mobile', c.mobile && `${c.countryCode} ${c.mobile}`], ['City', [c.city, c.province].filter(Boolean).join(', ')], ['Permanent address', c.permanentAddress]]} />
      <Section title="Guardian" items={[['Name', g.name], ['Relationship', g.relationship], ['Phone', g.phone], ['Occupation', g.occupation]]} />
      <Section title="Academic record" items={[['Matric board', a.matric.board], ['Matric marks', marks(a.matric)], ['Intermediate board', a.inter.board], ['Intermediate marks', marks(a.inter)], ['Intermediate group', a.inter.group], ['Entry test', a.entryTest?.name ? `${a.entryTest.name} — ${a.entryTest.obtained}/${a.entryTest.total}` : 'Not applicable']]} />
      <Section title="Programme choice" items={[['Programme', program?.name], ['Department', department?.name], ['Campus', form.program.campus], ['Shift', form.program.shift], ['Category', form.program.category], ['Quota', form.program.quota]]} />
    </div>
  )
}

function VerificationSummary({ app }) {
  const stats = documentStats(app)
  const stage = app.pipeline?.status === 'completed' ? 'Completed' : app.pipeline?.status === 'running' ? 'In progress' : 'Waiting in queue'
  return (
    <div className="space-y-4 p-5 sm:p-6">
      <div>
        <div className="mb-1.5 flex justify-between text-sm"><span className="text-ink-500">Documents verified</span><span className="font-semibold text-ink-800">{stats.verified} of {stats.total}</span></div>
        <ProgressBar value={stats.total ? (stats.verified / stats.total) * 100 : 0} label="Documents verified" />
      </div>
      <dl className="grid grid-cols-2 gap-3">
        <KeyValue label="Pre-screening" value={stage} />
        <KeyValue label="Pending review" value={String(stats.pending)} />
        {stats.rejected > 0 && <KeyValue label="Need re-upload" value={<span className="text-red-600">{stats.rejected}</span>} />}
      </dl>
      <p className="rounded-xl bg-ivory-200/70 p-3 text-xs leading-relaxed text-ink-600">
        Documents are pre-screened by an automated, privacy-preserving verification pipeline running on university infrastructure. Every decision is made by a member of the Admissions Committee.
      </p>
    </div>
  )
}

export default function StudentApplicationDetail() {
  const { id } = useParams()
  const { user } = useSession()
  const university = useUniversity()
  const app = useDb((db) => db.applications.find((a) => a.id === id && a.studentId === user.id))
  const program = useDb((db) => db.programs.find((p) => p.id === app?.form.program.programId))
  const department = useDb((db) => db.departments.find((d) => d.id === app?.form.program.departmentId))

  if (!app) {
    return (
      <Card>
        <EmptyState icon={ClipboardList} title="Application not found" description="This application does not exist or does not belong to your account."
          action={<Button to="/student/applications" icon={ArrowLeft}>Back to my applications</Button>} />
      </Card>
    )
  }

  return (
    <div className="print-area space-y-6">
      <Link to="/student/applications" className="no-print inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-ink-900"><ArrowLeft className="h-4 w-4" />My applications</Link>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-1.5">{university.name} · {app.session}</p>
          <h1 className="font-display text-2xl font-semibold text-ink-900 sm:text-3xl">{program?.name || 'Application'}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-ink-500">
            <span className="rounded-lg bg-ink-50 px-2.5 py-1 font-mono text-xs font-semibold text-ink-700">{app.id}</span>
            <StatusBadge status={studentStatus(app.status)} />
            <span>Submitted {formatDateTime(app.submittedAt)}</span>
          </div>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <Button variant="outline" icon={Printer} onClick={() => window.print()}>Print</Button>
          <Button icon={Download} onClick={() => downloadApplicationPdf(app, getDb())}>Download PDF</Button>
        </div>
      </div>

      <DecisionCard app={app} />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card><CardHeader title="Submitted information" icon={ClipboardList} /><Summary form={app.form} program={program} department={department} /></Card>
          <Card>
            <CardHeader title="Documents" subtitle="Select the eye icon to preview a document" icon={FileText} />
            <DocumentList form={app.form} preview />
          </Card>
        </div>
        <div className="space-y-6">
          <Card><CardHeader title="Application status" icon={Gavel} /><div className="p-5 sm:p-6"><StatusTimeline app={app} /></div></Card>
          <Card><CardHeader title="Verification summary" icon={ShieldCheck} action={<SimulatedTag />} /><VerificationSummary app={app} /></Card>
          <Card>
            <CardHeader title="History" icon={History} />
            <ol className="space-y-4 p-5 sm:p-6">
              {[...studentHistory(app)].reverse().map((h, i) => (
                <li key={`${h.at}-${i}`} className="relative border-l-2 border-ink-100 pl-4">
                  <span className="absolute -left-[5px] top-1.5 h-2 w-2 rounded-full bg-gold-500" />
                  <p className="text-sm font-medium text-ink-800">{h.action}</p>
                  <p className="text-xs text-ink-400">{h.actor} · {formatDateTime(h.at)}</p>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </div>
  )
}
