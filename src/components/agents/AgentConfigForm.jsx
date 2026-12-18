import { useState } from 'react'
import { RotateCcw, Save, SlidersHorizontal } from 'lucide-react'
import { updateAgentConfig } from '../../services/pipelineService'
import { Button } from '../ui/Button'
import { Card, CardHeader } from '../ui/Display'
import { Select, Toggle } from '../ui/Field'
import { useToast } from '../ui/Overlay'

/** Editable settings per agent; keys match `AGENTS[].defaults`. */
const FIELDS = {
  integrity: [
    { key: 'riskThreshold', type: 'range', label: 'Tamper-risk threshold', min: 10, max: 100, step: 1, hint: 'Scores at or above this flag the application and skip Agents 2–4.' },
    { key: 'elaQuality', type: 'range', label: 'ELA re-compression quality', min: 50, max: 100, step: 1, suffix: '%', hint: 'JPEG quality used when computing Error Level Analysis residue.' },
    { key: 'checkMetadata', type: 'toggle', label: 'Inspect metadata', hint: 'Flag files produced by editing software.' },
    { key: 'checkLayout', type: 'toggle', label: 'Layout consistency check', hint: 'Compare fonts and spacing against board templates.' },
  ],
  extraction: [
    { key: 'minFieldConfidence', type: 'range', label: 'Minimum field confidence', min: 0.5, max: 0.99, step: 0.01, hint: 'Fields below this are highlighted for staff.' },
    { key: 'language', type: 'select', label: 'OCR language', options: [{ value: 'en', label: 'English' }, { value: 'en+ur', label: 'English + Urdu' }] },
    { key: 'preprocess', type: 'toggle', label: 'Pre-process scans', hint: 'Deskew, denoise and binarise before recognition.' },
  ],
  crossverify: [
    { key: 'fuzzyThreshold', type: 'range', label: 'Fuzzy match threshold', min: 0.6, max: 1, step: 0.01, hint: 'Name similarity at or above this is accepted.' },
    { key: 'ambiguousLow', type: 'range', label: 'Ambiguous band lower bound', min: 0.5, max: 0.95, step: 0.01, hint: 'Between this and the threshold the local LLM is consulted.' },
    { key: 'useLlmForAmbiguous', type: 'toggle', label: 'Use local LLM for ambiguous cases', hint: 'Llama via Ollama in production (simulated here).' },
  ],
  eligibility: [
    { key: 'topK', type: 'range', label: 'Retrieved policy chunks (top-k)', min: 1, max: 10, step: 1 },
    { key: 'temperature', type: 'range', label: 'LLM temperature', min: 0, max: 1, step: 0.05, hint: 'Low values keep policy interpretation deterministic.' },
  ],
}

function Range({ field, value, onChange }) {
  const id = `cfg-${field.key}`
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label htmlFor={id} className="text-sm font-medium text-ink-700">{field.label}</label>
        <span className="rounded-md bg-ink-50 px-2 py-0.5 font-mono text-xs font-semibold text-ink-800">{value}{field.suffix || ''}</span>
      </div>
      <input id={id} type="range" min={field.min} max={field.max} step={field.step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[rgb(var(--brand-2))]" />
      {field.hint && <p className="hint">{field.hint}</p>}
    </div>
  )
}

export function AgentConfigForm({ agent, config }) {
  const toast = useToast()
  const [form, setForm] = useState(config)
  const [saving, setSaving] = useState(false)
  const fields = FIELDS[agent.id] || []
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const dirty = fields.some((f) => form[f.key] !== config[f.key])
  const invalid = agent.id === 'crossverify' && form.ambiguousLow >= form.fuzzyThreshold

  const save = async () => {
    setSaving(true)
    await new Promise((r) => setTimeout(r, 350))
    updateAgentConfig(agent.id, Object.fromEntries(fields.map((f) => [f.key, form[f.key]])))
    setSaving(false)
    toast.success('Configuration saved', `${agent.code} will use the new settings on its next run.`)
  }

  return (
    <Card>
      <CardHeader title="Configuration" icon={SlidersHorizontal} subtitle="Applies to future runs only" />
      <div className="space-y-5 p-5">
        {fields.map((f) => {
          if (f.type === 'range') return <Range key={f.key} field={f} value={form[f.key]} onChange={(v) => set(f.key, v)} />
          if (f.type === 'toggle') return <Toggle key={f.key} checked={Boolean(form[f.key])} onChange={(v) => set(f.key, v)} label={f.label} description={f.hint} />
          return <Select key={f.key} label={f.label} value={form[f.key]} onChange={(e) => set(f.key, e.target.value)} placeholder={null} options={f.options} />
        })}
        {invalid && <p className="error-text" role="alert">The ambiguous band lower bound must be below the fuzzy match threshold.</p>}
        <div className="flex flex-wrap justify-end gap-2 border-t border-ink-100 pt-4">
          <Button variant="ghost" icon={RotateCcw} onClick={() => setForm({ ...form, ...agent.defaults, enabled: form.enabled })}>Defaults</Button>
          <Button icon={Save} loading={saving} disabled={!dirty || invalid} onClick={save}>Save settings</Button>
        </div>
      </div>
    </Card>
  )
}
