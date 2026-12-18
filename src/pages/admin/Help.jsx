import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, BookOpen, CheckCircle2, Circle, Info, Keyboard, LifeBuoy, Send } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader, EmptyState, KeyValue, PageHeader, ProgressBar } from '../../components/ui/Display'
import { Input, Select, Textarea } from '../../components/ui/Field'
import { SearchInput } from '../../components/ui/Inputs'
import { Accordion, useToast } from '../../components/ui/Overlay'
import { FilterSelect } from '../../components/modules/common'
import { GUIDES, SHORTCUTS, WALKTHROUGH } from '../../components/modules/help/helpContent'
import { storageUsage } from '../../components/modules/settings/settingsData'
import { APP_NAME } from '../../config/constants'
import { simulateNetwork } from '../../services/core'
import { useDb } from '../../store/db'
import { useSession } from '../../store/session'
import { cn, formatBytes } from '../../lib/utils'

const CHECKLIST_KEY = 'agentadmit:help-walkthrough'
const readChecklist = () => {
  try { return JSON.parse(localStorage.getItem(CHECKLIST_KEY)) || [] } catch { return [] }
}

function Walkthrough() {
  const [done, setDone] = useState(readChecklist)
  const toggle = (i) => {
    const next = done.includes(i) ? done.filter((x) => x !== i) : [...done, i]
    setDone(next)
    localStorage.setItem(CHECKLIST_KEY, JSON.stringify(next))
  }
  return (
    <Card>
      <CardHeader icon={CheckCircle2} title="Demo walkthrough" subtitle={`End-to-end flow · ${done.length} of ${WALKTHROUGH.length} steps checked`}
        action={done.length > 0 && <Button size="xs" variant="ghost" onClick={() => { setDone([]); localStorage.removeItem(CHECKLIST_KEY) }}>Reset</Button>} />
      <div className="px-5 pt-4 sm:px-6"><ProgressBar value={(done.length / WALKTHROUGH.length) * 100} label="Walkthrough progress" /></div>
      <ol className="p-3">
        {WALKTHROUGH.map(([label, to], i) => {
          const checked = done.includes(i)
          return (
            <li key={label} className="flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-ivory-50">
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                <input type="checkbox" checked={checked} onChange={() => toggle(i)} className="peer sr-only" />
                {checked ? <CheckCircle2 className="h-5 w-5 shrink-0 rounded-full text-emerald-600 peer-focus-visible:ring-2 peer-focus-visible:ring-gold-500" /> : <Circle className="h-5 w-5 shrink-0 rounded-full text-ink-200 peer-focus-visible:ring-2 peer-focus-visible:ring-gold-500" />}
                <span className="w-6 shrink-0 text-xs font-semibold text-ink-400">{i + 1}.</span>
                <span className={cn('text-sm', checked ? 'text-ink-400 line-through' : 'text-ink-800')}>{label}</span>
              </label>
              <Link to={to} className="shrink-0 rounded-lg p-1.5 text-ink-400 hover:bg-white hover:text-brand-2" aria-label={`Open page for step ${i + 1}`}><ArrowUpRight className="h-4 w-4" /></Link>
            </li>
          )
        })}
      </ol>
    </Card>
  )
}

function ContactForm() {
  const { user } = useSession()
  const toast = useToast()
  const [f, setF] = useState({ topic: 'Technical issue', subject: '', message: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    const err = {}
    if (!f.subject.trim()) err.subject = 'Subject is required'
    if (f.message.trim().length < 15) err.message = 'Describe the issue in at least 15 characters'
    setErrors(err)
    if (Object.keys(err).length) return
    setBusy(true)
    await simulateNetwork(500, 900)
    setBusy(false)
    setF({ ...f, subject: '', message: '' })
    toast.success('Support request submitted (simulated)', `Ticket SUP-${Math.floor(1000 + Math.random() * 9000)} · a reply would go to ${user?.email}`)
  }
  return (
    <Card>
      <CardHeader icon={LifeBuoy} title="Contact support" subtitle="Simulated — no message leaves the browser." />
      <form className="card-pad space-y-4" onSubmit={submit}>
        <Select label="Topic" placeholder={null} options={['Technical issue', 'AI agent results', 'Account & access', 'Feature request']} value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })} />
        <Input label="Subject" required value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} error={errors.subject} />
        <Textarea label="Message" required rows={4} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} error={errors.message} />
        <div className="flex justify-end"><Button type="submit" icon={Send} loading={busy}>Submit request</Button></div>
      </form>
    </Card>
  )
}

export default function Help() {
  const counts = useDb((db) => ({ apps: db.applications.length, users: db.users.length, rules: db.rules.length, version: db.version }))
  const [q, setQ] = useState('')
  const [module, setModule] = useState('')
  const [usage] = useState(storageUsage)
  const term = q.trim().toLowerCase()
  const guides = GUIDES.filter((g) => (!module || g.module === module) && (!term || `${g.q} ${g.a} ${g.module}`.toLowerCase().includes(term)))

  return (
    <div>
      <PageHeader eyebrow="Administration" title="Help & Support" subtitle="Guides for every module, a demonstration checklist and support contact." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card>
            <CardHeader icon={BookOpen} title="Guides & FAQ" />
            <div className="flex flex-wrap gap-2 border-b border-ink-100 p-3">
              <SearchInput value={q} onChange={setQ} placeholder="Search help…" className="min-w-[12rem] flex-1" />
              <FilterSelect label="Module" allLabel="All modules" value={module} onChange={setModule} options={[...new Set(GUIDES.map((g) => g.module))]} />
            </div>
            <div className="p-4">
              {guides.length ? <Accordion key={`${term}-${module}`} items={guides.map((g) => ({ q: g.q, a: `${g.module} · ${g.a}` }))} /> : <EmptyState title="No help articles match" description="Try another keyword or contact support." />}
            </div>
          </Card>
          <Walkthrough />
        </div>
        <div className="space-y-6">
          <Card>
            <CardHeader icon={Keyboard} title="Keyboard tips" />
            <dl className="divide-y divide-ink-50">
              {SHORTCUTS.map(([k, v]) => (
                <div key={k} className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 sm:px-6">
                  <dt><kbd className="rounded-md border border-ink-200 bg-ink-50 px-1.5 py-0.5 font-mono text-xs text-ink-700">{k}</kbd></dt>
                  <dd className="text-xs text-ink-500">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
          <ContactForm />
          <Card>
            <CardHeader icon={Info} title="System information" />
            <dl className="card-pad grid grid-cols-2 gap-4">
              <KeyValue label="Application" value={`${APP_NAME} frontend`} />
              <KeyValue label="Version" value={`1.0.0 · data schema v${counts.version}`} />
              <KeyValue label="Mode" value="Frontend-only (simulated backend)" />
              <KeyValue label="Storage used" value={`${formatBytes(usage)} of ~5 MB`} />
              <KeyValue label="Applications" value={String(counts.apps)} />
              <KeyValue label="Users / rules" value={`${counts.users} / ${counts.rules}`} />
            </dl>
          </Card>
        </div>
      </div>
    </div>
  )
}
