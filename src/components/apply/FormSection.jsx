import { cn } from '../../lib/utils'

/** Titled card used to group related fields inside a wizard step. */
export function FormSection({ title, description, action, children, className }) {
  return (
    <section className={cn('card card-pad', className)}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-ink-900">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-ink-500">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

export const Grid = ({ children, cols = 'sm:grid-cols-2 lg:grid-cols-3' }) => <div className={cn('grid gap-4', cols)}>{children}</div>
