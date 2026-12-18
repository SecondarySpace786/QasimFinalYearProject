import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { hexToRgbTriplet, cn } from '../../lib/utils'
import { useDb } from '../../store/db'

export const useUniversity = () => useDb((db) => db.university)

/** Generated academic crest used when the university has not uploaded a logo. */
export function Crest({ shortName = 'U', primary = '#0B1F3A', accent = '#C9A24B', className }) {
  const label = shortName.slice(0, 4)
  return (
    <svg viewBox="0 0 64 72" className={className} role="img" aria-label={`${shortName} crest`}>
      <path d="M32 2 60 10v22c0 18-12 30-28 38C16 62 4 50 4 32V10L32 2Z" fill={primary} />
      <path d="M32 7 55 13.5V32c0 15-9.8 25-23 32-13.2-7-23-17-23-32V13.5L32 7Z" fill="none" stroke={accent} strokeWidth="1.5" />
      <path d="M20 22h24v3H20zM22 25h2v10h-2zM27 25h2v10h-2zM35 25h2v10h-2zM40 25h2v10h-2zM19 35h26v3H19z" fill={accent} />
      <path d="M32 14 18 21h28L32 14Z" fill={accent} />
      <text x="32" y="54" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="700" fontSize={label.length > 3 ? 9 : 11} fill="#fff" letterSpacing="1">{label}</text>
    </svg>
  )
}

export function UniversityLogo({ className = 'h-10 w-10', university }) {
  const live = useUniversity()
  const u = university || live
  if (u.logo) {
    return (
      <span className={cn('inline-flex items-center justify-center overflow-hidden rounded-xl bg-white p-1 shadow-sm ring-1 ring-black/5', className)}>
        <img src={u.logo} alt={`${u.name} logo`} className="h-full w-full object-contain" />
      </span>
    )
  }
  return <Crest shortName={u.shortName} primary={u.primaryColor} className={className} />
}

export function BrandMark({ to = '/', light = false, compact = false }) {
  const u = useUniversity()
  return (
    <Link to={to} className="group flex min-w-0 items-center gap-3" aria-label={`${u.name} home`}>
      <UniversityLogo className={cn('h-10 shrink-0 transition-transform duration-300 group-hover:scale-105', u.logo ? 'w-14' : 'w-10')} />
      {!compact && (
        <span className="min-w-0 leading-tight">
          <span className={cn('block truncate font-display text-[17px] font-semibold', light ? 'text-white' : 'text-ink-900')}>{u.name}</span>
          <span className={cn('block truncate text-[11px] font-medium uppercase tracking-[0.16em]', light ? 'text-gold-300' : 'text-gold-600')}>Admissions {u.session}</span>
        </span>
      )}
    </Link>
  )
}

/** Writes the configured brand colours into CSS variables and the document title. */
export function ThemeSync() {
  const u = useUniversity()
  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--brand', hexToRgbTriplet(u.primaryColor || '#0B1F3A'))
    root.style.setProperty('--brand-2', hexToRgbTriplet(u.secondaryColor || '#0E7C66'))
    document.title = `${u.shortName} Admissions · AgentAdmit`
  }, [u.primaryColor, u.secondaryColor, u.shortName])
  return null
}

/** Live countdown to the admission closing date. */
export function useCountdown(target) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const end = new Date(`${target}T23:59:59`).getTime()
  const diff = Math.max(0, end - now)
  return { days: Math.floor(diff / 86400000), hours: Math.floor(diff / 3600000) % 24, minutes: Math.floor(diff / 60000) % 60, seconds: Math.floor(diff / 1000) % 60, closed: diff === 0 }
}

export function admissionState(u) {
  const today = new Date().toISOString().slice(0, 10)
  if (today < u.admissionOpens) return 'upcoming'
  if (today > u.admissionCloses) return 'closed'
  return 'open'
}
