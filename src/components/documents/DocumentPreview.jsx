import { useEffect, useState } from 'react'
import { Download, FileText, ImageOff } from 'lucide-react'
import { resolveDocumentSrc } from '../../services/fileStore'
import { formatBytes, formatDateTime } from '../../lib/utils'
import { Badge, Spinner } from '../ui/Display'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Overlay'

const VERIFY_TONE = { pending: 'gold', verified: 'emerald', rejected: 'red' }

export const VerificationBadge = ({ value = 'pending' }) => (
  <Badge tone={VERIFY_TONE[value] || 'neutral'} dot>{value === 'pending' ? 'Pending verification' : value === 'verified' ? 'Verified' : 'Rejected'}</Badge>
)

/** Resolves the stored/sample source of a document and returns a URL usable in <img>/<iframe>. */
export function useDocumentSrc(doc, docKey, form) {
  const [src, setSrc] = useState(null)
  const [loading, setLoading] = useState(Boolean(doc))
  useEffect(() => {
    let alive = true
    if (!doc) { setSrc(null); setLoading(false); return }
    setLoading(true)
    resolveDocumentSrc(doc, docKey, form).then((s) => { if (alive) { setSrc(s); setLoading(false) } })
    return () => { alive = false }
  }, [doc, docKey, form])
  return { src, loading }
}

export function DocumentThumb({ doc, docKey, form, className = 'h-16 w-14' }) {
  const { src, loading } = useDocumentSrc(doc, docKey, form)
  const isPdf = doc?.type === 'application/pdf'
  return (
    <div className={`flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-ink-100 bg-ivory-200 ${className}`}>
      {loading ? <Spinner className="h-4 w-4" /> : isPdf ? <FileText className="h-6 w-6 text-red-600" /> : src ? <img src={src} alt="" className="h-full w-full object-cover object-top" /> : <ImageOff className="h-5 w-5 text-ink-300" />}
    </div>
  )
}

export function DocumentPreviewModal({ open, onClose, doc, docKey, form, title, footer }) {
  const { src, loading } = useDocumentSrc(open ? doc : null, docKey, form)
  const isPdf = doc?.type === 'application/pdf'
  return (
    <Modal open={open} onClose={onClose} title={title || doc?.name} description={doc ? `${formatBytes(doc.size)} · ${doc.type}${doc.uploadedAt ? ` · uploaded ${formatDateTime(doc.uploadedAt)}` : ''}` : ''} size="xl"
      footer={<>{footer}{src && <Button variant="outline" icon={Download} href={src} download={doc?.name}>Download</Button>}<Button onClick={onClose}>Close</Button></>}>
      {doc?.sample && <div className="mb-3 rounded-xl border border-violet-100 bg-violet-50 px-3 py-2 text-xs text-violet-800">Synthetic sample document generated for demonstration{doc.variant !== 'clean' ? ` (variant: ${doc.variant})` : ''}. It is not a real record.</div>}
      <div className="flex min-h-[50vh] items-center justify-center rounded-xl bg-ink-50 p-3">
        {loading ? <Spinner /> : !src ? <p className="text-sm text-ink-400">Preview unavailable.</p> : isPdf ? (
          <iframe src={src} title={doc.name} className="h-[65vh] w-full rounded-lg bg-white" />
        ) : /image\//.test(doc?.type) ? (
          <img src={src} alt={doc.name} className="max-h-[65vh] w-auto rounded-lg shadow-card" />
        ) : (
          <div className="text-center text-sm text-ink-500"><FileText className="mx-auto mb-2 h-10 w-10 text-ink-300" />No inline preview for this file type. Use Download.</div>
        )}
      </div>
    </Modal>
  )
}
