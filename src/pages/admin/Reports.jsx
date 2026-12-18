import { useMemo, useState } from 'react'
import { BadgeCheck, Download, FolderKanban, Handshake, MailCheck, Printer } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Card, PageHeader, SimulatedTag, StatCard } from '../../components/ui/Display'
import { Input } from '../../components/ui/Field'
import { exportCsv } from '../../components/modules/common'
import { ChartCard, DonutChart, HBarChart, StackedAgreementChart, TimelineChart, VBarChart } from '../../components/modules/reports/Charts'
import { buildReport, foldOther, inRange, OUTCOME, reportRows } from '../../components/modules/reports/reportData'
import { useDb } from '../../store/db'

const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10)
const PRESETS = [['7 days', 7], ['30 days', 30], ['90 days', 90], ['All time', null]]

export default function Reports() {
  const db = useDb()
  const [range, setRange] = useState({ from: '', to: '' })
  const [preset, setPreset] = useState('All time')
  const apps = useMemo(() => inRange(db.applications, range.from, range.to), [db.applications, range])
  const r = useMemo(() => buildReport(db, apps), [db, apps])

  const choosePreset = (label, days) => {
    setPreset(label)
    setRange({ from: days ? daysAgo(days) : '', to: '' })
  }
  const setDate = (k) => (e) => { setPreset(''); setRange({ ...range, [k]: e.target.value }) }
  const download = () => exportCsv(`admissions-report-${new Date().toISOString().slice(0, 10)}.csv`, reportRows(r), [
    { label: 'Section', value: (x) => x.section }, { label: 'Metric', value: (x) => x.metric }, { label: 'Value', value: (x) => x.value },
  ])

  return (
    <div>
      <PageHeader eyebrow="Insights" title="Reports & Analytics" subtitle={`Admissions performance for ${db.university.session}. Agent figures come from simulated pipeline runs.`}
        actions={<div className="no-print flex gap-2"><Button variant="outline" icon={Printer} onClick={() => window.print()}>Print</Button><Button icon={Download} onClick={download}>Export CSV</Button></div>} />

      <Card className="no-print mb-6 flex flex-wrap items-end gap-3 p-4">
        <fieldset className="flex flex-wrap gap-1 rounded-xl bg-ink-50 p-1">
          <legend className="sr-only">Date range presets</legend>
          {PRESETS.map(([label, days]) => (
            <button key={label} type="button" onClick={() => choosePreset(label, days)} aria-pressed={preset === label}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${preset === label ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-800'}`}>{label}</button>
          ))}
        </fieldset>
        <Input label="From" type="date" value={range.from} max={range.to || undefined} onChange={setDate('from')} className="w-40" />
        <Input label="To" type="date" value={range.to} min={range.from || undefined} onChange={setDate('to')} className="w-40" />
        <p className="ml-auto text-xs text-ink-400">{r.total} applications in range</p>
      </Card>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Applications" value={r.total} icon={FolderKanban} />
        <StatCard label="Approval rate" value={r.approvalRate} decimals={1} suffix="%" icon={BadgeCheck} tone="emerald" sub={`${r.decided} final decisions`} />
        <StatCard label="AI–human agreement" value={r.agreementRate} decimals={1} suffix="%" icon={Handshake} tone="violet" sub={`${r.overrides} override(s) of ${r.reviewed}`} />
        <StatCard label="Email delivery" value={r.deliveryRate} decimals={1} suffix="%" icon={MailCheck} tone="gold" sub="simulated SMTP" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard className="lg:col-span-2" title="Applications over time" subtitle="Submissions per day" rows={r.timeline.map((t) => ({ name: t.day, value: t.value }))} columns={['Date', 'Applications']}>
          <TimelineChart data={r.timeline} />
        </ChartCard>
        <ChartCard title="By status" subtitle="Current application status" rows={r.byStatus}><DonutChart data={foldOther(r.byStatus)} /></ChartCard>
        <ChartCard title="By department" rows={r.byDepartment} columns={['Department', 'Applications']}><VBarChart data={r.byDepartment} /></ChartCard>
        <ChartCard title="By programme" rows={r.byProgram} columns={['Programme', 'Applications']} height={Math.max(220, r.byProgram.length * 28)}><HBarChart data={r.byProgram} /></ChartCard>
        <ChartCard title="Average merit aggregate" subtitle="Computed by Agent 4 (simulated)" rows={r.meritByProgram} columns={['Programme', 'Average %', 'Applicants']} height={Math.max(220, r.meritByProgram.length * 28)}>
          <HBarChart data={r.meritByProgram} name="Average aggregate" suffix="%" color="#00b894" />
        </ChartCard>
        <ChartCard title="Gender split" rows={r.gender} columns={['Gender', 'Applications']}><DonutChart data={r.gender} /></ChartCard>
        <ChartCard title="District distribution" subtitle="Top districts; the rest grouped as Other" rows={r.districts} columns={['District', 'Applications']}><HBarChart data={r.districts} /></ChartCard>
        <ChartCard title={<span className="flex items-center gap-2">Agent pipeline outcomes <SimulatedTag /></span>} subtitle="Verification Scorecard recommendations" rows={r.outcomes.map(({ name, value }) => ({ name, value }))} columns={['Recommendation', 'Applications']}>
          <VBarChart data={r.outcomes} name="Recommendations" colors={r.outcomes.map((o) => OUTCOME[o.key])} />
        </ChartCard>
        <ChartCard title="AI recommendation vs human decision" subtitle="Each bar is an AI recommendation, split by the final human decision" rows={r.agreement} columns={['AI recommendation', 'Approved', 'Rejected', 'Other']}>
          <StackedAgreementChart data={r.agreement} colors={OUTCOME} />
        </ChartCard>
        <ChartCard title="Email delivery" subtitle="Outbox status across all emails" rows={r.emailStatus} columns={['Status', 'Emails']}><DonutChart data={r.emailStatus} /></ChartCard>
      </div>
    </div>
  )
}
