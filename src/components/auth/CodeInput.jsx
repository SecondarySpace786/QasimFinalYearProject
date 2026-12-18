import { useRef } from 'react'
import { cn } from '../../lib/utils'

/** Segmented numeric code input with paste support and auto-advance. */
export function CodeInput({ value, onChange, length = 6, invalid = false, disabled = false }) {
  const refs = useRef([])
  const digits = Array.from({ length }, (_, i) => value[i] || '')
  const focus = (i) => refs.current[Math.max(0, Math.min(length - 1, i))]?.focus()

  const write = (start, text) => {
    const clean = text.replace(/\D/g, '')
    if (!clean) return
    const next = [...digits]
    clean.slice(0, length - start).split('').forEach((d, k) => { next[start + k] = d })
    onChange(next.join(''))
    focus(start + clean.length)
  }

  const onKeyDown = (i) => (e) => {
    if (e.key === 'Backspace') {
      e.preventDefault()
      const next = [...digits]
      if (next[i]) next[i] = ''
      else if (i > 0) { next[i - 1] = ''; focus(i - 1) }
      onChange(next.join(''))
    } else if (e.key === 'ArrowLeft') focus(i - 1)
    else if (e.key === 'ArrowRight') focus(i + 1)
  }

  return (
    <fieldset className="flex justify-between gap-2"><legend className="sr-only">Verification code</legend>
      {digits.map((d, i) => (
        <input key={i} ref={(el) => { refs.current[i] = el }} value={d} inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'} maxLength={1} disabled={disabled}
          aria-label={`Digit ${i + 1} of ${length}`}
          onChange={(e) => write(i, e.target.value.slice(-1))}
          onKeyDown={onKeyDown(i)}
          onPaste={(e) => { e.preventDefault(); write(i, e.clipboardData.getData('text')) }}
          onFocus={(e) => e.target.select()}
          className={cn('h-14 w-full min-w-0 rounded-xl border-ink-200 text-center font-display text-2xl font-semibold text-ink-900 shadow-sm transition focus:border-brand-2 focus:ring-2 focus:ring-brand-2/20 disabled:bg-ink-50', invalid && 'border-red-400', d && 'border-brand-2/60 bg-brand-2/5')} />
      ))}
    </fieldset>
  )
}
