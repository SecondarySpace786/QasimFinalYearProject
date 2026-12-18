import { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, ChevronLeft, ChevronRight, Eye, EyeOff, Search, X } from 'lucide-react'
import { PASSWORD_RULES, passwordStrength } from '../../lib/validators'
import { cn } from '../../lib/utils'
import { Field } from './Field'

/** Password input with show/hide; long passwords and password managers are supported (no maxLength, standard autocomplete). */
export function PasswordField({ label = 'Password', value, onChange, error, autoComplete = 'current-password', showStrength = false, required = true, name = 'password', className, hint }) {
  const [visible, setVisible] = useState(false)
  const strength = passwordStrength(value || '')
  return (
    <div className={className}>
      <Field label={label} required={required} error={error} hint={hint}>
        {(a11y) => (
          <div className="relative">
            <input {...a11y} name={name} type={visible ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={autoComplete} className={cn('input pr-11', error && 'input-error')} />
            <button type="button" onClick={() => setVisible((v) => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-ink-400 hover:bg-ink-50 hover:text-ink-700" aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible}>
              {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        )}
      </Field>
      {showStrength && (
        <div className="mt-3 space-y-2.5" aria-live="polite">
          <div className="flex items-center gap-3">
            <div className="flex flex-1 gap-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-100">
                  <motion.div className={cn('h-full', strength.color)} initial={false} animate={{ width: (strength.score / strength.max) * 5 > i ? '100%' : '0%' }} transition={{ duration: 0.3 }} />
                </div>
              ))}
            </div>
            <span className="w-20 text-right text-xs font-semibold text-ink-600">{value ? strength.label : ''}</span>
          </div>
          <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
            {PASSWORD_RULES.map((r) => {
              const ok = r.test(value || '')
              return (
                <li key={r.id} className={cn('flex items-center gap-1.5 text-xs transition-colors', ok ? 'text-emerald-700' : 'text-ink-400')}>
                  <span className={cn('flex h-4 w-4 items-center justify-center rounded-full transition-colors', ok ? 'bg-emerald-100' : 'bg-ink-100')}>
                    {ok ? <Check className="h-3 w-3" /> : <X className="h-2.5 w-2.5" />}
                  </span>
                  {r.label}
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}

export function SearchInput({ value, onChange, placeholder = 'Search…', className }) {
  return (
    <div className={cn('relative', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="input pl-9" />
    </div>
  )
}

export function Pagination({ page, pageCount, onPage, total, pageSize }) {
  if (pageCount <= 1) return total ? <p className="px-5 py-3 text-xs text-ink-400">{total} record{total === 1 ? '' : 's'}</p> : null
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1).filter((p) => p === 1 || p === pageCount || Math.abs(p - page) <= 1)
  return (
    <nav className="flex flex-wrap items-center justify-between gap-3 px-5 py-3" aria-label="Pagination">
      <p className="text-xs text-ink-400">Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}</p>
      <div className="flex items-center gap-1">
        <button className="rounded-lg p-1.5 text-ink-500 hover:bg-ink-50 disabled:opacity-40" disabled={page === 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></button>
        {pages.map((p, i) => (
          <span key={p} className="flex items-center">
            {i > 0 && p - pages[i - 1] > 1 && <span className="px-1 text-ink-300">…</span>}
            <button onClick={() => onPage(p)} aria-current={p === page ? 'page' : undefined} className={cn('h-8 min-w-8 min-w-[2rem] rounded-lg px-2 text-sm font-medium transition', p === page ? 'bg-brand text-white' : 'text-ink-600 hover:bg-ink-50')}>{p}</button>
          </span>
        ))}
        <button className="rounded-lg p-1.5 text-ink-500 hover:bg-ink-50 disabled:opacity-40" disabled={page === pageCount} onClick={() => onPage(page + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></button>
      </div>
    </nav>
  )
}

/** Paginates any array; resets to page 1 when the source length changes. */
export function usePagination(items, pageSize = 10) {
  const [page, setPage] = useState(1)
  const [seenLength, setSeenLength] = useState(items.length)
  if (seenLength !== items.length) {
    setSeenLength(items.length)
    setPage(1)
  }
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize))
  const safe = Math.min(page, pageCount)
  return { page: safe, setPage, pageCount, pageItems: items.slice((safe - 1) * pageSize, safe * pageSize), total: items.length, pageSize }
}
