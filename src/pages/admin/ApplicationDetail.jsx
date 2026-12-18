import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, Bot, Download, FileSearch, Gavel, History, Mail, MessageSquare, Play, Printer, RotateCw, ShieldAlert, UserCog } from 'lucide-react'
import { DecisionModal } from '../../components/admin/DecisionModal'
import { DocumentGrid } from '../../components/admin/DocumentReview'
import { EmailComposeModal } from '../../components/admin/EmailComposeModal'
import { DECISIONS, effectiveRecommendation, joinApplication, suggestRemarks } from '../../components/admin/appData'
import { AgentResultCard } from '../../components/agents/AgentResultCard'
import { PipelineLivePanel } from '../../components/agents/PipelineLive'
import { VerificationScorecard } from '../../components/agents/Scorecard'
import { usePipelineLive } from '../../components/agents/usePipelineLive'
import { DocumentThumb } from '../../components/documents/DocumentPreview'
import { Button } from '../../components/ui/Button'
import { Avatar, Badge, Card, CardHeader, EmptyState, KeyValue, RecommendationBadge, StatusBadge, Tabs } from '../../components/ui/Display'
import { Select, Textarea } from '../../components/ui/Field'
import { Modal, useToast } from '../../components/ui/Overlay'
import { AGENTS } from '../../config/agents'
import { RECOMMENDATION, STATUS } from '../../config/constants'
import { downloadApplicationPdf } from '../../lib/applicationPdf'
import { formatDate, formatDateTime, percentage, timeAgo } from '../../lib/utils'
import { addRemark, setApplicationStatus } from '../../services/applicationService'
import { isRunning, overrideRecommendation, runPipeline, runSingleAgent } from '../../services/pipelineService'
import { useDb } from '../../store/db'

export default function ApplicationDetail() {
  const { id } = useParams()
  const db = useDb()
  const app = db.applications.find((a) => a.id === id)
  if (!app) {
    return (
      <Card>
        <EmptyState icon={FileSearch} title="Application not found" description={`No application with reference ${id} exists in this session.`}
          action={<Button to="/admin/applications" icon={ArrowLeft} variant="outline">Back to applications</Button>} />
      </Card>
    )
  }
  return <Review key={app.id} app={app} db={db} />
}

