import { useState } from 'react'
import { AlertTriangle, Database, Download, FileJson, HardDrive, RotateCcw, Save, Server, Settings, ShieldAlert } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader, PageHeader, SimulatedTag } from '../../components/ui/Display'
import { Input, Select, Toggle } from '../../components/ui/Field'
import { ConfirmDialog, useToast } from '../../components/ui/Overlay'
import { useRunner } from '../../components/modules/common'
import { BACKEND_ENDPOINTS, exportApplicationsCsv, exportDatabaseJson, exportUsersCsv, storageUsage } from '../../components/modules/settings/settingsData'
import { saveSettings } from '../../services/adminService'
import { EMAIL_RE } from '../../lib/validators'
import { getDb, resetDb, useDb } from '../../store/db'
import { formatBytes } from '../../lib/utils'

const LIMITATIONS = [
  ['Authentication', 'Accounts, salted password hashes and sessions live in browser storage. Anyone with access to the browser can read or alter them — not a security boundary.'],
  ['AI agents', 'The four agents produce deterministic simulated results; no OCR, image forensics or LLM runs in the browser.'],
  ['RAG retrieval', 'A hashed bag-of-words vector stands in for all-MiniLM-L6-v2 embeddings; cosine ranking is real.'],
  ['Email', 'Emails are written to an outbox and the student inbox; nothing leaves the browser.'],
  ['Storage', 'All data is kept in localStorage (about 5 MB). Large uploaded images may not persist when storage is full.'],
]

function GeneralSettings() {
  const settings = useDb((db) => db.settings)
  const [s, setS] = useState(settings)
  const [error, setError] = useState('')
  const { busy, run } = useRunner()
  const dirty = JSON.stringify(s) !== JSON.stringify(settings)
  const save = () => {
    if (!EMAIL_RE.test(s.sender)) return setError('Enter a valid sender email address')
    setError('')
    return run('save', () => saveSettings(s), 'Settings saved')
  }
  return (
    <Card>
      <CardHeader icon={Settings} title="General settings" action={<Button size="sm" icon={Save} disabled={!dirty} loading={busy === 'save'} onClick={save}>Save</Button>} />
      <div className="card-pad space-y-5">
        <Toggle label="Run agent pipeline automatically" description="Queue each submitted application for Agents 1–4 without manual start." checked={s.autoRunPipeline} onChange={(autoRunPipeline) => setS({ ...s, autoRunPipeline })} />
        <Toggle label="Simulate email delivery failures" description="Randomly fail some deliveries to demonstrate the retry workflow." checked={s.simulateEmailFailures} onChange={(simulateEmailFailures) => setS({ ...s, simulateEmailFailures })} />
        <div className={s.simulateEmailFailures ? '' : 'opacity-50'}>
          <label htmlFor="fail-rate" className="label flex justify-between"><span>Email failure rate</span><span className="font-semibold text-ink-900">{Math.round(s.emailFailureRate * 100)}%</span></label>
          <input id="fail-rate" type="range" min={0} max={0.5} step={0.01} value={s.emailFailureRate} disabled={!s.simulateEmailFailures} onChange={(e) => setS({ ...s, emailFailureRate: Number(e.target.value) })} className="w-full accent-[rgb(var(--brand-2))]" />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Input label="Max email retries" type="number" min={0} max={10} value={s.maxRetries} onChange={(e) => setS({ ...s, maxRetries: Math.max(0, Math.min(10, Number(e.target.value) || 0)) })} />
          <Select label="Rows per page" placeholder={null} options={[10, 20, 50].map((n) => ({ value: n, label: String(n) }))} value={s.pageSize} onChange={(e) => setS({ ...s, pageSize: Number(e.target.value) })} />
          <Input label="Sender address" type="email" value={s.sender} onChange={(e) => setS({ ...s, sender: e.target.value })} error={error} />
        </div>
      </div>
    </Card>
  )
}

export default function SettingsPage() {
  const toast = useToast()
  const [resetOpen, setResetOpen] = useState(false)
  const [confirmText, setConfirmText] = useState('')
  const [usage, setUsage] = useState(storageUsage)
  const [generation, setGeneration] = useState(0)
  const exportWith = (fn, label) => { fn(getDb()); toast.success(`${label} downloaded`) }

  return (
    <div>
      <PageHeader eyebrow="Administration" title="Settings" subtitle="Portal behaviour, data export and demonstration controls." />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <GeneralSettings key={generation} />
          <Card>
            <CardHeader icon={Download} title="Data export" subtitle="Password hashes, salts and one-time codes are never exported." />
            <div className="card-pad grid gap-2 sm:grid-cols-3">
              <Button variant="outline" icon={FileJson} onClick={() => exportWith(exportDatabaseJson, 'Database JSON')}>Database (JSON)</Button>
              <Button variant="outline" icon={Download} onClick={() => exportWith(exportApplicationsCsv, 'Applications CSV')}>Applications CSV</Button>
              <Button variant="outline" icon={Download} onClick={() => exportWith(exportUsersCsv, 'Users CSV')}>Users CSV</Button>
            </div>
          </Card>
          <Card className="border-red-100">
            <CardHeader icon={ShieldAlert} title="Demonstration data" subtitle="Restore the seeded university, catalogue, applicants and accounts." />
            <div className="card-pad flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-sm text-ink-500"><HardDrive className="h-4 w-4" />Using about <strong className="text-ink-800">{formatBytes(usage)}</strong> of browser storage</p>
              <Button variant="danger" icon={RotateCcw} onClick={() => { setConfirmText(''); setResetOpen(true) }}>Reset demonstration data</Button>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader icon={AlertTriangle} title="Frontend-only limitations" action={<SimulatedTag />} />
            <dl className="divide-y divide-ink-50">
              {LIMITATIONS.map(([k, v]) => <div key={k} className="px-5 py-3 sm:px-6"><dt className="text-sm font-semibold text-ink-800">{k}</dt><dd className="mt-0.5 text-sm text-ink-500">{v}</dd></div>)}
            </dl>
          </Card>
          <Card>
            <CardHeader icon={Server} title="Backend integration notes" subtitle="Each frontend service maps 1:1 to a future FastAPI endpoint backed by SQLite." />
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead><tr><th>Endpoint</th><th>Simulated today by</th></tr></thead>
                <tbody>{BACKEND_ENDPOINTS.map(([e, s]) => <tr key={e}><td className="font-mono text-xs text-ink-800">{e}</td><td className="text-xs">{s}</td></tr>)}</tbody>
              </table>
            </div>
            <p className="flex items-center gap-1.5 px-5 py-3 text-xs text-ink-400 sm:px-6"><Database className="h-3.5 w-3.5" />Swapping storage for REST only touches src/services/*.</p>
          </Card>
        </div>
      </div>

      <ConfirmDialog open={resetOpen} onClose={() => setResetOpen(false)} title="Reset all demonstration data?" confirmLabel="Reset everything"
        message="Every application, email, rule edit, branding change and account created during this demo will be permanently replaced with the original seed data. This cannot be undone."
        onConfirm={() => {
          if (confirmText !== 'RESET') return toast.error('Type RESET to confirm')
          resetDb()
          setResetOpen(false)
          setUsage(storageUsage())
          setGeneration((g) => g + 1)
          toast.success('Demonstration data restored', 'Sign in again if your account was created during the demo')
        }}>
        <Input className="mt-4" label="Type RESET to confirm" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoComplete="off" />
      </ConfirmDialog>
    </div>
  )
}
