import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, Check, Eye, FileText, RefreshCw, Sparkles, Trash2, UploadCloud } from 'lucide-react'
import { DocumentPreviewModal, DocumentThumb, VerificationBadge, useDocumentSrc } from '../documents/DocumentPreview'
import { Badge, Spinner } from '../ui/Display'
import { Button } from '../ui/Button'
import { ConfirmDialog } from '../ui/Overlay'
import { cn, formatBytes, nowIso, sleep, uid } from '../../lib/utils'
import { deleteFile, putFile } from '../../services/fileStore'
import { makeSampleDocument } from '../../services/sampleDocuments'
import { getDb } from '../../store/db'
import { validateFile } from './applyModel'

const MIME_BY_EXT = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }

const blobInUse = (src) => getDb().applications.some((a) => Object.values(a.form?.documents || {}).some((d) => d?.src === src))

export const sampleDocFor = (key, form, variant) => ({ ...makeSampleDocument(key, form, variant), src: null })

function PhotoPreview({ doc, form }) {
  const { src, loading } = useDocumentSrc(doc, 'photo', form)
  return (
    <span className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-gold-300 bg-ivory-200 shadow-card">
      {loading ? <Spinner className="h-4 w-4" /> : src && <img src={src} alt="Passport photograph preview" className="h-full w-full object-cover" />}
    </span>
  )
}

function UploadProgress({ name, progress }) {
  return (
    <div className="rounded-xl border border-ink-100 bg-ivory-50 p-3.5" role="status" aria-live="polite">
      <div className="mb-2 flex items-center justify-between gap-3 text-sm">
        <span className="flex min-w-0 items-center gap-2 font-medium text-ink-700"><FileText className="h-4 w-4 shrink-0 text-ink-400" /><span className="truncate">{name}</span></span>
        <span className="shrink-0 tabular-nums text-xs font-semibold text-ink-500">{Math.round(progress)}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-ink-100" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} aria-label={`Uploading ${name}`}>
        <motion.div className="h-full rounded-full bg-brand-2" animate={{ width: `${progress}%` }} transition={{ ease: 'easeOut', duration: 0.2 }} />
      </div>
    </div>
  )
}

/**
 * One labelled upload slot per document type: drag & drop, validation, simulated
 * progress, preview, replace/remove and sample documents for the demo.
 */
