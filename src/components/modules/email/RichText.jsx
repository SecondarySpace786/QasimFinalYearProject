import { useRef } from 'react'
import { Bold, Braces, Italic, List } from 'lucide-react'
import { TEMPLATE_VARIABLES } from '../../../data/emailTemplates'
import { Dropdown, DropdownItem } from '../../ui/Overlay'

function inline(text, keyPrefix) {
  return text.split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g).filter(Boolean).map((part, i) => {
    const key = `${keyPrefix}-${i}`
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={key}>{part.slice(2, -2)}</strong>
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) return <em key={key}>{part.slice(1, -1)}</em>
    return <span key={key}>{part}</span>
  })
}

/** Renders the editor's markdown-like markup (**bold**, *italic*, "- " bullets) as safe React elements. */
export function EmailBody({ text = '', className }) {
  const blocks = []
  for (const line of text.split('\n')) {
    const bullet = /^\s*[-•]\s+(.*)$/.exec(line)
    const last = blocks.at(-1)
    if (bullet) {
      if (last?.type === 'ul') last.items.push(bullet[1])
      else blocks.push({ type: 'ul', items: [bullet[1]] })
    } else blocks.push({ type: 'p', text: line })
  }
  return (
    <div className={className}>
      {blocks.map((b, i) => (b.type === 'ul' ? (
        <ul key={i} className="my-1 list-disc space-y-0.5 pl-5">{b.items.map((it, j) => <li key={j}>{inline(it, `${i}-${j}`)}</li>)}</ul>
      ) : b.text.trim() ? <p key={i} className="min-h-[1.25rem]">{inline(b.text, String(i))}</p> : <div key={i} className="h-3" />))}
    </div>
  )
}

const TOOL = 'inline-flex h-8 items-center gap-1 rounded-lg px-2 text-ink-600 transition hover:bg-ink-100 hover:text-ink-900'

/** Textarea editor with a working formatting toolbar and a variable inserter. */
export function RichTextEditor({ value, onChange, label = 'Message', id, rows = 12 }) {
  const ref = useRef(null)

  const apply = (transform) => {
    const el = ref.current
    const { selectionStart: s, selectionEnd: e } = el
    const { text, cursorStart, cursorEnd } = transform(value.slice(0, s), value.slice(s, e), value.slice(e))
    onChange(text)
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(cursorStart, cursorEnd) })
  }
  const wrap = (mark, fallback) => apply((before, sel, after) => {
    const inner = sel || fallback
    return { text: `${before}${mark}${inner}${mark}${after}`, cursorStart: before.length + mark.length, cursorEnd: before.length + mark.length + inner.length }
  })
  const bullets = () => apply((before, sel, after) => {
    const lineStart = before.lastIndexOf('\n') + 1
    const head = before.slice(0, lineStart)
    const block = (before.slice(lineStart) + sel) || 'List item'
    const listed = block.split('\n').map((l) => (/^\s*-\s/.test(l) ? l : `- ${l}`)).join('\n')
    return { text: head + listed + after, cursorStart: head.length + listed.length, cursorEnd: head.length + listed.length }
  })
  const insertVar = (v) => apply((before, sel, after) => {
    const token = `{{${v}}}`
    return { text: before + token + after, cursorStart: before.length + token.length, cursorEnd: before.length + token.length }
  })

  return (
    <div className="overflow-hidden rounded-xl border border-ink-200 bg-white focus-within:border-brand-2 focus-within:ring-2 focus-within:ring-brand-2/20">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-ink-100 bg-ivory-50 px-1.5 py-1" role="toolbar" aria-label="Formatting">
        <button type="button" className={TOOL} onClick={() => wrap('**', 'bold text')} aria-label="Bold" title="Bold"><Bold className="h-4 w-4" /></button>
        <button type="button" className={TOOL} onClick={() => wrap('*', 'italic text')} aria-label="Italic" title="Italic"><Italic className="h-4 w-4" /></button>
        <button type="button" className={TOOL} onClick={bullets} aria-label="Bulleted list" title="Bulleted list"><List className="h-4 w-4" /></button>
        <span className="mx-1 h-5 w-px bg-ink-200" aria-hidden />
        <Dropdown align="left" width="w-60" trigger={({ toggle, open }) => (
          <button type="button" className={`${TOOL} text-xs font-medium`} onClick={toggle} aria-expanded={open} aria-haspopup="menu"><Braces className="h-4 w-4" />Insert variable</button>
        )}>
          {TEMPLATE_VARIABLES.map((v) => <DropdownItem key={v} onClick={() => insertVar(v)}><code className="text-xs">{`{{${v}}}`}</code></DropdownItem>)}
        </Dropdown>
      </div>
      <textarea ref={ref} id={id} aria-label={label} rows={rows} value={value} onChange={(e) => onChange(e.target.value)}
        className="block w-full resize-y border-0 px-3.5 py-3 font-mono text-[13px] leading-relaxed text-ink-800 focus:ring-0" />
    </div>
  )
}
