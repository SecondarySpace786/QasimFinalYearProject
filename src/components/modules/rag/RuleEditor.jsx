import { useState } from 'react'
import { Bot, Save, ScrollText } from 'lucide-react'
import { Button } from '../../ui/Button'
import { Badge } from '../../ui/Display'
import { Input, Select, Textarea, Toggle } from '../../ui/Field'
import { Modal } from '../../ui/Overlay'
import { saveRule } from '../../../services/adminService'
import { useDb } from '../../../store/db'
import { ChipSelect, useRunner, WeightsEditor } from '../common'
import { CATEGORY_DEFAULTS, CATEGORY_NAMES, describeParams, EMPTY_RULE, QUOTA_KEYS, RULE_CATEGORIES, SUBJECTS, validateRule } from './ruleMeta'

/** Policy card rendering of a rule plus how Agent 4 will use it. */
export function RulePreview({ rule }) {
  const departments = useDb((db) => db.departments)
  const programs = useDb((db) => db.programs)
  const dep = departments.find((d) => d.id === rule.departmentId)
  const prog = programs.find((p) => p.id === rule.programId)
  const params = describeParams(rule.params)
  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-gold-100 bg-ivory-50 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <ScrollText className="h-4 w-4 text-gold-600" aria-hidden />
          <p className="font-display text-base font-semibold text-ink-900">{rule.title || 'Untitled rule'}</p>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Badge tone="royal">{rule.category}</Badge>
          <Badge>{dep ? dep.name : 'All departments'}</Badge>
          {prog && <Badge>{prog.name}</Badge>}
          {!rule.enabled && <Badge tone="red">Disabled</Badge>}
        </div>
        <p className="mt-3 text-sm leading-relaxed text-ink-700">{rule.text || 'Rule text will appear here.'}</p>
        {params.length > 0 && <p className="mt-3 border-t border-gold-100 pt-2 text-xs font-medium text-ink-500">{params.join(' · ')}</p>}
      </div>
      <div className="flex gap-3 rounded-2xl border border-violet-100 bg-violet-50/60 p-4 text-sm text-violet-900">
        <Bot className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
        <div>
          <p className="font-semibold">How Agent 4 uses this rule</p>
          <p className="mt-0.5 opacity-90">
            Chunked into sentences and embedded; retrieved {dep ? `only for ${dep.name} applicants` : 'for every applicant'} when cosine similarity ranks it in the top-K. {RULE_CATEGORIES[rule.category]?.usage}
          </p>
        </div>
      </div>
    </div>
  )
}

function ParamsEditor({ category, params, onChange, errors }) {
  const fields = RULE_CATEGORIES[category].fields
  const set = (k) => (e) => onChange({ ...params, [k]: e.target.value === '' ? '' : Number(e.target.value) })
  if (!fields.length) return <p className="rounded-xl bg-ink-50 px-3 py-2 text-xs text-ink-500">This category has no numeric parameters; the rule text is used as cited policy.</p>
  return (
    <div className="space-y-4 rounded-2xl border border-ink-100 bg-ivory-50 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Structured parameters</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {fields.includes('minPercentage') && <Input label="Minimum percentage" type="number" min={0} max={100} value={params.minPercentage ?? ''} onChange={set('minPercentage')} error={errors.minPercentage} />}
        {fields.includes('minScore') && <Input label="Minimum entry test score (%)" type="number" min={0} max={100} value={params.minScore ?? ''} onChange={set('minScore')} error={errors.minScore} />}
        {fields.includes('maxAge') && <Input label="Maximum age (years)" type="number" min={15} max={80} value={params.maxAge ?? ''} onChange={set('maxAge')} error={errors.maxAge} />}
      </div>
      {fields.includes('subjects') && <ChipSelect label="Required subjects" options={SUBJECTS} values={params.subjects || []} onChange={(subjects) => onChange({ ...params, subjects })} error={errors.subjects} />}
      {fields.includes('weights') && (
        <div>
          <p className="label">Merit weights</p>
          <WeightsEditor value={params} onChange={(w) => onChange({ ...params, ...w })} />
          {errors.weights && <p className="error-text" role="alert">{errors.weights}</p>}
        </div>
      )}
      {fields.includes('quota') && (
        <div>
          <p className="label">Reserved seats per quota (%)</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {QUOTA_KEYS.map(([k, l]) => <Input key={k} label={l} type="number" min={0} max={100} value={params[k] ?? 0} onChange={set(k)} />)}
          </div>
          {errors.quota && <p className="error-text" role="alert">{errors.quota}</p>}
        </div>
      )}
    </div>
  )
}

