import { useState } from 'react'
import { Building, CalendarRange, Eye, Link2, Palette, RotateCcw, Save, ScrollText } from 'lucide-react'
import { Crest } from '../../components/brand/Brand'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader, PageHeader } from '../../components/ui/Display'
import { Input, Textarea } from '../../components/ui/Field'
import { ConfirmDialog } from '../../components/ui/Overlay'
import { ChipInput, Notice, useRunner } from '../../components/modules/common'
import { BrandPreview } from '../../components/modules/branding/BrandPreview'
import { ColorSettings, ImageUpload } from '../../components/modules/branding/BrandingFields'
import { isHex } from '../../components/modules/branding/brandingUtils'
import { DEFAULT_UNIVERSITY } from '../../config/university.default'
import { saveUniversity } from '../../services/adminService'
import { EMAIL_RE } from '../../lib/validators'
import { useDb } from '../../store/db'

const SOCIAL = [['facebook', 'Facebook'], ['x', 'X (Twitter)'], ['linkedin', 'LinkedIn'], ['youtube', 'YouTube']]
const isUrl = (v) => !v || /^https?:\/\/\S+\.\S+/.test(v)

function validate(u) {
  const e = {}
  if (!u.name.trim()) e.name = 'University name is required'
  if (!u.shortName.trim()) e.shortName = 'Short name is required'
  else if (u.shortName.trim().length > 8) e.shortName = 'Keep it to 8 characters or fewer'
  if (!EMAIL_RE.test(u.email)) e.email = 'Enter a valid email address'
  if (!isUrl(u.website)) e.website = 'Enter a full URL starting with https://'
  if (!isHex(u.primaryColor) || !isHex(u.secondaryColor)) e.colors = 'Colours must be 6-digit hex values'
  if (!u.admissionOpens) e.admissionOpens = 'Required'
  if (!u.admissionCloses) e.admissionCloses = 'Required'
  else if (u.admissionOpens && u.admissionCloses <= u.admissionOpens) e.admissionCloses = 'Must be after the opening date'
  if (!u.campuses.length) e.campuses = 'Add at least one campus'
  SOCIAL.forEach(([k]) => { if (!isUrl(u.social?.[k])) e[`social_${k}`] = 'Enter a full URL' })
  return e
}

