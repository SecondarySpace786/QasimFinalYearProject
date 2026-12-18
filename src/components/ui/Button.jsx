import { forwardRef } from 'react'
import { Link } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { cn } from '../../lib/utils'

const VARIANTS = {
  primary: 'bg-brand text-white shadow-sm hover:bg-brand/90 hover:shadow-lift',
  secondary: 'bg-brand-2 text-white shadow-sm hover:bg-brand-2/90 hover:shadow-lift',
  gold: 'bg-gold-500 text-ink-950 shadow-sm hover:bg-gold-400 hover:shadow-gold',
  outline: 'border border-ink-200 bg-white text-ink-800 hover:border-ink-300 hover:bg-ink-50',
  ghost: 'text-ink-600 hover:bg-ink-50 hover:text-ink-900',
  danger: 'bg-red-600 text-white shadow-sm hover:bg-red-700',
  'outline-light': 'border border-white/30 text-white hover:bg-white/10',
  link: 'text-brand-2 underline-offset-4 hover:underline px-0',
}
const SIZES = {
  xs: 'h-7 px-2.5 text-xs gap-1 rounded-lg',
  sm: 'h-9 px-3.5 text-sm gap-1.5 rounded-xl',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-6 text-base gap-2 rounded-xl',
  icon: 'h-9 w-9 rounded-xl justify-center',
}

/** Polymorphic button: renders <Link> when `to` is given, <a> for `href`. */
export const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', loading = false, icon: Icon, iconRight: IconRight, to, href, className, children, disabled, ...props },
  ref,
) {
  const classes = cn(
    'inline-flex select-none items-center justify-center whitespace-nowrap font-semibold transition-all duration-200',
    'active:scale-[.98] disabled:pointer-events-none disabled:opacity-50',
    VARIANTS[variant], SIZES[size], className,
  )
  const content = (
    <>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : Icon && <Icon className={size === 'xs' ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden />}
      {children}
      {IconRight && !loading && <IconRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />}
    </>
  )
  if (to) return <Link ref={ref} to={to} className={cn('group', classes)} {...props}>{content}</Link>
  if (href) return <a ref={ref} href={href} className={cn('group', classes)} {...props}>{content}</a>
  return (
    <button ref={ref} type="button" className={cn('group', classes)} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {content}
    </button>
  )
})

export function IconButton({ icon: Icon, label, className, ...props }) {
  return (
    <button type="button" aria-label={label} title={label} className={cn('inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink-500 transition hover:bg-ink-50 hover:text-ink-900', className)} {...props}>
      <Icon className="h-[18px] w-[18px]" aria-hidden />
    </button>
  )
}
