import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CheckCircle2, Eye, FileCheck2, FileClock, FileSearch, FileText, FileX2, ShieldAlert, XCircle } from 'lucide-react'
import { DocumentDecisionModal, RiskBadge, docTypeName, integrityOf } from '../../components/admin/DocumentReview'
import { useFirstLoad } from '../../components/admin/appData'
import { DocumentThumb, VerificationBadge, useDocumentSrc } from '../../components/documents/DocumentPreview'
import { Button } from '../../components/ui/Button'
import { Badge, Card, EmptyState, KeyValue, PageHeader, Skeleton, SimulatedTag, Spinner, StatCard, Tabs } from '../../components/ui/Display'
import { Checkbox, Select } from '../../components/ui/Field'
import { Pagination, SearchInput, usePagination } from '../../components/ui/Inputs'
import { Modal } from '../../components/ui/Overlay'
import { DOCUMENT_TYPES } from '../../config/constants'
import { formatBytes, formatDateTime } from '../../lib/utils'
import { useDb } from '../../store/db'

export default function DocumentVerification() {
  const applications = useDb((db) => db.applications)
  const threshold = useDb((db) => db.agentConfig.integrity.riskThreshold)
  const ready = useFirstLoad()
  const [status, setStatus] = useState('pending')
  const [type, setType] = useState('')
  const [highRisk, setHighRisk] = useState(false)
  const [q, setQ] = useState('')
  const [preview, setPreview] = useState(null)
  const [target, setTarget] = useState(null)

  const all = useMemo(() => applications.flatMap((app) => Object.entries(app.form?.documents || {}).filter(([, d]) => d).map(([key, doc]) => {
    const finding = integrityOf(app, key)
    return { id: `${app.id}:${key}`, app, key, doc, finding, risk: finding?.risk ?? null, applicant: app.form.personal.fullName }
  })).sort((a, b) => (b.risk ?? -1) - (a.risk ?? -1)), [applications])

  const counts = {
    all: all.length,
    pending: all.filter((d) => d.doc.verification === 'pending').length,
    verified: all.filter((d) => d.doc.verification === 'verified').length,
    rejected: all.filter((d) => d.doc.verification === 'rejected').length,
    high: all.filter((d) => d.risk != null && d.risk >= threshold).length,
  }

  const term = q.trim().toLowerCase()
  const rows = all.filter((d) => (status === 'all' || d.doc.verification === status) && (!type || d.key === type) && (!highRisk || (d.risk ?? 0) >= threshold)
    && (!term || d.applicant.toLowerCase().includes(term) || d.app.id.toLowerCase().includes(term)))
  const { page, setPage, pageCount, pageItems, total, pageSize } = usePagination(rows, 12)
  const ask = (d, verification) => setTarget({ appId: d.app.id, key: d.key, doc: d.doc, verification })
  const current = preview && all.find((d) => d.id === preview)

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Admissions" title="Document Verification Center" subtitle="Every uploaded document across applications, ranked by Agent 1 tamper risk. Verify or reject each file with a note." actions={<SimulatedTag />} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Pending" value={counts.pending} icon={FileClock} tone="gold" onClick={() => setStatus('pending')} />
        <StatCard label="Verified" value={counts.verified} icon={FileCheck2} tone="emerald" onClick={() => setStatus('verified')} />
        <StatCard label="Rejected" value={counts.rejected} icon={FileX2} tone="red" onClick={() => setStatus('rejected')} />
        <StatCard label="High tamper risk" value={counts.high} icon={ShieldAlert} tone="orange" sub={`risk ≥ ${threshold}`} onClick={() => { setHighRisk(true); setStatus('all') }} />
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <Tabs value={status} onChange={(v) => { setStatus(v); setPage(1) }} tabs={[
            { value: 'pending', label: 'Pending', count: counts.pending }, { value: 'verified', label: 'Verified', count: counts.verified },
            { value: 'rejected', label: 'Rejected', count: counts.rejected }, { value: 'all', label: 'All', count: counts.all },
          ]} />
          <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1) }} placeholder="Search applicant or application ID" className="lg:max-w-xs lg:flex-1" />
          <Select aria-label="Document type" value={type} onChange={(e) => { setType(e.target.value); setPage(1) }} placeholder="All document types" options={DOCUMENT_TYPES.map((t) => ({ value: t.key, label: t.name }))} className="lg:w-60" />
          <Checkbox label="High tamper risk only" checked={highRisk} onChange={(e) => { setHighRisk(e.target.checked); setPage(1) }} />
        </div>
      </Card>

      {!ready ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-2xl" />)}</div>
      ) : rows.length === 0 ? (
        <Card><EmptyState icon={FileSearch} title="No documents in this view" description="Change the filters to see other documents." /></Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {pageItems.map((d, i) => (
              <motion.div key={d.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.03 }} className="card flex flex-col p-4">
                <div className="flex gap-3">
                  <button type="button" onClick={() => setPreview(d.id)} aria-label={`Preview ${docTypeName(d.key, d.doc)} of ${d.applicant}`} className="rounded-lg">
                    <DocumentThumb doc={d.doc} docKey={d.key} form={d.app.form} className="h-20 w-16" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold leading-snug text-ink-900">{docTypeName(d.key, d.doc)}</p>
                    <Link to={`/admin/applications/${d.app.id}`} className="block truncate text-xs text-brand-2 hover:underline">{d.applicant} · {d.app.id}</Link>
                    <div className="mt-2 flex flex-wrap gap-1.5"><VerificationBadge value={d.doc.verification} /><RiskBadge risk={d.risk} threshold={threshold} /></div>
                  </div>
                </div>
                {d.finding?.findings?.length > 0 && <p className="mt-3 line-clamp-2 rounded-lg bg-orange-50 px-2.5 py-1.5 text-xs text-orange-800">{d.finding.findings[0]}</p>}
                <div className="mt-auto flex flex-wrap gap-2 pt-3">
                  <Button size="xs" variant="ghost" icon={Eye} onClick={() => setPreview(d.id)}>Inspect</Button>
                  <Button size="xs" variant="outline" icon={CheckCircle2} disabled={d.doc.verification === 'verified'} onClick={() => ask(d, 'verified')}>Verify</Button>
                  <Button size="xs" variant="outline" icon={XCircle} className="text-red-600" disabled={d.doc.verification === 'rejected'} onClick={() => ask(d, 'rejected')}>Reject</Button>
                </div>
              </motion.div>
            ))}
          </div>
          <Card><Pagination page={page} pageCount={pageCount} onPage={setPage} total={total} pageSize={pageSize} /></Card>
        </>
      )}

      <InspectModal item={current} threshold={threshold} onClose={() => setPreview(null)} onDecide={(v) => { ask(current, v); setPreview(null) }} />
      <DocumentDecisionModal key={target ? `${target.appId}-${target.key}-${target.verification}` : 'none'} target={target} onClose={() => setTarget(null)} />
    </div>
  )
}

