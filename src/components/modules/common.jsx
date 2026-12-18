/** Small building blocks shared by the admin module pages. */
import { useCallback, useEffect, useState } from 'react'
import { Info, LayoutGrid, Plus, Rows3, X } from 'lucide-react'
import { useToast } from '../ui/Overlay'
import { cn, downloadText, toCsv } from '../../lib/utils'

/** Runs async service calls with a busy key and toasts errors (ServiceError messages are user-facing). */
export function useRunner() {
  const toast = useToast()
  const [busy, setBusy] = useState(null)
  const run = useCallback(async (key, fn, success) => {
    setBusy(key)
    try {
      const result = await fn()
      const msg = typeof success === 'function' ? success(result) : success
      if (msg) toast.success(...[msg].flat())
      return { ok: true, result }
    } catch (err) {
      toast.error(err?.message || 'Something went wrong')
      return { ok: false }
    } finally {
      setBusy(null)
    }
  }, [toast])
  return { busy, run }
}

/** Brief simulated fetch so lists show their skeleton state like a real API call. */
export function useSimulatedLoad(ms = 450) {
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), ms)
    return () => clearTimeout(t)
  }, [ms])
  return loading
}

export function exportCsv(filename, rows, columns) {
  downloadText(filename, toCsv(rows, columns), 'text/csv')
}

const NOTICE_TONES = {
  violet: 'border-violet-100 bg-violet-50/70 text-violet-900',
  gold: 'border-gold-100 bg-gold-50 text-gold-700',
  royal: 'border-royal-100 bg-royal-50 text-royal-700',
  emerald: 'border-emerald-100 bg-emerald-50 text-emerald-700',
}

export function Notice({ icon: Icon = Info, tone = 'violet', title, children, className }) {
  return (
    <div className={cn('flex gap-3 rounded-2xl border p-4 text-sm', NOTICE_TONES[tone], className)} role="note">
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        <div className={cn('leading-relaxed opacity-90', title && 'mt-0.5')}>{children}</div>
      </div>
    </div>
  )
}

/** Free-text chips with add/remove (campuses, custom subjects…). */
export function ChipInput({ label, values, onChange, placeholder = 'Add and press Enter', hint }) {
  const [draft, setDraft] = useState('')
  const add = () => {
    const v = draft.trim()
    if (v && !values.includes(v)) onChange([...values, v])
    setDraft('')
  }
  return (
    <div>
      {label && <p className="label">{label}</p>}
      <div className="flex flex-wrap gap-1.5">
        {values.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-full bg-ink-50 py-1 pl-3 pr-1 text-xs font-medium text-ink-700 ring-1 ring-ink-100">
            {v}
            <button type="button" onClick={() => onChange(values.filter((x) => x !== v))} className="rounded-full p-0.5 text-ink-400 hover:bg-ink-100 hover:text-ink-700" aria-label={`Remove ${v}`}><X className="h-3 w-3" /></button>
          </span>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }} placeholder={placeholder} aria-label={label ? `Add ${label}` : placeholder} className="input" />
        <button type="button" onClick={add} className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border border-ink-200 px-3 text-sm font-medium text-ink-700 hover:bg-ink-50"><Plus className="h-4 w-4" />Add</button>
      </div>
      {hint && <p className="hint">{hint}</p>}
    </div>
  )
}

/** Multi-select rendered as toggle chips. */
export function ChipSelect({ label, options, values, onChange, error }) {
  const toggle = (o) => onChange(values.includes(o) ? values.filter((x) => x !== o) : [...values, o])
  return (
    <fieldset>
      {label && <legend className="label">{label}</legend>}
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const on = values.includes(o)
          return (
            <button key={o} type="button" aria-pressed={on} onClick={() => toggle(o)}
              className={cn('rounded-full px-3 py-1 text-xs font-medium ring-1 transition', on ? 'bg-brand-2 text-white ring-brand-2' : 'bg-white text-ink-600 ring-ink-200 hover:ring-ink-300')}>
              {o}
            </button>
          )
        })}
      </div>
      {error && <p className="error-text" role="alert">{error}</p>}
    </fieldset>
  )
}

export const weightsTotal = (w = {}) => (Number(w.matric) || 0) + (Number(w.inter) || 0) + (Number(w.test) || 0)

/** Matric / Intermediate / Entry-test weight editor with a running total that must equal 100. */
export function WeightsEditor({ value, onChange, showTest = true }) {
  const total = weightsTotal(value)
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value === '' ? '' : Number(e.target.value) })
  const fields = [['matric', 'Matric %'], ['inter', 'Intermediate %'], ...(showTest ? [['test', 'Entry test %']] : [])]
  return (
    <div>
      <div className="grid grid-cols-3 gap-2">
        {fields.map(([k, l]) => (
          <label key={k} className="block">
            <span className="mb-1 block text-xs font-medium text-ink-500">{l}</span>
            <input type="number" min={0} max={100} value={value[k] ?? 0} onChange={set(k)} className="input" />
          </label>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-3">
        <div className="flex h-2 flex-1 overflow-hidden rounded-full bg-ink-100" aria-hidden>
          <span className="bg-brand" style={{ width: `${Math.min(100, value.matric || 0)}%` }} />
          <span className="bg-brand-2" style={{ width: `${Math.min(100, value.inter || 0)}%` }} />
          <span className="bg-gold-500" style={{ width: `${Math.min(100, value.test || 0)}%` }} />
        </div>
        <output className={cn('text-xs font-semibold', total === 100 ? 'text-emerald-700' : 'text-red-600')}>Total {total}% {total === 100 ? '✓' : '(must be 100)'}</output>
      </div>
    </div>
  )
}

export function ViewToggle({ value, onChange }) {
  const opts = [['cards', LayoutGrid, 'Card view'], ['table', Rows3, 'Table view']]
  return (
    <fieldset className="flex rounded-xl border border-ink-200 bg-white p-0.5">
      <legend className="sr-only">View mode</legend>
      {opts.map(([v, Icon, label]) => (
        <button key={v} type="button" onClick={() => onChange(v)} aria-pressed={value === v} aria-label={label} title={label}
          className={cn('rounded-lg p-2 transition', value === v ? 'bg-ink-900 text-white' : 'text-ink-500 hover:bg-ink-50')}>
          <Icon className="h-4 w-4" />
        </button>
      ))}
    </fieldset>
  )
}

/** Compact select for filter bars (keeps an accessible label without visual clutter). */
export function FilterSelect({ label, value, onChange, options, allLabel = 'All' }) {
  return (
    <label className="block min-w-[9rem]">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="input py-2" aria-label={label}>
        <option value="">{allLabel}</option>
        {options.map((o) => {
          const opt = typeof o === 'string' ? { value: o, label: o } : o
          return <option key={opt.value} value={opt.value}>{opt.label}</option>
        })}
      </select>
    </label>
  )
}

export const formatPkr = (n) => `PKR ${Number(n || 0).toLocaleString('en-PK')}`

/** Compact on/off switch with an accessible label only (for table rows and cards). */
export function Switch({ checked, onChange, label, disabled }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} title={label} disabled={disabled} onClick={() => onChange(!checked)}
      className={cn('relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-300 disabled:opacity-50', checked ? 'bg-emerald-600' : 'bg-ink-200')}>
      <span className={cn('inline-block h-5 w-5 rounded-full bg-white shadow transition-transform duration-300', checked ? 'translate-x-[22px]' : 'translate-x-0.5')} />
    </button>
  )
}