export function RuleEditorModal({ open, rule, onClose }) {
  const departments = useDb((db) => db.departments)
  const programs = useDb((db) => db.programs)
  const [draft, setDraft] = useState(() => toDraft(rule))
  const [errors, setErrors] = useState({})
  const [showPreview, setShowPreview] = useState(false)
  const { busy, run } = useRunner()
  const set = (patch) => setDraft((d) => ({ ...d, ...patch }))
  const depPrograms = programs.filter((p) => !draft.departmentId || p.departmentId === draft.departmentId)

  const submit = async () => {
    const e = validateRule(draft)
    setErrors(e)
    if (Object.keys(e).length) return
    const payload = { ...draft, departmentId: draft.departmentId || null, programId: draft.programId || null }
    const { ok } = await run('save', () => saveRule(payload), rule?.id ? ['Rule updated', 'A new version was recorded in history'] : 'Rule created')
    if (ok) onClose()
  }

  return (
    <Modal open={open} onClose={onClose} size="xl" icon={ScrollText} title={rule?.id ? `Edit rule · v${rule.version}` : 'Add policy rule'}
      description="Rules are embedded into the knowledge base that Agent 4 retrieves from."
      footer={<>
        <Button variant="outline" onClick={() => setShowPreview((s) => !s)} className="lg:hidden">{showPreview ? 'Hide preview' : 'Preview'}</Button>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button icon={Save} loading={busy === 'save'} onClick={submit}>{rule?.id ? 'Save new version' : 'Create rule'}</Button>
      </>}>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <Input label="Rule title" required value={draft.title} onChange={(e) => set({ title: e.target.value })} error={errors.title} placeholder="e.g. Computing entry test minimum" />
          <div className="grid gap-3 sm:grid-cols-3">
            <Select label="Category" required placeholder={null} options={CATEGORY_NAMES} value={draft.category} onChange={(e) => set({ category: e.target.value, params: { ...CATEGORY_DEFAULTS[e.target.value] } })} />
            <Select label="Department" placeholder="All departments" options={departments.map((d) => ({ value: d.id, label: d.name }))} value={draft.departmentId} onChange={(e) => set({ departmentId: e.target.value, programId: '' })} />
            <Select label="Programme" placeholder="All programmes" options={depPrograms.map((p) => ({ value: p.id, label: p.name }))} value={draft.programId} onChange={(e) => set({ programId: e.target.value })} />
          </div>
          <Textarea label="Rule text" required rows={5} value={draft.text} onChange={(e) => set({ text: e.target.value })} error={errors.text} hint="Write complete sentences; each sentence becomes a retrievable chunk." />
          <ParamsEditor category={draft.category} params={draft.params} onChange={(params) => set({ params })} errors={errors} />
          <Toggle label="Enabled" description="Disabled rules are excluded from retrieval." checked={draft.enabled} onChange={(enabled) => set({ enabled })} />
        </div>
        <div className={showPreview ? 'block' : 'hidden lg:block'}>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-400">Live preview</p>
          <RulePreview rule={draft} />
        </div>
      </div>
    </Modal>
  )
}

function toDraft(rule) {
  if (!rule) return { ...EMPTY_RULE, params: { ...EMPTY_RULE.params } }
  return { ...rule, departmentId: rule.departmentId || '', programId: rule.programId || '', params: { ...rule.params } }
}
