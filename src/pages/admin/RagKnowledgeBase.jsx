import { useState } from 'react'
import { Boxes, Clock, Database, FileText, FlaskConical, ToggleRight } from 'lucide-react'
import { PageHeader, SimulatedTag, StatCard, Tabs } from '../../components/ui/Display'
import { Notice } from '../../components/modules/common'
import { PolicyDocsTab } from '../../components/modules/rag/PolicyDocsTab'
import { QueryTab } from '../../components/modules/rag/QueryTab'
import { RulesTab } from '../../components/modules/rag/RulesTab'
import { chunkRules, EMBEDDING_DIM } from '../../services/ragEngine'
import { useDb } from '../../store/db'
import { timeAgo } from '../../lib/utils'

export default function RagKnowledgeBase() {
  const docs = useDb((db) => db.policyDocs)
  const rules = useDb((db) => db.rules)
  const indexedAt = useDb((db) => db.knowledgeBaseIndexedAt || db.policyDocs.map((d) => d.indexedAt || d.uploadedAt).sort().at(-1))
  const [tab, setTab] = useState('docs')
  const [focusRuleId, setFocusRuleId] = useState(null)

  const chunks = docs.reduce((s, d) => s + (d.chunks || 0), 0) + chunkRules(rules).length
  const enabled = rules.filter((r) => r.enabled).length

  const openRule = (id) => { setFocusRuleId(id); setTab('rules') }

  return (
    <div>
      <PageHeader eyebrow="AI & Policy" title="RAG Knowledge Base" subtitle="Admission policies and structured rules that Agent 4: Policy & Eligibility (RAG) retrieves when assessing each applicant." actions={<SimulatedTag />} />

      <Notice icon={FlaskConical} title="Simulated retrieval" className="mb-6">
        In the real system, policy text is embedded with <strong>all-MiniLM-L6-v2</strong> into 384-dimensional vectors stored in <strong>SQLite</strong>, ranked with <strong>NumPy cosine similarity</strong> after a <strong>department filter</strong>, interpreted by <strong>Llama via Ollama</strong>, while all percentages and merit aggregates are computed in <strong>deterministic Python arithmetic</strong>. Here a hashed bag-of-words vector of the same dimension stands in for the embedding model; the cosine ranking is real.
      </Notice>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard label="Documents" value={docs.length} icon={FileText} />
        <StatCard label="Indexed chunks" value={chunks} icon={Boxes} tone="royal" />
        <StatCard label="Enabled rules" value={enabled} icon={ToggleRight} tone="emerald" sub={`of ${rules.length} rules`} />
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">Last indexed</p>
          <p className="mt-2 font-display text-xl font-semibold text-ink-900">{timeAgo(indexedAt)}</p>
          <p className="mt-3 flex items-center gap-1 text-xs text-ink-500"><Clock className="h-3.5 w-3.5" />Re-index after bulk edits</p>
        </div>
        <StatCard label="Vector dimension" value={EMBEDDING_DIM} icon={Database} tone="violet" sub="all-MiniLM-L6-v2" />
      </div>

      <Tabs className="mb-6 w-fit max-w-full" value={tab} onChange={(t) => { setTab(t); setFocusRuleId(null) }}
        tabs={[{ value: 'docs', label: 'Policy Documents', count: docs.length }, { value: 'rules', label: 'Rules', count: rules.length }, { value: 'query', label: 'Test Policy Query' }]} />

      {tab === 'docs' && <PolicyDocsTab />}
      {tab === 'rules' && <RulesTab focusRuleId={focusRuleId} />}
      {tab === 'query' && <QueryTab onOpenRule={openRule} />}
    </div>
  )
}
