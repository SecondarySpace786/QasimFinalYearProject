import { useState } from 'react'
import { Plus, Save, ShieldCheck, Trash2 } from 'lucide-react'
import { Button, IconButton } from '../../ui/Button'
import { Card, CardHeader } from '../../ui/Display'
import { Input } from '../../ui/Field'
import { ConfirmDialog, Modal } from '../../ui/Overlay'
import { PERMISSIONS } from '../../../config/constants'
import { deleteRole, saveRole } from '../../../services/adminService'
import { useDb } from '../../../store/db'
import { useRunner } from '../common'

export const PERMISSION_LABELS = {
  'applications.view': 'View applications', 'applications.decide': 'Decide applications', 'agents.run': 'Run AI agents',
  'agents.configure': 'Configure agents', 'rag.manage': 'Manage RAG rules', 'catalog.manage': 'Manage catalogue',
  'email.send': 'Send emails', 'branding.manage': 'Manage branding', 'users.manage': 'Manage users & roles', 'reports.view': 'View reports',
}

function NewRoleModal({ onClose }) {
  const roles = useDb((db) => db.roles)
  const [r, setR] = useState({ name: '', description: '', permissions: ['applications.view'] })
  const [error, setError] = useState('')
  const { busy, run } = useRunner()
  const submit = async () => {
    if (!r.name.trim()) return setError('Role name is required')
    if (roles.some((x) => x.name.toLowerCase() === r.name.trim().toLowerCase())) return setError('A role with this name exists')
    const { ok } = await run('save', () => saveRole({ ...r, name: r.name.trim() }), 'Role created')
    if (ok) onClose()
  }
  return (
    <Modal open onClose={onClose} icon={ShieldCheck} title="Create role" footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button loading={busy === 'save'} onClick={submit}>Create role</Button></>}>
      <div className="space-y-4">
        <Input label="Role name" required value={r.name} onChange={(e) => { setR({ ...r, name: e.target.value }); setError('') }} error={error} placeholder="e.g. Merit Committee Member" />
        <Input label="Description" value={r.description} onChange={(e) => setR({ ...r, description: e.target.value })} />
        <p className="hint">Starts with “View applications”; set the rest in the permission matrix.</p>
      </div>
    </Modal>
  )
}

/** Roles × permissions grid; edits are kept locally until “Save changes”. */
export function RolesMatrix() {
  const roles = useDb((db) => db.roles)
  const users = useDb((db) => db.users)
  const [edits, setEdits] = useState({})
  const [creating, setCreating] = useState(false)
  const [confirm, setConfirm] = useState(null)
  const { busy, run } = useRunner()

  const perms = (role) => edits[role.id] || role.permissions
  const toggle = (role, p) => {
    const cur = perms(role)
    setEdits({ ...edits, [role.id]: cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p] })
  }
  const dirty = Object.keys(edits)
  const save = async () => {
    const { ok } = await run('save', async () => { for (const id of dirty) await saveRole({ ...roles.find((r) => r.id === id), permissions: edits[id] }) }, `Saved permissions for ${dirty.length} role(s)`)
    if (ok) setEdits({})
  }

  return (
    <Card>
      <CardHeader icon={ShieldCheck} title="Roles & permissions" subtitle="Tick a box to grant a permission to every administrator with that role."
        action={<div className="flex gap-2">
          {dirty.length > 0 && <Button size="sm" variant="ghost" onClick={() => setEdits({})}>Discard</Button>}
          <Button size="sm" variant="outline" icon={Plus} onClick={() => setCreating(true)}>New role</Button>
          <Button size="sm" icon={Save} disabled={!dirty.length} loading={busy === 'save'} onClick={save}>Save changes</Button>
        </div>} />
      <div className="overflow-x-auto">
        <table className="table-base">
          <thead>
            <tr>
              <th className="sticky left-0 bg-ink-50">Permission</th>
              {roles.map((r) => (
                <th key={r.id} className="min-w-[9rem] text-center normal-case tracking-normal">
                  <span className="block text-ink-800">{r.name}</span>
                  <span className="text-[11px] font-normal text-ink-400">{users.filter((u) => u.roleId === r.id).length} user(s)</span>
                  {r.id !== 'role_super' && <IconButton icon={Trash2} label={`Delete role ${r.name}`} onClick={() => setConfirm(r)} className="mx-auto h-7 w-7 hover:text-red-600" />}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PERMISSIONS.map((p) => (
              <tr key={p}>
                <td className="sticky left-0 bg-white"><span className="font-medium text-ink-800">{PERMISSION_LABELS[p] || p}</span><code className="block text-[11px] text-ink-400">{p}</code></td>
                {roles.map((r) => (
                  <td key={r.id} className="text-center">
                    <input type="checkbox" checked={perms(r).includes(p)} disabled={r.id === 'role_super'} onChange={() => toggle(r, p)}
                      aria-label={`${PERMISSION_LABELS[p]} for ${r.name}`} className="h-[18px] w-[18px] rounded-md border-ink-300 text-brand-2 focus:ring-brand-2/30 disabled:opacity-60" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="px-5 py-3 text-xs text-ink-400 sm:px-6">The Super Administrator role always holds every permission so the portal can never be locked out.</p>
      {creating && <NewRoleModal onClose={() => setCreating(false)} />}
      <ConfirmDialog open={Boolean(confirm)} onClose={() => setConfirm(null)} title={`Delete role “${confirm?.name}”?`} confirmLabel="Delete role" loading={busy === 'del'}
        message="Roles still assigned to administrators cannot be deleted; reassign them first."
        onConfirm={async () => { await run('del', () => deleteRole(confirm.id), 'Role deleted'); setConfirm(null) }} />
    </Card>
  )
}
