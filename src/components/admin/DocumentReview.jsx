import { useState } from 'react'
import { CheckCircle2, Eye, XCircle } from 'lucide-react'
import { DOCUMENT_TYPES } from '../../config/constants'
import { formatBytes } from '../../lib/utils'
import { setDocumentVerification } from '../../services/applicationService'
import { DocumentPreviewModal, DocumentThumb, VerificationBadge } from '../documents/DocumentPreview'
import { Button } from '../ui/Button'
import { Badge } from '../ui/Display'
import { Textarea } from '../ui/Field'
import { Modal, useToast } from '../ui/Overlay'

export const docTypeName = (key, doc) => DOCUMENT_TYPES.find((t) => t.key === key)?.name || doc?.name || key

/** Agent 1 per-document finding for a document key, if the integrity agent has run. */
export const integrityOf = (app, key) => app.pipeline?.results?.integrity?.output?.documents?.find((d) => d.key === key) || null

export function RiskBadge({ risk, threshold = 60 }) {
  if (risk == null) return <Badge>Risk n/a</Badge>
  const tone = risk >= threshold ? 'red' : risk >= threshold * 0.6 ? 'gold' : 'emerald'
  return <Badge tone={tone}>Risk {risk}/100</Badge>
}

/** Confirms a Verify / Reject action on one document with an optional note. */
export function DocumentDecisionModal({ target, onClose, onDone }) {
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const toast = useToast()
  const verify = target?.verification === 'verified'
  const save = async () => {
    if (!verify && !note.trim()) { toast.warning('Add a note', 'Explain why the document is rejected so the applicant can fix it.'); return }
    setSaving(true)
    try {
      await setDocumentVerification(target.appId, target.key, target.verification, note.trim())
      toast.success(verify ? 'Document verified' : 'Document rejected', docTypeName(target.key, target.doc))
      onDone?.()
      onClose()
    } catch (err) {
      toast.error('Could not update document', err.message)
    } finally {
      setSaving(false)
    }
  }
  return (
    <Modal open={Boolean(target)} onClose={onClose} size="sm" title={verify ? 'Verify document' : 'Reject document'} description={target ? `${docTypeName(target.key, target.doc)} · ${target.appId}` : ''} icon={verify ? CheckCircle2 : XCircle}
      footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button variant={verify ? 'secondary' : 'danger'} loading={saving} onClick={save}>{verify ? 'Mark verified' : 'Reject document'}</Button></>}>
      <Textarea label="Verification note" optional={verify} required={!verify} rows={3} value={note} onChange={(e) => setNote(e.target.value)}
        placeholder={verify ? 'e.g. Checked against board record' : 'e.g. Marks region appears altered; upload original scan'} />
    </Modal>
  )
}

/** Grid of an application's documents with preview and per-document HITL verification. */
export function DocumentGrid({ app, threshold }) {
  const [preview, setPreview] = useState(null)
  const [target, setTarget] = useState(null)
  const docs = Object.entries(app.form?.documents || {}).filter(([, d]) => d)
  const missing = DOCUMENT_TYPES.filter((t) => t.required && !app.form?.documents?.[t.key])
  const ask = (key, doc, verification) => setTarget({ appId: app.id, key, doc, verification })
  const previewDoc = preview && app.form.documents[preview]
  return (
    <div className="space-y-4">
      {missing.length > 0 && (
        <div className="rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-800">
          Missing mandatory documents: <strong>{missing.map((m) => m.name).join(', ')}</strong>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {docs.map(([key, doc]) => {
          const finding = integrityOf(app, key)
          return (
            <div key={key} className="card flex flex-col p-4">
              <div className="flex gap-3">
                <button type="button" onClick={() => setPreview(key)} aria-label={`Preview ${docTypeName(key, doc)}`} className="rounded-lg">
                  <DocumentThumb doc={doc} docKey={key} form={app.form} className="h-20 w-16" />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold leading-snug text-ink-900">{docTypeName(key, doc)}</p>
                  <p className="truncate text-xs text-ink-400" title={doc.name}>{doc.name} · {formatBytes(doc.size)}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5"><VerificationBadge value={doc.verification} />{finding && <RiskBadge risk={finding.risk} threshold={threshold} />}</div>
                </div>
              </div>
              {finding?.findings?.length > 0 && <p className="mt-3 rounded-lg bg-orange-50 px-2.5 py-1.5 text-xs text-orange-800">Agent 1: {finding.findings.join('; ')}</p>}
              {doc.verificationNote && <p className="mt-2 text-xs text-ink-500">Note: {doc.verificationNote}</p>}
              <div className="mt-auto flex flex-wrap gap-2 pt-3">
                <Button size="xs" variant="ghost" icon={Eye} onClick={() => setPreview(key)}>Preview</Button>
                <Button size="xs" variant="outline" icon={CheckCircle2} disabled={doc.verification === 'verified'} onClick={() => ask(key, doc, 'verified')}>Verify</Button>
                <Button size="xs" variant="outline" icon={XCircle} className="text-red-600" disabled={doc.verification === 'rejected'} onClick={() => ask(key, doc, 'rejected')}>Reject</Button>
              </div>
            </div>
          )
        })}
      </div>
      <DocumentPreviewModal open={Boolean(previewDoc)} onClose={() => setPreview(null)} doc={previewDoc} docKey={preview} form={app.form} title={previewDoc ? docTypeName(preview, previewDoc) : ''}
        footer={previewDoc && <>
          <Button variant="outline" icon={XCircle} onClick={() => { ask(preview, previewDoc, 'rejected'); setPreview(null) }}>Reject</Button>
          <Button variant="secondary" icon={CheckCircle2} onClick={() => { ask(preview, previewDoc, 'verified'); setPreview(null) }}>Verify</Button>
        </>} />
      <DocumentDecisionModal key={target ? `${target.key}-${target.verification}` : 'none'} target={target} onClose={() => setTarget(null)} />
    </div>
  )
}
