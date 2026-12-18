import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Bot, Cpu, Filter, ListChecks, MessageSquare, Search, Sparkles } from 'lucide-react'
import { Button } from '../../ui/Button'
import { Badge, Card, CardHeader, EmptyState, SimulatedTag } from '../../ui/Display'
import { Input, Select } from '../../ui/Field'
import { queryPolicies } from '../../../services/adminService'
import { useDb } from '../../../store/db'
import { cn } from '../../../lib/utils'
import { useRunner } from '../common'

const EXAMPLES = [
  'What is the minimum percentage for BS Computer Science?',
  'How is the merit aggregate calculated for computing?',
  'Is there an age limit for morning programmes?',
  'Which documents are mandatory?',
  'What ECAT score is needed for Electrical Engineering?',
  'How many seats are reserved for Hafiz-e-Quran?',
]

const PIPELINE = [
  { icon: MessageSquare, label: 'Query' },
  { icon: Cpu, label: 'Embed (384-d)' },
  { icon: Filter, label: 'Department filter' },
  { icon: ListChecks, label: 'Cosine rank top-K' },
  { icon: Bot, label: 'LLM interprets' },
]

function PipelineVisual({ step }) {
  return (
    <ol className="flex flex-wrap items-center gap-1.5" aria-label="Retrieval pipeline">
      {PIPELINE.map((s, i) => {
        const done = step > i
        const active = step === i
        return (
          <li key={s.label} className="flex items-center gap-1.5">
            <motion.span animate={{ scale: active ? 1.05 : 1 }} className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition-colors',
              done ? 'bg-emerald-50 text-emerald-700 ring-emerald-100' : active ? 'bg-brand text-white ring-brand' : 'bg-white text-ink-400 ring-ink-100')}>
              <s.icon className="h-3.5 w-3.5" aria-hidden />{s.label}
            </motion.span>
            {i < PIPELINE.length - 1 && <ArrowRight className={cn('h-3.5 w-3.5', done ? 'text-emerald-500' : 'text-ink-200')} aria-hidden />}
          </li>
        )
      })}
    </ol>
  )
}

export function QueryTab({ onOpenRule }) {
  const departments = useDb((db) => db.departments)
  const rules = useDb((db) => db.rules)
  const [query, setQuery] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [topK, setTopK] = useState(5)
  const [step, setStep] = useState(-1)
  const [result, setResult] = useState(null)
  const { busy, run } = useRunner()

  const ask = async (text = query) => {
    if (!text.trim()) return
    setQuery(text)
    setResult(null)
    setStep(0)
    const ticker = setInterval(() => setStep((s) => Math.min(s + 1, PIPELINE.length - 1)), 180)
    const { ok, result: res } = await run('query', () => queryPolicies(text, departmentId, topK))
    clearInterval(ticker)
    setStep(ok ? PIPELINE.length : -1)
    if (ok) setResult(res)
  }

  const refRules = result ? [...new Set(result.refs.map((r) => r.ruleId))].map((id) => rules.find((r) => r.id === id)).filter(Boolean) : []
  const maxScore = result?.refs[0]?.score || 1

  return (
    <div className="space-y-6">
      <Card className="card-pad">
        <form className="grid gap-3 md:grid-cols-[minmax(0,1fr)_14rem_7rem_auto] md:items-end" onSubmit={(e) => { e.preventDefault(); ask() }}>
          <Input label="Policy question" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ask the knowledge base a question…" leading={Search} />
          <Select label="Department filter" placeholder="All departments" options={departments.map((d) => ({ value: d.id, label: d.name }))} value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} />
          <Input label="Top-K" type="number" min={1} max={10} value={topK} onChange={(e) => setTopK(Math.max(1, Math.min(10, Number(e.target.value) || 1)))} />
          <Button type="submit" icon={Sparkles} loading={busy === 'query'} disabled={!query.trim()}>Run query</Button>
        </form>
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="text-xs font-medium text-ink-400">Try:</span>
          {EXAMPLES.map((ex) => (
            <button key={ex} type="button" onClick={() => ask(ex)} className="rounded-full bg-ivory-200 px-3 py-1 text-xs text-ink-700 transition hover:bg-gold-100">{ex}</button>
          ))}
        </div>
        <div className="mt-5 border-t border-ink-50 pt-4"><PipelineVisual step={step} /></div>
      </Card>

      {!result && busy !== 'query' && (
        <Card><EmptyState icon={Search} title="Ask a policy question" description="Retrieved chunks, their cosine similarity and the rules they come from will appear here." /></Card>
      )}

      {result && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="space-y-6">
            <Card>
              <CardHeader icon={Bot} title="Simulated answer" subtitle="Llama via Ollama would phrase this from the retrieved chunks" action={<SimulatedTag />} />
              <p className="card-pad text-sm leading-relaxed text-ink-700">{result.answer}</p>
            </Card>
            <Card>
              <CardHeader title="Rule references" subtitle="Click a rule to open it" />
              {refRules.length === 0 ? <p className="card-pad text-sm text-ink-500">No rules referenced.</p> : (
                <ul className="divide-y divide-ink-50">
                  {refRules.map((r) => (
                    <li key={r.id}>
                      <button type="button" onClick={() => onOpenRule(r.id)} className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left hover:bg-ivory-50 sm:px-6">
                        <span><span className="block text-sm font-semibold text-ink-800">{r.title}</span><span className="text-xs text-ink-400">{r.category} · v{r.version}</span></span>
                        <ArrowRight className="h-4 w-4 text-ink-300" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
          <Card>
            <CardHeader title="Retrieved chunks" subtitle={`Ranked by cosine similarity · top ${topK}`} action={<SimulatedTag />} />
            {result.refs.length === 0 ? <p className="card-pad text-sm text-ink-500">No chunk scored above zero for this query.</p> : (
              <ol className="divide-y divide-ink-50">
                {result.refs.map((c, i) => (
                  <motion.li key={c.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }} className="px-5 py-4 sm:px-6">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs font-semibold text-ink-500">#{i + 1} · {c.title}</p>
                      <Badge tone={c.departmentId ? 'royal' : 'neutral'}>{c.departmentId ? departments.find((d) => d.id === c.departmentId)?.code : 'General'}</Badge>
                    </div>
                    <p className="mt-1.5 text-sm text-ink-700">{c.text}</p>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-100">
                        <motion.div className="h-full rounded-full bg-brand-2" initial={{ width: 0 }} animate={{ width: `${(c.score / maxScore) * 100}%` }} transition={{ duration: 0.6, delay: i * 0.06 }} />
                      </div>
                      <span className="w-16 text-right font-mono text-xs text-ink-600">{c.score.toFixed(3)}</span>
                    </div>
                  </motion.li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      )}
    </div>
  )
}