function InspectModal({ item, threshold, onClose, onDecide }) {
  const { src, loading } = useDocumentSrc(item?.doc || null, item?.key, item?.app.form)
  const f = item?.finding
  const isPdf = item?.doc.type === 'application/pdf'
  return (
    <Modal open={Boolean(item)} onClose={onClose} size="full" title={item ? docTypeName(item.key, item.doc) : ''} description={item ? `${item.applicant} · ${item.app.id}` : ''} icon={FileText}
      footer={item && <>
        <Button variant="outline" icon={XCircle} disabled={item.doc.verification === 'rejected'} onClick={() => onDecide('rejected')}>Reject</Button>
        <Button variant="secondary" icon={CheckCircle2} disabled={item.doc.verification === 'verified'} onClick={() => onDecide('verified')}>Verify</Button>
      </>}>
      {item && (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="flex min-h-[50vh] items-center justify-center rounded-xl bg-ink-50 p-3">
            {loading ? <Spinner /> : !src ? <p className="text-sm text-ink-400">Preview unavailable.</p> : isPdf
              ? <iframe src={src} title={item.doc.name} className="h-[60vh] w-full rounded-lg bg-white" />
              : <img src={src} alt={item.doc.name} className="max-h-[60vh] w-auto rounded-lg shadow-card" />}
          </div>
          <aside className="space-y-4">
            <div className="flex items-center justify-between"><p className="font-semibold text-ink-900">Integrity findings</p><SimulatedTag /></div>
            {!f ? <p className="text-sm text-ink-500">Agent 1 has not analysed this document yet.</p> : (
              <>
                <RiskBadge risk={f.risk} threshold={threshold} />
                <dl className="grid grid-cols-2 gap-3">
                  <KeyValue label="ELA residual" value={String(f.ela)} />
                  <KeyValue label="Layout" value={f.layoutOk ? 'Consistent' : 'Anomaly'} />
                  <KeyValue label="Opens" value={f.corrupt ? 'Corrupt' : f.encrypted ? 'Protected' : 'Yes'} />
                  <KeyValue label="Producer" value={f.metadata} />
                </dl>
                {f.findings.length ? (
                  <ul className="space-y-1.5">{f.findings.map((x) => <li key={x} className="rounded-lg bg-orange-50 px-2.5 py-1.5 text-xs text-orange-800">{x}</li>)}</ul>
                ) : <Badge tone="emerald">No anomalies detected</Badge>}
              </>
            )}
            <div className="space-y-2 border-t border-ink-100 pt-4 text-xs text-ink-500">
              <p>{item.doc.name} · {formatBytes(item.doc.size)}</p>
              <p>Uploaded {formatDateTime(item.doc.uploadedAt || item.app.submittedAt)}</p>
              <div className="flex items-center gap-2">Status: <VerificationBadge value={item.doc.verification} /></div>
              {item.doc.verificationNote && <p>Note: {item.doc.verificationNote}</p>}
              {item.doc.sample && <p className="text-violet-700">Synthetic sample document ({item.doc.variant}).</p>}
            </div>
          </aside>
        </div>
      )}
    </Modal>
  )
}
