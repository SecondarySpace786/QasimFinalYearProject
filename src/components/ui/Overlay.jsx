import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, ChevronDown, Info, Mail, X, XCircle } from 'lucide-react'
import { cn, uid } from '../../lib/utils'
import { Button } from './Button'

/** Accessible modal with focus trap-lite, Esc to close and body scroll lock. */
export function Modal({ open, onClose, title, description, children, footer, size = 'md', icon: Icon }) {
  const panel = useRef(null)
  // Parents often pass an inline onClose; a ref keeps the open effect (and initial focus) from re-running on every render.
  const closeRef = useRef(onClose)
  useEffect(() => { closeRef.current = onClose }, [onClose])
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement
    const onKey = (e) => { if (e.key === 'Escape') closeRef.current?.() }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    const focusTimer = setTimeout(() => panel.current?.querySelector('input,select,textarea,button:not([data-close])')?.focus(), 60)
    return () => {
      clearTimeout(focusTimer)
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      prev?.focus?.()
    }
  }, [open])
  const widths = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl', full: 'max-w-6xl' }
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
          <motion.div className="absolute inset-0 bg-ink-950/50 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div ref={panel} className={cn('relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl', widths[size])}
            initial={{ opacity: 0, y: 32, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.98 }} transition={{ type: 'spring', stiffness: 380, damping: 32 }}>
            {title && (
              <div className="flex items-start gap-3 border-b border-ink-100 px-6 py-4">
                {Icon && <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ivory-200 text-brand"><Icon className="h-[18px] w-[18px]" /></span>}
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-lg font-semibold text-ink-900">{title}</h2>
                  {description && <p className="mt-0.5 text-sm text-ink-500">{description}</p>}
                </div>
                <button data-close onClick={onClose} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-50 hover:text-ink-700" aria-label="Close dialog"><X className="h-5 w-5" /></button>
              </div>
            )}
            <div className="overflow-y-auto px-6 py-5 scrollbar-thin">{children}</div>
            {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-ink-100 bg-ivory-50 px-6 py-3.5">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

export function ConfirmDialog({ open, onClose, onConfirm, title = 'Are you sure?', message, confirmLabel = 'Confirm', tone = 'danger', loading, children }) {
  return (
    <Modal open={open} onClose={onClose} size="sm">
      <div className="flex gap-4 pt-1">
        <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-full', tone === 'danger' ? 'bg-red-50 text-red-600' : 'bg-gold-50 text-gold-700')}>
          <AlertTriangle className="h-5 w-5" />
        </span>
        <div className="flex-1">
          <h2 className="font-display text-lg font-semibold">{title}</h2>
          {message && <p className="mt-1 text-sm text-ink-500">{message}</p>}
          {children}
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button variant={tone === 'danger' ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Modal>
  )
}

export function Drawer({ open, onClose, title, children, width = 'max-w-md' }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') onClose?.() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label={title}>
          <motion.div className="absolute inset-0 bg-ink-950/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside className={cn('absolute right-0 top-0 flex h-full w-full flex-col bg-white shadow-2xl', width)} initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', stiffness: 320, damping: 34 }}>
            <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
              <h2 className="font-semibold">{title}</h2>
              <button onClick={onClose} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-50" aria-label="Close panel"><X className="h-5 w-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto scrollbar-thin">{children}</div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

/* ---------------- Toasts ---------------- */
const ToastCtx = createContext(null)
const ICONS = { success: CheckCircle2, error: XCircle, info: Info, warning: AlertTriangle, email: Mail }
const ICON_TONE = { success: 'text-emerald-600 bg-emerald-50', error: 'text-red-600 bg-red-50', info: 'text-royal-600 bg-royal-50', warning: 'text-orange-600 bg-orange-50', email: 'text-gold-700 bg-gold-50' }

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const push = useCallback((type, title, description) => {
    const id = uid('t')
    setToasts((t) => [...t.slice(-3), { id, type, title, description }])
    setTimeout(() => dismiss(id), 4800)
  }, [dismiss])
  const api = useRef(null)
  api.current = {
    success: (t, d) => push('success', t, d), error: (t, d) => push('error', t, d),
    info: (t, d) => push('info', t, d), warning: (t, d) => push('warning', t, d), email: (t, d) => push('email', t, d),
  }
  const stable = useRef({
    success: (...a) => api.current.success(...a), error: (...a) => api.current.error(...a), info: (...a) => api.current.info(...a),
    warning: (...a) => api.current.warning(...a), email: (...a) => api.current.email(...a),
  })
  return (
    <ToastCtx.Provider value={stable.current}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2" aria-live="polite">
        <AnimatePresence>
          {toasts.map((t) => {
            const Icon = ICONS[t.type]
            return (
              <motion.div key={t.id} layout initial={{ opacity: 0, x: 40, scale: 0.96 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: 40 }}
                className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-ink-100 bg-white p-3.5 shadow-lift" role="status">
                <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full', ICON_TONE[t.type])}><Icon className="h-4 w-4" /></span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <p className="text-sm font-semibold text-ink-900">{t.title}</p>
                  {t.description && <p className="mt-0.5 text-xs text-ink-500">{t.description}</p>}
                </div>
                <button onClick={() => dismiss(t.id)} className="rounded p-0.5 text-ink-300 hover:text-ink-600" aria-label="Dismiss notification"><X className="h-4 w-4" /></button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  )
}

export const useToast = () => useContext(ToastCtx)

/* ---------------- Accordion & Dropdown ---------------- */
export function Accordion({ items, className }) {
  const [open, setOpen] = useState(0)
  return (
    <div className={cn('divide-y divide-ink-100 rounded-2xl border border-ink-100 bg-white', className)}>
      {items.map((item, i) => (
        <div key={item.q}>
          <button className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-medium text-ink-800 hover:text-ink-950" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
            {item.q}
            <ChevronDown className={cn('h-5 w-5 shrink-0 text-gold-600 transition-transform duration-300', open === i && 'rotate-180')} />
          </button>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }} className="overflow-hidden">
                <p className="px-5 pb-5 text-sm leading-relaxed text-ink-500">{item.a}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  )
}

export function Dropdown({ trigger, children, align = 'right', width = 'w-56' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const esc = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [])
  return (
    <div className="relative" ref={ref}>
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.97 }} transition={{ duration: 0.16 }}
            className={cn('absolute z-50 mt-2 overflow-hidden rounded-2xl border border-ink-100 bg-white py-1.5 shadow-lift', width, align === 'right' ? 'right-0' : 'left-0')} onClick={() => setOpen(false)}>
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function DropdownItem({ icon: Icon, children, onClick, danger, to, as }) {
  const Comp = as || 'button'
  return (
    <Comp to={to} onClick={onClick} className={cn('flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm transition hover:bg-ink-50', danger ? 'text-red-600' : 'text-ink-700')}>
      {Icon && <Icon className="h-4 w-4 opacity-70" />}{children}
    </Comp>
  )
}
