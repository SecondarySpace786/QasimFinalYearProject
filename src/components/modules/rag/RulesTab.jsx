import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Eye, History, Pencil, Plus, ScrollText, Trash2 } from 'lucide-react'
import { Button, IconButton } from '../../ui/Button'
import { Badge, Card, EmptyState, SkeletonRows } from '../../ui/Display'
import { SearchInput } from '../../ui/Inputs'
import { ConfirmDialog, Modal, useToast } from '../../ui/Overlay'
import { deleteRule, toggleRule } from '../../../services/adminService'
import { useDb } from '../../../store/db'
import { formatDateTime } from '../../../lib/utils'
import { FilterSelect, Switch, useRunner, useSimulatedLoad } from '../common'
import { RuleEditorModal, RulePreview } from './RuleEditor'
import { RuleHistoryDrawer } from './RuleHistory'
import { CATEGORY_NAMES, describeParams } from './ruleMeta'

export function RulesTab({ focusRuleId }) {
  const rules = useDb((db) => db.rules)
  const departments = useDb((db) => db.departments)
  const programs = useDb((db) => db.programs)
  const loading = useSimulatedLoad()
  const toast = useToast()
  const { busy, run } = useRunner()
  const [q, setQ] = useState('')
  const [f, setF] = useState({ category: '', department: '', program: '', enabled: '' })
  const [editor, setEditor] = useState(null)
  const [historyId, setHistoryId] = useState(null)
  const [previewId, setPreviewId] = useState(focusRuleId || null)
  const [confirm, setConfirm] = useState(null)

  const depName = (id) => departments.find((d) => d.id === id)?.name || 'All departments'
  const progName = (id) => programs.find((p) => p.id === id)?.name
  const filtered = useMemo(() => rules.filter((r) => {
    const term = q.trim().toLowerCase()
    if (term && !`${r.title} ${r.text} ${r.category}`.toLowerCase().includes(term)) return false
    if (f.category && r.category !== f.category) return false
    if (f.department && (f.department === 'general' ? r.departmentId : r.departmentId !== f.department)) return false
    if (f.program && r.programId !== f.program) return false
    if (f.enabled && String(r.enabled) !== f.enabled) return false
    return true
  }), [rules, q, f])

  const preview = rules.find((r) => r.id === previewId)
  const historyRule = rules.find((r) => r.id === historyId)
  const closePreview = () => setPreviewId(null)

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-center gap-2 p-3">
        <SearchInput value={q} onChange={setQ} placeholder="Search rules…" className="min-w-[12rem] flex-1" />
        <FilterSelect label="Category" allLabel="All categories" value={f.category} onChange={(category) => setF({ ...f, category })} options={CATEGORY_NAMES} />
        <FilterSelect label="Department" allLabel="All departments" value={f.department} onChange={(department) => setF({ ...f, department })} options={[{ value: 'general', label: 'General (no department)' }, ...departments.map((d) => ({ value: d.id, label: d.name }))]} />
        <FilterSelect label="Programme" allLabel="All programmes" value={f.program} onChange={(program) => setF({ ...f, program })} options={programs.map((p) => ({ value: p.id, label: p.name }))} />
        <FilterSelect label="Status" allLabel="Any status" value={f.enabled} onChange={(enabled) => setF({ ...f, enabled })} options={[{ value: 'true', label: 'Enabled' }, { value: 'false', label: 'Disabled' }]} />
        <Button icon={Plus} onClick={() => setEditor({ rule: null })}>Add rule</Button>
      </Card>

      {loading ? <Card><SkeletonRows rows={5} /></Card> : filtered.length === 0 ? (
        <Card><EmptyState icon={ScrollText} title="No rules match" description="Adjust the filters or add a new policy rule." action={<Button size="sm" icon={Plus} onClick={() => setEditor({ rule: null })}>Add rule</Button>} /></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((r, i) => (
            <motion.div key={r.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.03 }}>
              <Card className={`flex h-full flex-col p-5 ${r.enabled ? '' : 'opacity-70'}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone="royal">{r.category}</Badge>
                      <Badge>{depName(r.departmentId)}</Badge>
                      {r.programId && <Badge>{progName(r.programId)}</Badge>}
                    </div>
                    <h3 className="mt-2 font-semibold text-ink-900">{r.title}</h3>
                  </div>
                  <Switch label={`${r.enabled ? 'Disable' : 'Enable'} ${r.title}`} checked={r.enabled} onChange={() => { toggleRule(r.id); toast.info(r.enabled ? 'Rule disabled' : 'Rule enabled', r.title) }} />
                </div>
                <p className="mt-2 line-clamp-3 text-sm text-ink-600">{r.text}</p>
                {describeParams(r.params).length > 0 && <p className="mt-2 text-xs font-medium text-ink-500">{describeParams(r.params).join(' · ')}</p>}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-ink-50 pt-3">
                  <p className="text-xs text-ink-400">v{r.version} · {r.updatedBy} · {formatDateTime(r.updatedAt)}</p>
                  <div className="flex">
                    <IconButton icon={Eye} label={`Preview ${r.title}`} onClick={() => setPreviewId(r.id)} />
                    <IconButton icon={History} label={`Version history of ${r.title}`} onClick={() => setHistoryId(r.id)} />
                    <IconButton icon={Pencil} label={`Edit ${r.title}`} onClick={() => setEditor({ rule: r })} />
                    <IconButton icon={Trash2} label={`Delete ${r.title}`} onClick={() => setConfirm(r)} className="hover:text-red-600" />
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {editor && <RuleEditorModal key={editor.rule?.id || 'new'} open rule={editor.rule} onClose={() => setEditor(null)} />}
      <RuleHistoryDrawer rule={historyRule} onClose={() => setHistoryId(null)} />
      <Modal open={Boolean(preview)} onClose={closePreview} title="Rule preview" icon={Eye} size="lg"
        footer={<><Button variant="outline" onClick={closePreview}>Close</Button><Button icon={Pencil} onClick={() => { setEditor({ rule: preview }); closePreview() }}>Edit rule</Button></>}>
        {preview && <RulePreview rule={preview} />}
      </Modal>
      <ConfirmDialog open={Boolean(confirm)} onClose={() => setConfirm(null)} title="Delete policy rule?" confirmLabel="Delete rule" loading={busy === 'del'}
        message={`“${confirm?.title}” and its ${confirm?.history?.length || 0} previous versions will be removed. Agent 4 will no longer retrieve it.`}
        onConfirm={async () => { await run('del', () => deleteRule(confirm.id), 'Rule deleted'); setConfirm(null) }} />
    </div>
  )
}
