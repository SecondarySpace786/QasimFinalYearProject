import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, FileText, FileUp, Loader2, RefreshCw, Trash2 } from 'lucide-react'
import { Button, IconButton } from '../../ui/Button'
import { Badge, Card, CardHeader, EmptyState, ProgressBar, SkeletonRows } from '../../ui/Display'
import { ConfirmDialog, useToast } from '../../ui/Overlay'
import { deletePolicyDocument, reindexKnowledgeBase, uploadPolicyDocument } from '../../../services/adminService'
import { useDb } from '../../../store/db'
import { cn, formatBytes, formatDateTime } from '../../../lib/utils'
import { useRunner, useSimulatedLoad } from '../common'

const STAGES = ['Uploading', 'Extracting text', 'Chunking', 'Embedding (384-d)', 'Indexing']
const ACCEPT = '.pdf,.docx,.txt'

function UploadProgress({ job }) {
  const active = Math.min(STAGES.length - 1, Math.floor(job.progress * STAGES.length - 0.001))
  return (
    <motion.div layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-xl border border-ink-100 bg-ivory-50 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="truncate text-sm font-semibold text-ink-800">{job.name}</p>
        <span className="text-xs text-ink-500">{job.stage}</span>
      </div>
      <ProgressBar value={job.progress * 100} className="mt-3" label={`Indexing ${job.name}`} />
      <ol className="mt-3 grid grid-cols-5 gap-1 text-[11px]">
        {STAGES.map((s, i) => (
          <li key={s} className={cn('flex items-center gap-1', i < active || job.progress >= 1 ? 'text-emerald-700' : i === active ? 'font-semibold text-ink-800' : 'text-ink-300')}>
            {i < active || job.progress >= 1 ? <CheckCircle2 className="h-3 w-3 shrink-0" /> : i === active ? <Loader2 className="h-3 w-3 shrink-0 animate-spin" /> : <span className="h-3 w-3 shrink-0 rounded-full border border-current" />}
            <span className="hidden truncate sm:inline">{s}</span>
          </li>
        ))}
      </ol>
    </motion.div>
  )
}

export function PolicyDocsTab() {
  const docs = useDb((db) => db.policyDocs)
  const toast = useToast()
  const loading = useSimulatedLoad()
  const { busy, run } = useRunner()
  const input = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [jobs, setJobs] = useState([])
  const [reindex, setReindex] = useState(null)
  const [confirm, setConfirm] = useState(null)

  const uploadOne = async (file) => {
    const key = `${file.name}-${file.size}-${file.lastModified}`
    setJobs((j) => [...j, { key, name: file.name, stage: 'Uploading', progress: 0.05 }])
    try {
      const chunks = await uploadPolicyDocument(file, (stage, progress) => setJobs((j) => j.map((x) => (x.key === key ? { ...x, stage, progress } : x))))
      toast.success('Document indexed', `${file.name} → ${chunks} chunks (simulated embeddings)`)
    } catch (err) {
      toast.error(`Could not upload ${file.name}`, err.message)
    } finally {
      setJobs((j) => j.filter((x) => x.key !== key))
    }
  }

  const handleFiles = (list) => Array.from(list || []).forEach(uploadOne)

  const runReindex = async () => {
    setReindex({ name: 'Preparing', progress: 0 })
    await reindexKnowledgeBase((name, progress) => setReindex({ name, progress }))
    setReindex(null)
    toast.success('Knowledge base re-indexed', `${docs.length} documents re-embedded (simulated)`)
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
      <Card className="card-pad h-fit">
        <h3 className="font-semibold text-ink-900">Upload policy documents</h3>
        <p className="mt-1 text-sm text-ink-500">PDF, DOCX or TXT up to 10 MB. Text is extracted, split into chunks and embedded for retrieval.</p>
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); handleFiles(e.dataTransfer.files) }}
          className={cn('mt-4 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-10 text-center transition', dragging ? 'border-brand-2 bg-brand-2/5' : 'border-ink-200 bg-ivory-50')}
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-brand shadow-card"><FileUp className="h-6 w-6" /></span>
          <p className="mt-3 text-sm font-medium text-ink-800">Drag and drop files here</p>
          <p className="text-xs text-ink-400">or</p>
          <Button variant="outline" size="sm" className="mt-2" onClick={() => input.current?.click()}>Browse files</Button>
          <input ref={input} type="file" accept={ACCEPT} multiple className="sr-only" aria-label="Choose policy documents" onChange={(e) => { handleFiles(e.target.files); e.target.value = '' }} />
        </div>
        <div className="mt-4 space-y-3" aria-live="polite">
          <AnimatePresence>{jobs.map((j) => <UploadProgress key={j.key} job={j} />)}</AnimatePresence>
        </div>
      </Card>

      <Card>
        <CardHeader title="Indexed documents" subtitle={`${docs.length} document${docs.length === 1 ? '' : 's'} in the knowledge base`}
          action={<Button size="sm" variant="outline" icon={RefreshCw} loading={Boolean(reindex)} disabled={!docs.length} onClick={runReindex}>Re-index all</Button>} />
        {reindex && (
          <div className="border-b border-ink-100 px-5 py-3 sm:px-6">
            <p className="mb-2 text-xs text-ink-500">Re-embedding <span className="font-medium text-ink-700">{reindex.name}</span>…</p>
            <ProgressBar value={reindex.progress * 100} label="Re-index progress" />
          </div>
        )}
        {loading ? <SkeletonRows rows={3} /> : docs.length === 0 ? (
          <EmptyState icon={FileText} title="No policy documents" description="Upload the admission policy so Agent 4 can cite it." />
        ) : (
          <ul className="divide-y divide-ink-50">
            {docs.map((d) => (
              <li key={d.id} className="flex items-center gap-3 px-5 py-3.5 sm:px-6">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ivory-200 text-xs font-bold uppercase text-brand">{d.name.split('.').pop()}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink-800">{d.name}</p>
                  <p className="text-xs text-ink-400">{formatBytes(d.size)} · {d.chunks} chunks · uploaded {formatDateTime(d.uploadedAt)} by {d.uploadedBy}</p>
                </div>
                {d.status === 'indexed' ? <Badge tone="emerald" dot>Indexed</Badge> : <Badge tone="violet" dot pulse>Indexing</Badge>}
                <IconButton icon={Trash2} label={`Delete ${d.name}`} onClick={() => setConfirm(d)} disabled={d.status !== 'indexed'} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      <ConfirmDialog open={Boolean(confirm)} onClose={() => setConfirm(null)} title="Delete policy document?" confirmLabel="Delete document" loading={busy === 'del'}
        message={`${confirm?.name} and its ${confirm?.chunks} indexed chunks will be removed from the knowledge base.`}
        onConfirm={async () => { await run('del', () => deletePolicyDocument(confirm.id), 'Policy document deleted'); setConfirm(null) }} />
    </div>
  )
}
