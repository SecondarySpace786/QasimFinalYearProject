import { useEffect, useRef } from 'react'
import { Terminal } from 'lucide-react'
import { cn } from '../../lib/utils'

const LEVEL = {
  ok: { tag: 'OK', cls: 'text-emerald-400' },
  info: { tag: 'INFO', cls: 'text-sky-300' },
  warn: { tag: 'WARN', cls: 'text-gold-300' },
  error: { tag: 'ERR', cls: 'text-red-400' },
  step: { tag: 'STEP', cls: 'text-ink-300' },
  head: { tag: '»', cls: 'text-white font-semibold' },
}

/** Terminal-style log viewer. Follows new lines while `live` is true. */
export function LogConsole({ logs, live = false, title = 'Agent log (simulated)', className, emptyText = 'No log entries yet.' }) {
  const box = useRef(null)
  useEffect(() => {
    if (live && box.current) box.current.scrollTop = box.current.scrollHeight
  }, [logs, live])
  return (
    <div className={cn('overflow-hidden rounded-xl border border-ink-800 bg-ink-950', className)}>
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3.5 py-2">
        <p className="flex items-center gap-2 text-xs font-medium text-ink-200"><Terminal className="h-3.5 w-3.5" aria-hidden />{title}</p>
        {live && <span className="flex items-center gap-1.5 text-[11px] text-emerald-400"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />streaming</span>}
      </div>
      <div ref={box} className="max-h-72 min-h-[7rem] overflow-y-auto px-3.5 py-2.5 font-mono text-[12px] leading-relaxed scrollbar-thin" role="log" aria-live={live ? 'polite' : 'off'}>
        {logs.length === 0 && <p className="text-ink-400">{emptyText}</p>}
        {logs.map((l, i) => {
          const lv = LEVEL[l.level] || LEVEL.info
          return (
            <p key={l.id || i} className="break-words text-ink-200">
              {l.time && <span className="mr-2 text-ink-500">{l.time}</span>}
              <span className={cn('mr-2 inline-block min-w-[2.5rem]', lv.cls)}>{lv.tag}</span>
              {l.msg}
            </p>
          )
        })}
      </div>
    </div>
  )
}