export function DocumentUploadCard({ type, doc, required, form, onChange, sampleVariant = 'clean', photo = false, error, readOnly = false }) {
  const input = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [upload, setUpload] = useState(null)
  const [fileError, setFileError] = useState('')
  const [justDone, setJustDone] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)

  const flashDone = () => {
    setJustDone(true)
    setTimeout(() => setJustDone(false), 1800)
  }

  async function accept(file) {
    if (!file || upload) return
    const problem = validateFile(file, type)
    setFileError(problem)
    if (problem) return
    const key = `${type.key}_${uid('f')}`
    setUpload({ name: file.name, progress: 0 })
    const timer = setInterval(() => setUpload((u) => u && { ...u, progress: Math.min(92, u.progress + 6 + Math.random() * 12) }), 120)
    try {
      await Promise.all([putFile(key, file), sleep(900 + Math.random() * 600)])
      clearInterval(timer)
      setUpload((u) => u && { ...u, progress: 100 })
      await sleep(250)
      const ext = file.name.split('.').pop().toLowerCase()
      onChange({ name: file.name, size: file.size, type: file.type || MIME_BY_EXT[ext], src: `idb:${key}`, sample: false, variant: 'clean', meta: { producer: 'User upload', modified: false }, uploadedAt: nowIso(), verification: 'pending' })
      flashDone()
    } catch {
      setFileError('This browser could not store the file. Try again or use a sample document.')
    } finally {
      clearInterval(timer)
      setUpload(null)
    }
  }

  const applySample = () => {
    setFileError('')
    onChange(sampleDocFor(type.key, form, sampleVariant))
    flashDone()
  }

  const remove = () => {
    if (doc?.src?.startsWith('idb:') && !blobInUse(doc.src)) deleteFile(doc.src.slice(4)).catch(() => {})
    onChange(null)
    setConfirmRemove(false)
  }

  const onDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    if (!readOnly) accept(e.dataTransfer.files?.[0])
  }
  const dragProps = readOnly ? {} : {
    onDragOver: (e) => { e.preventDefault(); setDragging(true) },
    onDragLeave: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false) },
    onDrop,
  }

  const shownError = fileError || error
  const accepts = type.formats.map((f) => `.${f}`).join(',')

  return (
    <motion.section layout aria-label={type.name} {...dragProps}
      className={cn('card relative flex flex-col p-4 transition-shadow sm:p-5', dragging && 'ring-2 ring-brand-2/40', shownError && 'border-red-200', doc && !shownError && 'border-emerald-100')}>
      <header className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-ink-900">{type.name}</h3>
          <p className="mt-0.5 text-xs text-ink-400">{type.formats.join(', ').toUpperCase()} · max {type.maxMb} MB</p>
        </div>
        <Badge tone={required ? 'red' : 'neutral'}>{required ? 'Required' : 'Optional'}</Badge>
      </header>
      <p className="mt-2 text-xs leading-relaxed text-ink-500">{type.where}</p>

      <div className="mt-3 flex-1">
        {upload ? (
          <UploadProgress {...upload} />
        ) : doc ? (
          <div className="flex items-center gap-3 rounded-xl border border-ink-100 bg-ivory-50 p-3">
            {photo ? <PhotoPreview doc={doc} form={form} /> : <DocumentThumb doc={doc} docKey={type.key} form={form} />}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink-800" title={doc.name}>{doc.name}</p>
              <p className="mt-0.5 text-xs text-ink-400">{formatBytes(doc.size)}{doc.sample && ` · sample${doc.variant !== 'clean' ? ` (${doc.variant})` : ''}`}</p>
              <div className="mt-1.5"><VerificationBadge value={doc.verification} /></div>
            </div>
            <AnimatePresence>
              {justDone && (
                <motion.span initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white" aria-label="Upload complete">
                  <Check className="h-4 w-4" strokeWidth={3} />
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        ) : readOnly ? (
          <p className="rounded-xl border border-dashed border-ink-200 px-3 py-4 text-center text-xs text-ink-400">Not uploaded</p>
        ) : (
          <div className={cn('flex flex-col items-center rounded-xl border-2 border-dashed px-4 py-5 text-center transition-all duration-200',
            dragging ? 'scale-[1.01] border-brand-2 bg-brand-2/5' : 'border-ink-200 bg-ivory-50/60 hover:border-ink-300')}>
            <motion.span animate={dragging ? { y: -4, scale: 1.08 } : { y: 0, scale: 1 }} className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-white text-brand-2 shadow-card">
              <UploadCloud className="h-5 w-5" />
            </motion.span>
            <p className="text-sm text-ink-600">{dragging ? 'Release to upload' : 'Drag & drop your file here'}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <Button size="sm" variant="outline" icon={UploadCloud} data-path={`documents.${type.key}`} onClick={() => input.current?.click()} aria-label={`Browse files for ${type.name}`}>Browse Files</Button>
              <Button size="sm" variant="ghost" icon={Sparkles} onClick={applySample}>Use sample document</Button>
            </div>
          </div>
        )}
      </div>

      {shownError && <p className="error-text" role="alert"><AlertCircle className="h-3.5 w-3.5 shrink-0" />{shownError}</p>}

      {doc && !upload && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Button size="xs" variant="outline" icon={Eye} onClick={() => setPreviewOpen(true)}>Preview</Button>
          {!readOnly && (
            <>
              <Button size="xs" variant="outline" icon={RefreshCw} onClick={() => input.current?.click()}>Replace</Button>
              <Button size="xs" variant="ghost" icon={Sparkles} onClick={applySample}>Sample</Button>
              <Button size="xs" variant="ghost" icon={Trash2} className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setConfirmRemove(true)}>Remove</Button>
            </>
          )}
        </div>
      )}

      {!readOnly && (
        <input ref={input} type="file" accept={accepts} className="sr-only" tabIndex={-1} aria-hidden="true"
          onChange={(e) => { accept(e.target.files?.[0]); e.target.value = '' }} />
      )}
      <DocumentPreviewModal open={previewOpen} onClose={() => setPreviewOpen(false)} doc={doc} docKey={type.key} form={form} title={type.name} />
      <ConfirmDialog open={confirmRemove} onClose={() => setConfirmRemove(false)} onConfirm={remove} title="Remove this document?" confirmLabel="Remove"
        message={`“${doc?.name}” will be removed from your ${type.name} slot. You can upload it again at any time.`} />
    </motion.section>
  )
}
