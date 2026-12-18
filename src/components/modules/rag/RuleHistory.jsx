import { useState } from 'react'
import { History, RotateCcw } from 'lucide-react'
import { Button } from '../../ui/Button'
import { Badge, EmptyState } from '../../ui/Display'
import { ConfirmDialog, Drawer } from '../../ui/Overlay'
import { restoreRuleVersion } from '../../../services/adminService'
import { cn, formatDateTime } from '../../../lib/utils'
import { useRunner } from '../common'
import { describeParams } from './ruleMeta'

function DiffRow({ label, before, after }) {
  if (before === after) return null
  return (
    <div className="space-y-1">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">{label}</p>
      <p className="rounded-lg bg-red-50 px-2.5 py-1.5 text-xs text-red-800 line-through decoration-red-300"><span className="mr-1 font-mono no-underline">−</span>{before || '—'}</p>
      <p className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs text-emerald-800"><span className="mr-1 font-mono">+</span>{after || '—'}</p>
    </div>
  )
}

/** Version history with a before/after diff of each snapshot against the version that followed it. */
export function RuleHistoryDrawer({ rule, onClose }) {
  const [restore, setRestore] = useState(null)
  const { busy, run } = useRunner()
  const history = rule?.history || []
  const versions = rule ? [{ ...rule, current: true }, ...history] : []

  return (
    <Drawer open={Boolean(rule)} onClose={onClose} title={rule ? `Version history · ${rule.title}` : ''} width="max-w-xl">
      {history.length === 0 ? (
        <EmptyState icon={History} title="No previous versions" description="Edits create a new version automatically; earlier versions appear here." />
      ) : (
        <ol className="space-y-4 p-5">
          {versions.map((v, i) => {
            const newer = versions[i - 1]
            return (
              <li key={v.version} className={cn('rounded-2xl border p-4', v.current ? 'border-brand-2/30 bg-brand-2/5' : 'border-ink-100 bg-white')}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge tone={v.current ? 'emerald' : 'neutral'}>v{v.version}</Badge>
                    {v.current && <span className="text-xs font-semibold text-emerald-700">Current</span>}
                  </div>
                  <span className="text-xs text-ink-400">{formatDateTime(v.updatedAt)} · {v.updatedBy || 'System'}</span>
                </div>
                {newer ? (
                  <div className="mt-3 space-y-3">
                    <p className="text-xs text-ink-500">Changes made in v{newer.version}:</p>
                    <DiffRow label="Title" before={v.title} after={newer.title} />
                    <DiffRow label="Category" before={v.category} after={newer.category} />
                    <DiffRow label="Rule text" before={v.text} after={newer.text} />
                    <DiffRow label="Parameters" before={describeParams(v.params).join(' · ')} after={describeParams(newer.params).join(' · ')} />
                    {v.title === newer.title && v.text === newer.text && v.category === newer.category && JSON.stringify(v.params) === JSON.stringify(newer.params) && <p className="text-xs text-ink-400">No content changes (scope or status only).</p>}
                    <Button size="xs" variant="outline" icon={RotateCcw} onClick={() => setRestore(v)}>Restore v{v.version}</Button>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-ink-600">{v.text}</p>
                )}
              </li>
            )
          })}
        </ol>
      )}
      <ConfirmDialog open={Boolean(restore)} onClose={() => setRestore(null)} tone="gold" confirmLabel="Restore" loading={busy === 'restore'}
        title={`Restore version ${restore?.version}?`} message="The restored content is saved as a new version, so the current text stays in history."
        onConfirm={async () => {
          const { ok } = await run('restore', () => restoreRuleVersion(rule.id, restore.version), `Restored v${restore.version}`)
          setRestore(null)
          if (ok) onClose()
        }} />
    </Drawer>
  )
}
