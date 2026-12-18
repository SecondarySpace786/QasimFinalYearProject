import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { AtSign, Mail, MapPin, Menu, MessageCircle, Phone, PlayCircle, Share2, ShieldCheck, X } from 'lucide-react'
import { BrandMark, useUniversity } from '../brand/Brand'
import { Button } from '../ui/Button'
import { useSession } from '../../store/session'
import { cn } from '../../lib/utils'

const NAV = [
  { href: '/#programs', label: 'Programmes' },
  { href: '/#eligibility', label: 'Eligibility' },
  { href: '/#process', label: 'How to Apply' },
  { href: '/#announcements', label: 'News' },
  { href: '/#faq', label: 'FAQ' },
  { href: '/#contact', label: 'Contact' },
]

export function PublicNavbar() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const { user } = useSession()
  const overHero = pathname === '/' && !scrolled
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => setOpen(false), [pathname])
  const portal = user ? (user.role === 'admin' ? '/admin' : '/student') : null

  return (
    <header className={cn('no-print fixed inset-x-0 top-0 z-50 transition-all duration-500', overHero ? 'bg-transparent py-4' : 'border-b border-ink-100/70 bg-white/90 py-2.5 shadow-sm backdrop-blur-md')}>
      <div className="container-page flex items-center gap-6">
        <BrandMark light={overHero} />
        <nav className="ml-auto hidden items-center gap-1 xl:flex" aria-label="Primary">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className={cn('rounded-lg px-3 py-2 text-sm font-medium transition', overHero ? 'text-ink-100 hover:bg-white/10 hover:text-white' : 'text-ink-600 hover:bg-ink-50 hover:text-ink-900')}>{n.label}</a>
          ))}
        </nav>
        <div className="ml-auto hidden items-center gap-2 md:flex xl:ml-0">
          {portal ? (
            <Button to={portal} variant="gold" size="sm">Go to my portal</Button>
          ) : (
            <>
              <Button to="/admin/login" variant={overHero ? 'outline-light' : 'ghost'} size="sm" icon={ShieldCheck}>Admin Portal</Button>
              <Button to="/student/login" variant={overHero ? 'outline-light' : 'outline'} size="sm">Student Login</Button>
              <Button to="/student/register" variant="gold" size="sm">Apply Now</Button>
            </>
          )}
        </div>
        <button onClick={() => setOpen(true)} className={cn('ml-auto rounded-xl p-2 md:ml-2 xl:hidden', overHero ? 'text-white hover:bg-white/10' : 'text-ink-700 hover:bg-ink-50')} aria-label="Open navigation"><Menu className="h-6 w-6" /></button>
      </div>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 xl:hidden">
            <motion.div className="absolute inset-0 bg-ink-950/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.nav className="absolute right-0 top-0 flex h-full w-[300px] flex-col gap-1 bg-white p-5 shadow-2xl" initial={{ x: 300 }} animate={{ x: 0 }} exit={{ x: 300 }} transition={{ type: 'spring', stiffness: 320, damping: 34 }} aria-label="Mobile">
              <button onClick={() => setOpen(false)} className="mb-4 self-end rounded-lg p-1.5 text-ink-500 hover:bg-ink-50" aria-label="Close navigation"><X className="h-5 w-5" /></button>
              {NAV.map((n) => <a key={n.href} href={n.href} onClick={() => setOpen(false)} className="rounded-xl px-3 py-2.5 font-medium text-ink-700 hover:bg-ink-50">{n.label}</a>)}
              <div className="mt-auto grid gap-2">
                {portal ? <Button to={portal} variant="gold">Go to my portal</Button> : (
                  <>
                    <Button to="/student/register" variant="gold">Apply Now</Button>
                    <Button to="/student/login" variant="outline">Student Login</Button>
                    <Button to="/admin/login" variant="ghost" icon={ShieldCheck}>Admin Portal</Button>
                  </>
                )}
              </div>
            </motion.nav>
          </div>
        )}
      </AnimatePresence>
    </header>
  )
}

// Brand logos are not bundled (trademarks); generic icons stand in for each network.
const SOCIAL = { facebook: Share2, x: AtSign, linkedin: MessageCircle, youtube: PlayCircle }

export function PublicFooter() {
  const u = useUniversity()
  return (
    <footer id="contact" className="relative overflow-hidden bg-ink-950 text-ink-200">
      <div className="absolute inset-0 bg-grid opacity-40" aria-hidden />
      <div className="container-page relative grid gap-10 py-16 md:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <BrandMark light />
          <p className="mt-5 max-w-md text-sm leading-relaxed text-ink-300">{u.description}</p>
          <div className="mt-6 flex gap-2">
            {Object.entries(u.social || {}).filter(([, url]) => url).map(([k, url]) => {
              const Icon = SOCIAL[k] || Mail
              return <a key={k} href={url} target="_blank" rel="noreferrer" className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-ink-300 transition hover:border-gold-400 hover:text-gold-300" aria-label={k}><Icon className="h-4 w-4" /></a>
            })}
          </div>
        </div>
        <div>
          <h3 className="font-display text-lg text-white">Contact Admissions</h3>
          <div className="gold-rule mt-3" />
          <ul className="mt-5 space-y-3 text-sm">
            <li className="flex gap-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />{u.address}</li>
            <li className="flex gap-3"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />{u.phone}</li>
            <li className="flex gap-3"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" /><a href={`mailto:${u.email}`} className="hover:text-white">{u.email}</a></li>
          </ul>
        </div>
        <div>
          <h3 className="font-display text-lg text-white">Quick Links</h3>
          <div className="gold-rule mt-3" />
          <ul className="mt-5 space-y-2 text-sm">
            <li><Link to="/programs" className="hover:text-white">All programmes</Link></li>
            <li><Link to="/student/register" className="hover:text-white">Create applicant account</Link></li>
            <li><Link to="/student/login" className="hover:text-white">Track my application</Link></li>
            <li><Link to="/admin/login" className="hover:text-white">Staff / Admin portal</Link></li>
            <li><Link to="/terms" className="hover:text-white">Terms & privacy</Link></li>
            <li><a href={u.website} target="_blank" rel="noreferrer" className="hover:text-white">Official website</a></li>
          </ul>
        </div>
      </div>
      <div className="relative border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-ink-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {u.name}. {u.footerText}</p>
          <p>AgentAdmit is released under the MIT License.</p>
        </div>
      </div>
    </footer>
  )
}

export function PublicLayout() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) setTimeout(() => document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' }), 60)
    else window.scrollTo(0, 0)
  }, [pathname, hash])
  return (
    <div className="flex min-h-screen flex-col">
      <PublicNavbar />
      <main className="flex-1"><Outlet /></main>
      <PublicFooter />
    </div>
  )
}
