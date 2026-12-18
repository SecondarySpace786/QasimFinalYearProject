import { useState } from 'react'
import { FlaskConical, Info, Sparkles } from 'lucide-react'
import { DOCUMENT_TYPES } from '../../config/constants'
import { Button } from '../ui/Button'
import { ProgressBar } from '../ui/Display'
import { Select } from '../ui/Field'
import { DocumentUploadCard, sampleDocFor } from './DocumentUploadCard'
import { isDocRequired, requiredDocKeys } from './applyModel'

const VARIANTS = [
  { value: 'clean', label: 'Clean — passes all checks', note: 'Samples match your form, so every agent should pass them.' },
  { value: 'tampered', label: 'Tampered — edited marks', note: 'Result cards carry photo-editor metadata and altered marks; Agent 1 (Integrity & Tampering Detection) flags them and the application goes to manual review.' },
  { value: 'mismatch', label: 'Mismatch — marks differ from form', note: 'Result cards show different marks from what you entered; Agent 3 (Cross-Verification) flags the discrepancy.' },
]

function InfoPanel() {
  return (
    <div className="rounded-2xl border border-royal-100 bg-royal-50/60 p-4 text-sm text-royal-700 sm:p-5">
      <p className="flex items-center gap-2 font-semibold text-royal-700"><Info className="h-4 w-4" />Where your documents go</p>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-royal-700/90">
        <li>Each file is attached to its own slot below and kept in this browser only (simulated storage; nothing is sent to a server).</li>
        <li>After you submit, the agent pipeline checks them: Integrity &amp; Tampering → Triage &amp; Extraction (OCR) → Cross-Verification → Policy &amp; Eligibility.</li>
        <li>Each document shows <strong>Pending verification</strong> until the agents and the Admissions Committee review it.</li>
        <li><strong>No real personal documents are needed</strong> for this demonstration — use the synthetic sample documents.</li>
      </ol>
    </div>
  )
}

function DemoVariant({ variant, onChange, onFillAll }) {
  const current = VARIANTS.find((v) => v.value === variant)
  return (
    <div className="card card-pad">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
        <div className="flex-1">
          <p className="flex items-center gap-2 text-sm font-semibold text-ink-900"><FlaskConical className="h-4 w-4 text-violet-600" />Demo variant for sample documents</p>
          <p className="mt-1 text-xs leading-relaxed text-ink-500">{current.note}</p>
        </div>
        <Select label="Variant" className="lg:w-72" placeholder={null} options={VARIANTS} value={variant} onChange={(e) => onChange(e.target.value)} />
        <Button variant="secondary" icon={Sparkles} onClick={onFillAll}>Fill all with sample documents</Button>
      </div>
    </div>
  )
}

export function StepDocuments({ form, db, setDoc, set, error }) {
  const [variant, setVariant] = useState('clean')
  const required = requiredDocKeys(form, db)
  const done = required.filter((k) => form.documents[k]).length

  const fillAll = () => {
    const docs = { ...form.documents }
    for (const t of DOCUMENT_TYPES) {
      if (isDocRequired(t.key, form, db) && !docs[t.key]) docs[t.key] = sampleDocFor(t.key, form, variant)
    }
    if (variant !== 'clean') {
      for (const key of ['matric_result', 'inter_result']) docs[key] = sampleDocFor(key, form, variant)
    }
    set('documents', docs)
  }

  return (
    <div className="space-y-5">
      <InfoPanel />
      <DemoVariant variant={variant} onChange={setVariant} onFillAll={fillAll} />
      <div className="card card-pad">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="font-semibold text-ink-800">Required documents</span>
          <span className="tabular-nums text-ink-500">{done} of {required.length} uploaded</span>
        </div>
        <ProgressBar value={required.length ? (done / required.length) * 100 : 100} tone={done === required.length ? 'bg-emerald-600' : 'bg-gold-500'} label="Required documents completion" />
      </div>
      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {DOCUMENT_TYPES.map((t) => (
          <DocumentUploadCard key={t.key} type={t} doc={form.documents[t.key]} form={form} required={isDocRequired(t.key, form, db)}
            photo={t.key === 'photo'} sampleVariant={variant} error={error(`documents.${t.key}`)} onChange={(doc) => setDoc(t.key, doc)} />
        ))}
      </div>
    </div>
  )
}
