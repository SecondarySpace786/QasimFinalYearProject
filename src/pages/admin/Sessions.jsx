import { useState } from 'react'
import { CalendarRange, Pencil, Plus, Power, Trash2 } from 'lucide-react'
import { Button, IconButton } from '../../components/ui/Button'
import { Badge, Card, EmptyState, PageHeader, SkeletonRows } from '../../components/ui/Display'
import { Input, Select } from '../../components/ui/Field'
import { ConfirmDialog, Modal } from '../../components/ui/Overlay'
import { Notice, useRunner, useSimulatedLoad } from '../../components/modules/common'
import { activateSession, deleteSession, saveSession } from '../../services/adminService'
import { useDb } from '../../store/db'
import { formatDate } from '../../lib/utils'

const TONE = { active: 'emerald', upcoming: 'royal', closed: 'neutral' }
const EMPTY = { name: '', academicYear: '', opens: '', closes: '', status: 'upcoming' }

function SessionModal({ session, onClose }) {
  const sessions = useDb((db) => db.sessions)
  const [s, setS] = useState(session ? { ...session } : EMPTY)
  const [errors, setErrors] = useState({})
  const { busy, run } = useRunner()
  const set = (k) => (e) => setS({ ...s, [k]: e.target.value })

  const submit = async () => {
    const e = {}
    if (!s.name.trim()) e.name = 'Session name is required'
    else if (sessions.some((x) => x.name.toLowerCase() === s.name.trim().toLowerCase() && x.id !== s.id)) e.name = 'A session with this name exists'
    if (!/^\d{4}\s*[–-]\s*\d{4}$/.test(s.academicYear.trim())) e.academicYear = 'Use the format 2027–2028'
    if (!s.opens) e.opens = 'Opening date is required'
    if (!s.closes) e.closes = 'Closing date is required'
    else if (s.opens && s.closes <= s.opens) e.closes = 'Closing date must be after the opening date'
    setErrors(e)
    if (Object.keys(e).length) return
    const { ok } = await run('save', () => saveSession({ ...s, name: s.name.trim(), academicYear: s.academicYear.trim().replace('-', '–') }), session ? 'Session updated' : 'Session created')
    if (ok) onClose()
  }

  return (
    <Modal open onClose={onClose} icon={CalendarRange} title={session ? `Edit ${session.name}` : 'New admission session'}
      footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button loading={busy === 'save'} onClick={submit}>Save session</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Session name" required value={s.name} onChange={set('name')} error={errors.name} placeholder="e.g. Spring 2028" />
        <Input label="Academic year" required value={s.academicYear} onChange={set('academicYear')} error={errors.academicYear} placeholder="2027–2028" />
        <Input label="Applications open" type="date" required value={s.opens} onChange={set('opens')} error={errors.opens} />
        <Input label="Applications close" type="date" required value={s.closes} min={s.opens || undefined} onChange={set('closes')} error={errors.closes} />
        {s.status !== 'active' && <Select label="Status" placeholder={null} options={[{ value: 'upcoming', label: 'Upcoming' }, { value: 'closed', label: 'Closed' }]} value={s.status} onChange={set('status')} />}
      </div>
      {s.status === 'active' && <p className="hint mt-3">This is the active session; saving does not change the university’s published dates until you re-activate it.</p>}
    </Modal>
  )
}

export default function Sessions() {
  const sessions = useDb((db) => db.sessions)
  const appCounts = useDb((db) => db.applications.reduce((m, a) => ({ ...m, [a.session]: (m[a.session] || 0) + 1 }), {}))
  const loading = useSimulatedLoad()
  const { busy, run } = useRunner()
  const [editing, setEditing] = useState(null)
  const [activate, setActivate] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const sorted = [...sessions].sort((a, b) => (b.opens || '').localeCompare(a.opens || ''))

  return (
    <div>
      <PageHeader eyebrow="Catalogue" title="Admission Sessions" subtitle="Plan intake cycles. Activating a session publishes its dates across the portal."
        actions={<Button icon={Plus} onClick={() => setEditing({ session: null })}>New session</Button>} />
      <Notice icon={CalendarRange} tone="royal" className="mb-5">Only one session is active at a time. Activating a session updates the university’s session name, academic year, and opening/closing dates used by the landing page countdown, deadline emails and Agent 4’s age checks.</Notice>

      <Card className="overflow-x-auto">
        {loading ? <SkeletonRows rows={3} /> : sorted.length === 0 ? (
          <EmptyState icon={CalendarRange} title="No sessions yet" action={<Button size="sm" icon={Plus} onClick={() => setEditing({ session: null })}>New session</Button>} />
        ) : (
          <table className="table-base">
            <thead><tr><th>Session</th><th>Academic year</th><th>Opens</th><th>Closes</th><th>Applications</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {sorted.map((s) => (
                <tr key={s.id}>
                  <td className="font-semibold text-ink-900">{s.name}</td>
                  <td>{s.academicYear}</td>
                  <td>{formatDate(s.opens)}</td>
                  <td>{formatDate(s.closes)}</td>
                  <td>{appCounts[s.name] || 0}</td>
                  <td><Badge tone={TONE[s.status] || 'neutral'} dot pulse={s.status === 'active'}>{s.status[0].toUpperCase() + s.status.slice(1)}</Badge></td>
                  <td>
                    <div className="flex items-center justify-end gap-1">
                      {s.status !== 'active' && <Button size="xs" variant="outline" icon={Power} onClick={() => setActivate(s)}>Activate</Button>}
                      <IconButton icon={Pencil} label={`Edit ${s.name}`} onClick={() => setEditing({ session: s })} />
                      {s.status !== 'active' && <IconButton icon={Trash2} label={`Delete ${s.name}`} onClick={() => setConfirm(s)} className="hover:text-red-600" />}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {editing && <SessionModal key={editing.session?.id || 'new'} session={editing.session} onClose={() => setEditing(null)} />}
      <ConfirmDialog open={Boolean(activate)} onClose={() => setActivate(null)} tone="gold" confirmLabel="Activate session" loading={busy === 'act'} title={`Activate ${activate?.name}?`}
        message={`The current active session will be closed and the portal will show ${activate?.name} (${formatDate(activate?.opens)} – ${formatDate(activate?.closes)}).`}
        onConfirm={async () => { await run('act', () => activateSession(activate.id), `${activate.name} is now active`); setActivate(null) }} />
      <ConfirmDialog open={Boolean(confirm)} onClose={() => setConfirm(null)} title={`Delete ${confirm?.name}?`} confirmLabel="Delete session" loading={busy === 'del'}
        message="The session is removed from planning. Existing applications keep their session label."
        onConfirm={async () => { await run('del', () => deleteSession(confirm.id), 'Session deleted'); setConfirm(null) }} />
    </div>
  )
}
