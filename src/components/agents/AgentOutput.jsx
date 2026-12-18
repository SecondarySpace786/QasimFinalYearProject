import { useState } from 'react'
import { Braces, Check, Sparkles, X } from 'lucide-react'
import { DOCUMENT_TYPES } from '../../config/constants'
import { cn } from '../../lib/utils'
import { Badge, ProgressBar } from '../ui/Display'

const docName = (key, fallback) => DOCUMENT_TYPES.find((t) => t.key === key)?.name || fallback

const riskTone = (risk, threshold = 60) => (risk >= threshold ? 'red' : risk >= threshold * 0.6 ? 'gold' : 'emerald')

const PassFail = ({ pass, yes = 'Pass', no = 'Fail' }) => (pass
  ? <Badge tone="emerald"><Check className="h-3 w-3" aria-hidden />{yes}</Badge>
  : <Badge tone="red"><X className="h-3 w-3" aria-hidden />{no}</Badge>)

function TableWrap({ children }) {
  return <div className="overflow-x-auto rounded-xl border border-ink-100"><table className="table-base">{children}</table></div>
}

function IntegrityOutput({ output }) {
  return (
    <div className="space-y-3">
      <TableWrap>
        <thead><tr><th>Document</th><th>Opens</th><th>ELA residual</th><th>Metadata</th><th>Layout</th><th>Risk</th></tr></thead>
        <tbody>
          {output.documents.map((d) => (
            <tr key={d.key}>
              <td><p className="font-medium text-ink-800">{docName(d.key, d.name)}</p>{d.findings.length > 0 && <p className="mt-0.5 max-w-xs text-xs text-orange-700">{d.findings.join('; ')}</p>}</td>
              <td><PassFail pass={!d.corrupt && !d.encrypted} yes="Yes" no={d.encrypted ? 'Protected' : 'Corrupt'} /></td>
              <td className="tabular-nums">{d.ela}</td>
              <td className="max-w-[10rem] truncate text-xs" title={d.metadata}>{d.metadata}</td>
              <td><PassFail pass={d.layoutOk} yes="Consistent" no="Anomaly" /></td>
              <td><Badge tone={riskTone(d.risk, output.threshold)}>{d.risk}/100</Badge></td>
            </tr>
          ))}
        </tbody>
      </TableWrap>
      {output.missing?.length > 0 && <p className="text-sm text-orange-700">Missing mandatory documents: {output.missing.join(', ')}</p>}
    </div>
  )
}

function ExtractionOutput({ output, minConfidence = 0.75 }) {
  const [raw, setRaw] = useState(false)
  const entries = Object.entries(output.extracted || {})
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button type="button" onClick={() => setRaw((r) => !r)} aria-pressed={raw} className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 px-2.5 py-1 text-xs font-medium text-ink-600 hover:bg-ink-50">
          <Braces className="h-3.5 w-3.5" aria-hidden />{raw ? 'Formatted view' : 'Raw JSON'}
        </button>
      </div>
      {raw ? (
        <pre className="max-h-96 overflow-auto rounded-xl bg-ink-950 p-4 text-[12px] leading-relaxed text-emerald-400 scrollbar-thin">{JSON.stringify(output.extracted, null, 2)}</pre>
      ) : entries.map(([key, e]) => (
        <div key={key} className="rounded-xl border border-ink-100 p-4">
          <p className="mb-3 text-sm font-semibold text-ink-800">{e.documentType}</p>
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {Object.entries(e.fields).map(([f, v]) => (
              <div key={f}>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <dt className="text-xs uppercase tracking-wide text-ink-400">{f.replace(/([A-Z])/g, ' $1')}</dt>
                  <dd className={cn('truncate font-medium', v.confidence < minConfidence ? 'text-orange-700' : 'text-ink-800')}>{String(v.value ?? '—')}</dd>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <ProgressBar value={v.confidence * 100} className="h-1.5" tone={v.confidence < minConfidence ? 'bg-orange-500' : 'bg-brand-2'} label={`${f} confidence`} />
                  <span className="w-10 text-right text-[11px] tabular-nums text-ink-500">{Math.round(v.confidence * 100)}%</span>
                </div>
              </div>
            ))}
          </dl>
          {e.subjects && (
            <div className="mt-4"><TableWrap>
              <thead><tr><th>Subject</th><th className="text-right">Obtained</th><th className="text-right">Total</th></tr></thead>
              <tbody>{e.subjects.map((s) => <tr key={s.subject}><td>{s.subject}</td><td className="text-right tabular-nums">{s.obtained}</td><td className="text-right tabular-nums">{s.total}</td></tr>)}</tbody>
            </TableWrap></div>
          )}
        </div>
      ))}
    </div>
  )
}