function Review({ app, db }) {
  const toast = useToast()
  const row = joinApplication(db, app)
  const [tab, setTab] = useState('overview')
  const [decision, setDecision] = useState(null)
  const [deciding, setDeciding] = useState(false)
  const [emailOpen, setEmailOpen] = useState(false)
  const { live, track, finish, clear } = usePipelineLive()
  const running = live?.status === 'running'
  const threshold = db.agentConfig.integrity.riskThreshold
  const sc = app.pipeline?.scorecard
  const rec = effectiveRecommendation(sc)
  const student = db.users.find((u) => u.id === app.studentId) || { id: app.studentId, name: row.name, email: row.email }

  // Re-attach to a run started elsewhere in this tab (e.g. from the Applications list).
  useEffect(() => {
    if (app.pipeline?.status === 'running' && isRunning(app.id) && !live) track(app.id)
  }, [app.id, app.pipeline?.status, live, track])

  const runAll = async () => {
    track(app.id)
    setTab('ai')
    try {
      const res = await runPipeline(app.id)
      toast.success('Agent pipeline completed', `Recommendation: ${RECOMMENDATION[res.pipeline.scorecard.recommendation].label} (simulated)`)
    } catch (err) {
      toast.error('Pipeline failed', err.message)
    }
  }

  const rerunAgent = async (agentId) => {
    track(app.id)
    try {
      const res = await runSingleAgent(app.id, agentId)
      finish()
      toast.success('Agent re-run complete', res.summary)
    } catch (err) {
      clear()
      toast.error('Cannot run agent', err.message)
    }
  }

  const decide = async ({ remarks, sendEmail }) => {
    setDeciding(true)
    try {
      await setApplicationStatus(app.id, decision, { remarks, sendEmail })
      toast.success(`Application ${STATUS[decision].label.toLowerCase()}`, `${app.id} · ${row.name}`)
      if (sendEmail) toast.email('Templated email queued (simulated)', `To ${row.email}`)
      setDecision(null)
    } catch (err) {
      toast.error('Decision not saved', err.message)
    } finally {
      setDeciding(false)
    }
  }

  const tabs = [
    { value: 'overview', label: 'Overview' },
    { value: 'academic', label: 'Academic Records' },
    { value: 'documents', label: 'Documents', count: Object.values(app.form.documents || {}).filter(Boolean).length },
    { value: 'ai', label: 'AI Verification' },
    { value: 'remarks', label: 'Remarks', count: app.remarks.length },
    { value: 'history', label: 'History', count: app.history.length },
  ]

  return (
    <div className="space-y-6">
      <Link to="/admin/applications" className="no-print inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-ink-900"><ArrowLeft className="h-4 w-4" aria-hidden />All applications</Link>
      <Header app={app} row={row} running={running} onRun={runAll} onEmail={() => setEmailOpen(true)} db={db} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-5">
          <Tabs tabs={tabs} value={tab} onChange={setTab} className="no-print" />
          <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
            {tab === 'overview' && <Overview app={app} row={row} />}
            {tab === 'academic' && <Academic app={app} />}
            {tab === 'documents' && <DocumentGrid app={app} threshold={threshold} />}
            {tab === 'ai' && <AiVerification app={app} live={live} running={running} threshold={threshold} config={db.agentConfig} onRun={runAll} onRerun={rerunAgent} />}
            {tab === 'remarks' && <Remarks app={app} />}
            {tab === 'history' && <Timeline items={app.history} />}
          </motion.div>
        </div>
        <DecisionPanel app={app} rec={rec} sc={sc} disabled={running} onDecide={setDecision} onOpenAi={() => setTab('ai')} />
      </div>

      <DecisionModal key={decision || 'none'} open={Boolean(decision)} status={decision} onClose={() => setDecision(null)} loading={deciding} onConfirm={decide}
        subject={`${row.name} · ${app.id}`} recommendation={rec} defaultRemarks={decision ? suggestRemarks(app, decision) : ''} />
      <EmailComposeModal key={emailOpen ? 'open' : 'closed'} open={emailOpen} onClose={() => setEmailOpen(false)} recipient={student} app={app} />
    </div>
  )
}

function Header({ app, row, running, onRun, onEmail, db }) {
  const photo = app.form.documents?.photo
  const processed = Boolean(app.pipeline?.results)
  return (
    <Card className="card-pad">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div className="flex min-w-0 items-center gap-4">
          {photo ? <DocumentThumb doc={photo} docKey="photo" form={app.form} className="h-16 w-14 rounded-xl" /> : <Avatar name={row.name} size="lg" />}
          <div className="min-w-0">
            <p className="eyebrow">Application review</p>
            <h1 className="font-display text-2xl font-semibold text-ink-900">{row.name}</h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-ink-500">
              <span className="font-mono text-xs text-ink-700">{app.id}</span>
              <StatusBadge status={app.status} />
              <span>Submitted {formatDate(app.submittedAt)}</span>
              {row.program && <span>· {row.program.name}</span>}
            </div>
          </div>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <Button icon={processed ? RotateCw : Play} loading={running} onClick={onRun}>{running ? 'Agents running…' : processed ? 'Re-run AI Agents' : 'Run AI Agents'}</Button>
          <Button variant="outline" icon={Mail} onClick={onEmail}>Send Email</Button>
          <Button variant="outline" icon={Download} onClick={() => downloadApplicationPdf(app, db)}>Download PDF</Button>
          <Button variant="ghost" icon={Printer} onClick={() => window.print()}>Print</Button>
        </div>
      </div>
    </Card>
  )
}

