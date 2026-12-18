import { useState } from 'react'
import { Eye, FileText } from 'lucide-react'
import { DocumentPreviewModal, DocumentThumb, VerificationBadge } from '../documents/DocumentPreview'
import { EmptyState } from '../ui/Display'
import { formatBytes } from '../../lib/utils'
import { documentName } from './studentData'

/** Uploaded documents with verification badge; `preview` enables thumbnails and the preview modal. */
export function DocumentList({ form, preview = false, limit }) {
  const [open, setOpen] = useState(null)
  const entries = Object.entries(form?.documents || {})
  if (!entries.length) return <EmptyState icon={FileText} title="No documents uploaded" description="Documents you upload in the application form appear here with their verification status." />
  const shown = limit ? entries.slice(0, limit) : entries
  return (
    <>
      <ul className="divide-y divide-ink-50">
        {shown.map(([key, doc]) => (
          <li key={key} className="flex items-center gap-3 px-5 py-3 sm:px-6">
            {preview ? <DocumentThumb doc={doc} docKey={key} form={form} className="h-12 w-10" /> : <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ivory-200 text-brand"><FileText className="h-4 w-4" /></span>}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink-800">{documentName(key)}</p>
              <p className="truncate text-xs text-ink-400">{doc.name} · {formatBytes(doc.size)}</p>
            </div>
            <VerificationBadge value={doc.verification} />
            {preview && (
              <button type="button" onClick={() => setOpen(key)} className="no-print rounded-lg p-2 text-ink-500 transition hover:bg-ink-50 hover:text-ink-900" aria-label={`Preview ${documentName(key)}`}>
                <Eye className="h-4 w-4" />
              </button>
            )}
          </li>
        ))}
      </ul>
      {preview && (
        <DocumentPreviewModal open={Boolean(open)} onClose={() => setOpen(null)} doc={open ? form.documents[open] : null} docKey={open} form={form} title={open ? documentName(open) : ''} />
      )}
    </>
  )
}