function CrossVerifyOutput({ output }) {
  return (
    <TableWrap>
      <thead><tr><th>Field</th><th>Form</th><th>Extracted</th><th>Method</th><th className="text-right">Score</th><th>Verdict</th></tr></thead>
      <tbody>
        {output.checks.map((c) => (
          <tr key={c.field} className={c.verdict === 'mismatch' ? 'bg-red-50/50' : undefined}>
            <td className="font-medium text-ink-800">{c.field}</td>
            <td>{String(c.formValue ?? '—')}</td>
            <td>{String(c.extractedValue ?? '—')}</td>
            <td className="whitespace-nowrap text-xs">{c.method}{c.llm && <Badge tone="violet" className="ml-1.5"><Sparkles className="h-3 w-3" aria-hidden />LLM consulted</Badge>}</td>
            <td className="text-right tabular-nums">{c.score}</td>
            <td><PassFail pass={c.verdict === 'match'} yes="Match" no="Mismatch" /></td>
          </tr>
        ))}
      </tbody>
    </TableWrap>
  )
}

function EligibilityOutput({ output }) {
  const w = output.weights || {}
  return (
    <div className="space-y-4">
      <ul className="divide-y divide-ink-50 rounded-xl border border-ink-100">
        {output.criteria.map((c) => (
          <li key={c.label} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
            <span><span className="font-medium text-ink-800">{c.label}</span><span className="ml-2 text-ink-500">{c.detail}</span></span>
            <span className="flex items-center gap-2"><code className="text-[11px] text-ink-400">{c.ruleId}</code><PassFail pass={c.pass} /></span>
          </li>
        ))}
      </ul>
      <div className="rounded-xl bg-ivory-50 p-4 text-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">Aggregate formula (deterministic)</p>
        <p className="mt-1 font-mono text-[13px] text-ink-800">
          {w.matric}% × {output.matricPct} + {w.inter}% × {output.interPct} + {w.test}% × {output.testPct} = <strong>{output.aggregate}</strong>
        </p>
      </div>
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-400">Retrieved policy references</p>
        <ul className="space-y-2">
          {output.references.map((r) => (
            <li key={r.id} className="rounded-xl border border-ink-100 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink-800">{r.title} <span className="font-normal text-ink-400">· {r.category}</span></p>
                <Badge tone="royal">cosine {Number(r.score).toFixed(3)}</Badge>
              </div>
              <p className="mt-1 line-clamp-3 text-xs text-ink-500">{r.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

const RENDERERS = { integrity: IntegrityOutput, extraction: ExtractionOutput, crossverify: CrossVerifyOutput, eligibility: EligibilityOutput }

/** Detailed output view for one agent's result; tolerant of empty output (skipped/failed runs). */
export function AgentOutput({ agentId, result, config }) {
  const Comp = RENDERERS[agentId]
  const out = result?.output || {}
  const hasData = { integrity: out.documents, extraction: out.extracted && Object.keys(out.extracted).length, crossverify: out.checks?.length, eligibility: out.criteria }[agentId]
  if (!Comp || !hasData) return <p className="text-sm text-ink-500">No structured output for this run.</p>
  return <Comp output={out} minConfidence={config?.minFieldConfidence} />
}