function KvCard({ title, icon, items, children }) {
  return (
    <Card>
      <CardHeader title={title} icon={icon} />
      <div className="card-pad">
        {children}
        <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map(([label, value]) => <KeyValue key={label} label={label} value={value} />)}
        </dl>
      </div>
    </Card>
  )
}

function Overview({ app, row }) {
  const { personal: p = {}, contact: c = {}, guardian: g = {}, program: pr = {} } = app.form
  return (
    <div className="space-y-5">
      <KvCard title="Personal information" items={[
        ['Full name', p.fullName], ['Father name', p.fatherName], ['Mother name', p.motherName], ['Date of birth', formatDate(p.dob)],
        ['Gender', p.gender], ['CNIC / B-Form', p.cnic], ['Nationality', p.nationality], ['Religion', p.religion], ['Domicile', p.domicile], ['Marital status', p.maritalStatus],
      ]} />
      <KvCard title="Contact details" items={[
        ['Email', c.email], ['Mobile', c.mobile && `${c.countryCode || ''} ${c.mobile}`], ['Alternate mobile', c.altMobile], ['City', c.city], ['District', c.district],
        ['Province', c.province], ['Country', c.country], ['Postal code', c.postalCode], ['Permanent address', c.permanentAddress], ['Current address', c.sameAsPermanent ? 'Same as permanent' : c.currentAddress],
      ]} />
      <KvCard title="Guardian" items={[
        ['Name', g.name], ['Relationship', g.relationship], ['CNIC', g.cnic], ['Occupation', g.occupation], ['Phone', g.phone], ['Email', g.email],
        ['Monthly income', g.monthlyIncome && `PKR ${Number(g.monthlyIncome).toLocaleString('en-US')}`],
      ]} />
      <KvCard title="Programme selection" items={[
        ['Programme', row.program?.name], ['Department', row.department?.name], ['Faculty', pr.faculty], ['Campus', pr.campus], ['Degree level', pr.degreeLevel],
        ['Shift', pr.shift], ['Admission category', pr.category], ['Quota', pr.quota], ['Session', app.session],
        ['Other preferences', (pr.preferences || []).length ? `${pr.preferences.length} selected` : 'None'],
      ]} />
    </div>
  )
}

function Academic({ app }) {
  const a = app.form.academic || {}
  const rows = [
    { level: 'Matric / SSC', ...a.matric },
    { level: 'Intermediate / HSSC', ...a.inter },
    ...(a.additional || []).map((x, i) => ({ level: x.level || x.degree || x.title || `Additional ${i + 1}`, ...x })),
  ]
  const t = a.entryTest || {}
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader title="Academic qualifications" subtitle="As entered by the applicant" />
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead><tr><th>Level</th><th>Institute</th><th>Board</th><th>Roll no.</th><th>Year</th><th>Group</th><th className="text-right">Marks</th><th className="text-right">%</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.level}>
                  <td className="font-medium text-ink-800">{r.level}</td>
                  <td className="min-w-[12rem]">{r.institute || '—'}</td>
                  <td>{r.board || '—'}</td>
                  <td className="font-mono text-xs">{r.rollNo || '—'}</td>
                  <td>{r.year || '—'}</td>
                  <td>{r.group || '—'}</td>
                  <td className="text-right tabular-nums">{r.obtained ? `${r.obtained} / ${r.total}` : '—'}</td>
                  <td className="text-right font-semibold tabular-nums text-ink-900">{percentage(r.obtained, r.total) || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card>
        <CardHeader title="Entry test" />
        <div className="card-pad">
          {t.total ? (
            <dl className="grid gap-4 sm:grid-cols-5">
              <KeyValue label="Test" value={t.name} /><KeyValue label="Roll no." value={t.rollNo} /><KeyValue label="Date" value={formatDate(t.date)} />
              <KeyValue label="Marks" value={`${t.obtained} / ${t.total}`} /><KeyValue label="Percentage" value={`${percentage(t.obtained, t.total)}%`} />
            </dl>
          ) : <p className="text-sm text-ink-500">No entry test result provided.</p>}
        </div>
      </Card>
    </div>
  )
}

