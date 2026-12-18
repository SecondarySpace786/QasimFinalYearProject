import { CalendarDays, Globe, Mail, MapPin, Phone } from 'lucide-react'
import { UniversityLogo } from '../../brand/Brand'
import { formatDate } from '../../../lib/utils'

const darken = { backgroundImage: 'linear-gradient(120deg, rgba(0,0,0,.55), rgba(0,0,0,.25))' }

/** Miniature landing page + dashboard rendered from unsaved branding values. */
export function BrandPreview({ u }) {
  const primary = u.primaryColor
  const secondary = u.secondaryColor
  return (
    <div className="overflow-hidden rounded-2xl border border-ink-100 bg-ivory text-[11px] shadow-card" aria-label="Live branding preview">
      <div className="flex items-center justify-between gap-2 bg-white px-3 py-2 shadow-sm">
        <div className="flex min-w-0 items-center gap-2">
          <UniversityLogo university={u} className="h-7 w-7 shrink-0" />
          <div className="min-w-0 leading-tight">
            <p className="truncate font-display text-[12px] font-semibold text-ink-900">{u.name || 'University name'}</p>
            <p className="truncate text-[9px] font-semibold uppercase tracking-widest text-gold-600">Admissions {u.session}</p>
          </div>
        </div>
        <div className="hidden items-center gap-2 text-ink-500 sm:flex"><span>Programmes</span><span>Apply</span></div>
        <span className="shrink-0 rounded-md px-2 py-1 font-semibold text-white" style={{ background: secondary }}>Apply now</span>
      </div>

      <div className="relative px-4 py-6 text-white" style={{ background: primary }}>
        {u.banner && <img src={u.banner} alt="" className="absolute inset-0 h-full w-full object-cover" />}
        {u.banner && <div className="absolute inset-0" style={darken} />}
        <div className="relative">
          <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-gold-300">{u.tagline}</p>
          <p className="mt-1 font-display text-lg font-semibold leading-tight">Admissions {u.session} are open at {u.shortName}</p>
          <p className="mt-1 line-clamp-2 text-white/75">{u.description}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="rounded-md px-2.5 py-1 font-semibold text-white" style={{ background: secondary }}>Start application</span>
            <span className="flex items-center gap-1 text-white/80"><CalendarDays className="h-3 w-3" />Closes {formatDate(u.admissionCloses)}</span>
          </div>
        </div>
      </div>

      <div className="p-3">
        <div className="rounded-xl border border-ink-100 bg-white p-3">
          <div className="flex items-center justify-between">
            <p className="font-semibold text-ink-800">My application</p>
            <span className="rounded-full px-2 py-0.5 font-semibold" style={{ background: `${secondary}1A`, color: secondary }}>Under Review</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-100"><div className="h-full w-3/5 rounded-full" style={{ background: secondary }} /></div>
          <p className="mt-2 text-ink-500">{u.academicYear} · {u.campuses[0] || 'Main campus'}</p>
          <span className="mt-2 inline-block rounded-md px-2 py-1 font-semibold text-white" style={{ background: primary }}>View details</span>
        </div>
      </div>

      <div className="px-4 py-3 text-white/80" style={{ background: primary }}>
        <div className="grid gap-1">
          <p className="flex items-center gap-1"><MapPin className="h-3 w-3 shrink-0" /><span className="truncate">{u.address}</span></p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1"><span className="flex items-center gap-1"><Mail className="h-3 w-3" />{u.email}</span><span className="flex items-center gap-1"><Phone className="h-3 w-3" />{u.phone}</span></p>
          <p className="flex items-center gap-1"><Globe className="h-3 w-3" />{Object.values(u.social || {}).filter(Boolean).length} social links</p>
        </div>
        <p className="mt-2 border-t border-white/15 pt-2 text-[10px] text-white/60">{u.footerText}</p>
      </div>
    </div>
  )
}