export default function Branding() {
  const saved = useDb((db) => db.university)
  const [u, setU] = useState(() => structuredClone(saved))
  const [errors, setErrors] = useState({})
  const [resetOpen, setResetOpen] = useState(false)
  const { busy, run } = useRunner()
  const dirty = JSON.stringify(u) !== JSON.stringify(saved)
  const set = (patch) => setU((x) => ({ ...x, ...patch }))
  const text = (k) => ({ value: u[k] ?? '', onChange: (e) => set({ [k]: e.target.value }), error: errors[k] })

  const save = async () => {
    const e = validate(u)
    setErrors(e)
    if (Object.keys(e).length) return
    await run('save', () => saveUniversity({ ...u, name: u.name.trim(), shortName: u.shortName.trim() }), ['Branding saved', 'Colours and content are now live across the portal'])
  }
  const reset = async () => {
    const next = { ...structuredClone(DEFAULT_UNIVERSITY), id: saved.id }
    const { ok } = await run('reset', () => saveUniversity(next), 'Branding reset to defaults')
    if (ok) { setU(next); setErrors({}) }
    setResetOpen(false)
  }

  return (
    <div>
      <PageHeader eyebrow="Administration" title="University Configuration & Branding" subtitle="Every university-specific detail shown on the public site, applicant portal and emails comes from here."
        actions={<>
          <Button variant="outline" icon={RotateCcw} onClick={() => setResetOpen(true)}>Reset to defaults</Button>
          {dirty && <Button variant="ghost" onClick={() => { setU(structuredClone(saved)); setErrors({}) }}>Discard changes</Button>}
          <Button icon={Save} loading={busy === 'save'} disabled={!dirty} onClick={save}>Save branding</Button>
        </>} />

      <Notice icon={Building} tone="royal" className="mb-6">AgentAdmit is white-label and multi-university ready: each institution keeps its own configuration record (see the university selector at administrator registration). This page edits the configuration of the university you administer.</Notice>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <Card>
            <CardHeader icon={Building} title="Identity" />
            <div className="card-pad grid gap-4 sm:grid-cols-6">
              <Input className="sm:col-span-4" label="University name" required {...text('name')} />
              <Input className="sm:col-span-2" label="Short name" required {...text('shortName')} />
              <Input className="sm:col-span-6" label="Tagline" {...text('tagline')} />
              <Textarea className="sm:col-span-6" label="Description" rows={3} {...text('description')} />
              <Input className="sm:col-span-6" label="Address" {...text('address')} />
              <Input className="sm:col-span-2" label="Website" type="url" {...text('website')} />
              <Input className="sm:col-span-2" label="Admissions email" type="email" required {...text('email')} />
              <Input className="sm:col-span-2" label="Phone" type="tel" {...text('phone')} />
            </div>
          </Card>

          <Card>
            <CardHeader icon={Palette} title="Logo, banner & colours" subtitle="Colours are applied globally the moment you save." />
            <div className="card-pad space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <ImageUpload label="Logo" value={u.logo} onChange={(logo) => set({ logo })} maxBytes={300 * 1024} hint="PNG/SVG up to 300 KB. Without a logo a crest is generated from the short name."
                  fallback={<Crest shortName={u.shortName || 'U'} primary={isHex(u.primaryColor) ? u.primaryColor : '#0B1F3A'} className="h-14 w-14" />} />
                <ImageUpload label="Hero banner" value={u.banner} onChange={(banner) => set({ banner })} maxBytes={600 * 1024} previewClass="h-16 w-28 object-cover" hint="Wide image up to 600 KB, shown behind the landing-page hero."
                  fallback={<span className="px-3 text-[11px] text-ink-400">Default illustration</span>} />
              </div>
              <ColorSettings primary={u.primaryColor} secondary={u.secondaryColor} onChange={set} />
              {errors.colors && <p className="error-text" role="alert">{errors.colors}</p>}
            </div>
          </Card>

          <Card>
            <CardHeader icon={CalendarRange} title="Admission cycle & campuses" subtitle="Usually set by activating a session under Admission Sessions." />
            <div className="card-pad grid gap-4 sm:grid-cols-2">
              <Input label="Session" {...text('session')} />
              <Input label="Academic year" {...text('academicYear')} />
              <Input label="Admissions open" type="date" {...text('admissionOpens')} />
              <Input label="Admissions close" type="date" {...text('admissionCloses')} />
              <div className="sm:col-span-2">
                <ChipInput label="Campuses" values={u.campuses} onChange={(campuses) => set({ campuses })} placeholder="Add a campus and press Enter" />
                {errors.campuses && <p className="error-text" role="alert">{errors.campuses}</p>}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader icon={ScrollText} title="Policies & footer" />
            <div className="card-pad space-y-4">
              <Textarea label="Admission policies" rows={4} {...text('policies')} hint="Shown on the landing page and the application declaration step." />
              <Input label="Footer text" {...text('footerText')} />
            </div>
          </Card>

          <Card>
            <CardHeader icon={Link2} title="Social links" />
            <div className="card-pad grid gap-4 sm:grid-cols-2">
              {SOCIAL.map(([k, l]) => (
                <Input key={k} label={l} type="url" value={u.social?.[k] || ''} error={errors[`social_${k}`]} placeholder="https://"
                  onChange={(e) => set({ social: { ...u.social, [k]: e.target.value } })} />
              ))}
            </div>
          </Card>
        </div>

        <aside className="xl:sticky xl:top-24 xl:self-start">
          <div className="mb-2 flex items-center justify-between">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-500"><Eye className="h-3.5 w-3.5" />Live preview</p>
            {dirty && <span className="text-xs font-medium text-gold-700">Unsaved changes</span>}
          </div>
          <BrandPreview u={{ ...u, primaryColor: isHex(u.primaryColor) ? u.primaryColor : saved.primaryColor, secondaryColor: isHex(u.secondaryColor) ? u.secondaryColor : saved.secondaryColor }} />
        </aside>
      </div>

      <ConfirmDialog open={resetOpen} onClose={() => setResetOpen(false)} loading={busy === 'reset'} title="Reset branding to defaults?" confirmLabel="Reset branding"
        message="Name, contact details, colours, logo, banner, dates, campuses and links will be replaced with the default demonstration values. This takes effect immediately." onConfirm={reset} />
    </div>
  )
}
