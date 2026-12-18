import { useMemo, useState } from 'react'
import { UserPlus, Users, X } from 'lucide-react'
import { Button } from '../../ui/Button'
import { Avatar, StatusBadge } from '../../ui/Display'
import { STATUS } from '../../../config/constants'
import { useDb } from '../../../store/db'

export const toRecipient = (u) => ({ userId: u.id, email: u.email, name: u.name })

/** Searchable student picker with chips and bulk selection by application status. */
export function RecipientPicker({ value, onChange }) {
  const students = useDb((db) => db.users.filter((u) => u.role === 'student'))
  const apps = useDb((db) => db.applications)
  const [q, setQ] = useState('')
  const [bulkStatus, setBulkStatus] = useState('')
  const appOf = useMemo(() => Object.fromEntries(apps.map((a) => [a.studentId, a])), [apps])
  const selected = new Set(value.map((r) => r.userId))

  const term = q.trim().toLowerCase()
  const matches = term ? students.filter((u) => `${u.name} ${u.email} ${appOf[u.id]?.id || ''}`.toLowerCase().includes(term) && !selected.has(u.id)).slice(0, 8) : []
  const add = (list) => onChange([...value, ...list.filter((u) => !selected.has(u.id)).map(toRecipient)])
  const bulkCount = bulkStatus ? apps.filter((a) => a.status === bulkStatus).length : 0

  const addBulk = () => {
    const ids = new Set(apps.filter((a) => a.status === bulkStatus).map((a) => a.studentId))
    add(students.filter((u) => ids.has(u.id)))
    setBulkStatus('')
  }

  return (
    <div className="space-y-3">
      <div className="relative">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search students by name, email or application ID…" aria-label="Search recipients" className="input" />
        {matches.length > 0 && (
          <ul className="absolute z-20 mt-1 max-h-72 w-full overflow-y-auto rounded-xl border border-ink-100 bg-white py-1 shadow-lift scrollbar-thin" aria-label="Matching students">
            {matches.map((u) => (
              <li key={u.id}>
                <button type="button" onClick={() => { add([u]); setQ('') }} className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-ivory-50">
                  <Avatar name={u.name} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink-800">{u.name}</span>
                    <span className="block truncate text-xs text-ink-400">{u.email}{appOf[u.id] ? ` · ${appOf[u.id].id}` : ''}</span>
                  </span>
                  {appOf[u.id] && <StatusBadge status={appOf[u.id].status} />}
                </button>
              </li>
            ))}
          </ul>
        )}
        {term && matches.length === 0 && <p className="hint">No matching students that are not already selected.</p>}
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl bg-ink-50 p-2">
        <Users className="ml-1 h-4 w-4 text-ink-400" aria-hidden />
        <label className="min-w-[12rem] flex-1">
          <span className="sr-only">Select all applicants with status</span>
          <select value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value)} className="input py-1.5">
            <option value="">Select all applicants with status…</option>
            {Object.entries(STATUS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
          </select>
        </label>
        <Button size="sm" variant="outline" icon={UserPlus} disabled={!bulkCount} onClick={addBulk}>Add {bulkStatus ? bulkCount : ''}</Button>
      </div>

      {value.length > 0 && (
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <p className="text-xs font-medium text-ink-500">{value.length} recipient{value.length === 1 ? '' : 's'}</p>
            <button type="button" className="text-xs font-medium text-red-600 hover:underline" onClick={() => onChange([])}>Clear all</button>
          </div>
          <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto scrollbar-thin">
            {value.map((r) => (
              <span key={r.userId || r.email} className="inline-flex items-center gap-1 rounded-full bg-brand/5 py-1 pl-2.5 pr-1 text-xs font-medium text-ink-800 ring-1 ring-brand/10" title={r.email}>
                {r.name}
                <button type="button" onClick={() => onChange(value.filter((x) => x !== r))} className="rounded-full p-0.5 text-ink-400 hover:bg-white hover:text-ink-700" aria-label={`Remove ${r.name}`}><X className="h-3 w-3" /></button>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
