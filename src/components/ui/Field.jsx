import { forwardRef, useId } from 'react'
import { AlertCircle } from 'lucide-react'
import { cn } from '../../lib/utils'

/** Label + control + hint/error wrapper. Passes id and aria props to its child via render prop. */
export function Field({ label, required, error, hint, className, children, optional }) {
  const id = useId()
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="label">
          {label}
          {required && <span className="ml-0.5 text-red-500" aria-hidden>*</span>}
          {optional && <span className="ml-1.5 text-xs font-normal text-ink-400">(optional)</span>}
        </label>
      )}
      {children({ id, 'aria-invalid': Boolean(error) || undefined, 'aria-describedby': describedBy, 'aria-required': required || undefined })}
      {error ? (
        <p id={`${id}-err`} className="error-text" role="alert"><AlertCircle className="h-3.5 w-3.5" />{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="hint">{hint}</p>
      ) : null}
    </div>
  )
}

export const Input = forwardRef(function Input({ label, required, error, hint, className, inputClassName, optional, leading: Leading, ...props }, ref) {
  return (
    <Field label={label} required={required} error={error} hint={hint} className={className} optional={optional}>
      {(a11y) => (
        <div className="relative">
          {Leading && <Leading className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden />}
          <input ref={ref} {...a11y} {...props} className={cn('input', Leading && 'pl-9', error && 'input-error', inputClassName)} />
        </div>
      )}
    </Field>
  )
})

export function Select({ label, required, error, hint, className, options = [], placeholder = 'Select…', optional, ...props }) {
  return (
    <Field label={label} required={required} error={error} hint={hint} className={className} optional={optional}>
      {(a11y) => (
        <select {...a11y} {...props} className={cn('input pr-9', error && 'input-error')}>
          {placeholder !== null && <option value="">{placeholder}</option>}
          {options.map((o) => {
            const opt = typeof o === 'string' ? { value: o, label: o } : o
            return <option key={opt.value} value={opt.value} disabled={opt.disabled}>{opt.label}</option>
          })}
        </select>
      )}
    </Field>
  )
}

export function Textarea({ label, required, error, hint, className, rows = 4, optional, ...props }) {
  return (
    <Field label={label} required={required} error={error} hint={hint} className={className} optional={optional}>
      {(a11y) => <textarea rows={rows} {...a11y} {...props} className={cn('input resize-y', error && 'input-error')} />}
    </Field>
  )
}

export function Checkbox({ label, description, className, error, ...props }) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3">
        <input id={id} type="checkbox" className="mt-0.5 h-[18px] w-[18px] rounded-md border-ink-300 text-brand-2 transition focus:ring-brand-2/30" {...props} />
        <span className="text-sm">
          <span className="font-medium text-ink-800">{label}</span>
          {description && <span className="mt-0.5 block text-ink-500">{description}</span>}
        </span>
      </label>
      {error && <p className="error-text" role="alert"><AlertCircle className="h-3.5 w-3.5" />{error}</p>}
    </div>
  )
}

export function Toggle({ checked, onChange, label, description, disabled }) {
  return (
    <div className="flex items-center justify-between gap-4">
      {(label || description) && (
        <div>
          {label && <p className="text-sm font-medium text-ink-800">{label}</p>}
          {description && <p className="text-xs text-ink-500">{description}</p>}
        </div>
      )}
      <button
        type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn('relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-300 disabled:opacity-50', checked ? 'bg-emerald-600' : 'bg-ink-200')}
      >
        <span className={cn('inline-block h-5 w-5 rounded-full bg-white shadow transition-transform duration-300', checked ? 'translate-x-[22px]' : 'translate-x-0.5')} />
      </button>
    </div>
  )
}

export function RadioCards({ name, value, onChange, options, className }) {
  return (
    <div role="radiogroup" className={cn('grid gap-2', className)}>
      {options.map((o) => (
        <label key={o.value} className={cn('flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm transition', value === o.value ? 'border-brand-2 bg-brand-2/5 font-semibold text-ink-900 ring-1 ring-brand-2/30' : 'border-ink-200 text-ink-600 hover:border-ink-300')}>
          <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="h-4 w-4 border-ink-300 text-brand-2 focus:ring-brand-2/30" />
          {o.label}
        </label>
      ))}
    </div>
  )
}