function AiVerification({ app, live, running, threshold, config, onRun, onRerun }) {
  const [overrideOpen, setOverrideOpen] = useState(false)
  const results = app.pipeline?.results
  const sc = app.pipeline?.scorecard
  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 rounded-xl border border-violet-100 bg-violet-50 px-4 py-3 text-sm text-violet-900" role="note">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <p><strong>Simulated AI results — not produced by real models.</strong> Outputs are deterministic simulations of the proposal’s agents. The final admission decision is always made by an authorised reviewer.</p>
      </div>
      {live && (
        <Card className="card-pad"><PipelineLivePanel live={live} title={running ? 'Agents processing this application' : 'Last live run'} /></Card>
      )}
      {!results && !live && (
        <Card>
          <EmptyState icon={Bot} title="Not processed yet" description="Run the four-agent pipeline to generate the Verification Scorecard for this application."
            action={<Button icon={Play} onClick={onRun}>Run AI Agents</Button>} />
        </Card>
      )}
      {sc && (
        <Card className="card-pad">
          <VerificationScorecard scorecard={sc} threshold={threshold}
            action={<Button size="sm" variant="outline" icon={UserCog} onClick={() => setOverrideOpen(true)}>Override</Button>} />
        </Card>
      )}
      {results && AGENTS.map((agent, i) => (
        <AgentResultCard key={agent.id} agent={agent} result={results[agent.id]} config={config[agent.id]} defaultOpen={i === 0}
          action={<div className="flex gap-2">
            <Button size="xs" variant="outline" icon={RotateCw} disabled={running} onClick={() => onRerun(agent.id)}>Re-run {agent.code}</Button>
            <Button size="xs" variant="ghost" to={`/admin/agents/${agent.id}`}>Agent settings</Button>
          </div>} />
      ))}
      <OverrideModal key={overrideOpen ? 'o' : 'c'} open={overrideOpen} onClose={() => setOverrideOpen(false)} app={app} />
    </div>
  )
}

function OverrideModal({ open, onClose, app }) {
  const toast = useToast()
  const current = effectiveRecommendation(app.pipeline?.scorecard)
  const [value, setValue] = useState(current || '')
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const save = () => {
    if (!reason.trim()) { setError('A reason is required for the audit trail.'); return }
    try {
      overrideRecommendation(app.id, value, reason.trim())
      toast.success('Recommendation overridden', `Now: ${RECOMMENDATION[value].label}`)
      onClose()
    } catch (err) {
      toast.error('Override failed', err.message)
    }
  }
  return (
    <Modal open={open} onClose={onClose} title="Override AI recommendation" description="Recorded in the application history with your name." icon={UserCog}
      footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button onClick={save} disabled={!value || value === current}>Save override</Button></>}>
      <div className="space-y-4">
        <Select label="New recommendation" required value={value} onChange={(e) => setValue(e.target.value)} placeholder={null}
          options={Object.entries(RECOMMENDATION).map(([k, r]) => ({ value: k, label: r.label }))} />
        <Textarea label="Reason" required rows={3} value={reason} onChange={(e) => { setReason(e.target.value); setError('') }} error={error}
          placeholder="e.g. Board record confirms marks; ELA artefact caused by low-quality scan" />
      </div>
    </Modal>
  )
}

