import { useRef } from 'react'
import { Check, ImageOff, Upload } from 'lucide-react'
import { Button } from '../../ui/Button'
import { Badge } from '../../ui/Display'
import { useToast } from '../../ui/Overlay'
import { cn, formatBytes, readFileAsDataUrl } from '../../../lib/utils'
import { COLOR_PRESETS, contrastRatio, isHex } from './brandingUtils'

/** Image picker that stores a data URL, with a size limit and a remove action. */
export function ImageUpload({ label, value, onChange, maxBytes, hint, previewClass = 'h-16 w-16 object-contain', fallback }) {
  const input = useRef(null)
  const toast = useToast()
  const pick = async (file) => {
    if (!file) return
    if (!file.type.startsWith('image/')) return toast.error('Choose an image file (PNG, JPG, SVG or WebP)')
    if (file.size > maxBytes) return toast.error(`${label} is too large`, `Maximum ${formatBytes(maxBytes)}; this file is ${formatBytes(file.size)}`)
    onChange(await readFileAsDataUrl(file))
  }
  return (
    <div>
      <p className="label">{label}</p>
      <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-dashed border-ink-200 bg-ivory-50 p-4">
        <div className="flex min-h-16 min-w-16 items-center justify-center overflow-hidden rounded-xl bg-white ring-1 ring-ink-100">
          {value ? <img src={value} alt={`${label} preview`} className={previewClass} /> : fallback}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" icon={Upload} onClick={() => input.current?.click()}>{value ? 'Replace' : 'Upload'}</Button>
          {value && <Button size="sm" variant="ghost" icon={ImageOff} onClick={() => onChange('')}>Remove</Button>}
        </div>
        <input ref={input} type="file" accept="image/*" className="sr-only" aria-label={`Upload ${label}`} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
      </div>
      {hint && <p className="hint">{hint}</p>}
    </div>
  )
}

function ColorField({ label, value, onChange }) {
  return (
    <div>
      <p className="label">{label}</p>
      <div className="flex items-center gap-2">
        <input type="color" value={isHex(value) ? value : '#000000'} onChange={(e) => onChange(e.target.value.toUpperCase())} aria-label={`${label} picker`} className="h-10 w-12 cursor-pointer rounded-lg border border-ink-200 bg-white p-1" />
        <input value={value} onChange={(e) => onChange(e.target.value)} aria-label={`${label} hex value`} className={cn('input font-mono uppercase', !isHex(value) && 'input-error')} maxLength={7} />
      </div>
    </div>
  )
}

function ContrastBadge({ color }) {
  if (!isHex(color)) return <Badge tone="red">Invalid colour</Badge>
  const ratio = contrastRatio(color, '#FFFFFF')
  const tone = ratio >= 4.5 ? 'emerald' : ratio >= 3 ? 'gold' : 'red'
  const label = ratio >= 4.5 ? 'AA pass' : ratio >= 3 ? 'AA large text only' : 'Fails AA'
  return <Badge tone={tone}>{ratio}:1 white text · {label}</Badge>
}

export function ColorSettings({ primary, secondary, onChange }) {
  return (
    <div className="space-y-4">
      <div>
        <p className="label">Presets</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {COLOR_PRESETS.map((p) => {
            const active = p.primary === primary && p.secondary === secondary
            return (
              <button key={p.name} type="button" onClick={() => onChange({ primaryColor: p.primary, secondaryColor: p.secondary })} aria-pressed={active}
                className={cn('flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition', active ? 'border-brand-2 ring-1 ring-brand-2/30' : 'border-ink-100 hover:border-ink-300')}>
                <span className="flex shrink-0 overflow-hidden rounded-md ring-1 ring-ink-100"><span className="h-6 w-4" style={{ background: p.primary }} /><span className="h-6 w-4" style={{ background: p.secondary }} /></span>
                <span className="flex-1 text-ink-700">{p.name}</span>
                {active && <Check className="h-3.5 w-3.5 text-brand-2" />}
              </button>
            )
          })}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2"><ColorField label="Primary colour" value={primary} onChange={(primaryColor) => onChange({ primaryColor })} /><ContrastBadge color={primary} /></div>
        <div className="space-y-2"><ColorField label="Secondary colour" value={secondary} onChange={(secondaryColor) => onChange({ secondaryColor })} /><ContrastBadge color={secondary} /></div>
      </div>
    </div>
  )
}