function DecisionPanel({ app, rec, sc, disabled, onDecide, onOpenAi }) {
  return (
    <aside className="no-print lg:sticky lg:top-20">
      <Card>
        <CardHeader title="Admission decision" icon={Gavel} subtitle="Human-in-the-Loop review" />
        <div className="space-y-4 p-5">
          <div className="rounded-xl bg-ivory-50 p-3.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">AI recommendation</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <RecommendationBadge value={rec} />
              {sc && <span className="text-xs text-ink-500">{Math.round((sc.confidence || 0) * 100)}% confidence</span>}
            </div>
            {sc?.reasons?.[0] && <p className="mt-2 text-xs text-ink-600">{sc.reasons[0]}</p>}
            <button type="button" onClick={onOpenAi} className="mt-2 text-xs font-semibold text-brand-2 hover:underline">View scorecard</button>
          </div>
          {app.decision && (
            <div className="rounded-xl border border-ink-100 p-3.5 text-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">Current decision</p>
              <div className="mt-1.5"><StatusBadge status={app.decision.status} /></div>
              <p className="mt-1.5 text-xs text-ink-500">by {app.decision.by} · {timeAgo(app.decision.at)}</p>
              {app.decision.overrode && <Badge tone="orange" className="mt-1.5">AI recommendation overridden</Badge>}
            </div>
          )}
          <div className="grid gap-2">
            {Object.entries(DECISIONS).map(([status, d]) => (
              <Button key={status} variant={d.variant} icon={d.icon} disabled={disabled || app.status === status} onClick={() => onDecide(status)} className="w-full justify-start">
                {d.label}
              </Button>
            ))}
          </div>
          <p className="text-xs text-ink-400">{disabled ? 'Decisions are locked while agents are running.' : 'Each decision is logged with your name and can notify the applicant.'}</p>
        </div>
      </Card>
    </aside>
  )
}

function Remarks({ app }) {
  const toast = useToast()
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const save = async () => {
    setSaving(true)
    try {
      await addRemark(app.id, text.trim())
      setText('')
      toast.success('Remark added')
    } catch (err) {
      toast.error('Could not add remark', err.message)
    } finally {
      setSaving(false)
    }
  }
  return (
    <Card>
      <CardHeader title="Administrative remarks" icon={MessageSquare} subtitle="Internal notes; decision remarks are also shared with the applicant." />
      <div className="space-y-5 p-5">
        <div className="space-y-2">
          <Textarea label="New remark" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Called applicant to confirm entry test roll number" />
          <div className="flex justify-end"><Button size="sm" loading={saving} disabled={!text.trim()} onClick={save}>Add remark</Button></div>
        </div>
        {app.remarks.length === 0 ? <p className="text-sm text-ink-500">No remarks yet.</p> : (
          <ul className="space-y-3">
            {[...app.remarks].reverse().map((r) => (
              <li key={`${r.at}-${r.text}`} className="flex gap-3">
                <Avatar name={r.by} size="sm" />
                <div className="min-w-0 flex-1 rounded-xl bg-ivory-50 px-3.5 py-2.5">
                  <p className="text-xs text-ink-500"><span className="font-semibold text-ink-800">{r.by}</span> · {formatDateTime(r.at)}</p>
                  <p className="mt-0.5 whitespace-pre-line text-sm text-ink-700">{r.text}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  )
}

function Timeline({ items }) {
  return (
    <Card>
      <CardHeader title="Application history" icon={History} subtitle="Complete audit trail, newest first" />
      <ol className="relative space-y-5 p-5 pl-9">
        <span className="absolute bottom-6 left-[1.4rem] top-6 w-px bg-ink-100" aria-hidden />
        {[...items].reverse().map((h, i) => (
          <motion.li key={`${h.at}-${i}`} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 10) * 0.03 }} className="relative">
            <span className="absolute -left-[1.15rem] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-gold-500 ring-2 ring-gold-100" aria-hidden />
            <p className="text-sm font-medium text-ink-800">{h.action}</p>
            <p className="text-xs text-ink-500">{h.actor} · {formatDateTime(h.at)}</p>
            {h.note && <p className="mt-1 rounded-lg bg-ivory-50 px-3 py-1.5 text-xs text-ink-600">{h.note}</p>}
          </motion.li>
        ))}
      </ol>
    </Card>
  )
}
