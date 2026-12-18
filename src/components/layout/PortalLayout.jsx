import { useEffect, useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell, ChevronsLeft, LogOut, Menu, Search, Settings, User, X, Globe } from 'lucide-react'
import { BrandMark, UniversityLogo, useUniversity } from '../brand/Brand'
import { Avatar, Badge } from '../ui/Display'
import { Dropdown, DropdownItem } from '../ui/Overlay'
import { useSession } from '../../store/session'
import { useDb } from '../../store/db'
import { logout } from '../../services/authService'
import { markNotificationsRead } from '../../services/emailService'
import { cn, timeAgo } from '../../lib/utils'

/** Route guard for portal areas. */
export function RequireRole({ role, children }) {
  const { user } = useSession()
  const location = useLocation()
  if (!user || user.role !== role) return <Navigate to={`/${role}/login`} state={{ from: location.pathname }} replace />
  return children
}

export function PageTransition({ children }) {
  const { pathname } = useLocation()
  return (
    <motion.div key={pathname} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.div>
  )
}

function NotificationBell({ user, viewAllTo }) {
  const items = useDb((db) => db.notifications.filter((n) => n.userId === user.id))
  const unread = items.filter((n) => !n.read).length
  const navigate = useNavigate()
  return (
    <Dropdown width="w-80" trigger={({ toggle }) => (
      <button onClick={toggle} className="relative rounded-xl p-2 text-ink-500 transition hover:bg-ink-50 hover:text-ink-900" aria-label={`Notifications, ${unread} unread`}>
        <Bell className="h-5 w-5" />
        {unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 min-w-[1rem] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{unread > 9 ? '9+' : unread}</span>}
      </button>
    )}>
      <div className="flex items-center justify-between px-4 pb-2 pt-1">
        <p className="text-sm font-semibold">Notifications</p>
        {unread > 0 && <button className="text-xs font-medium text-brand-2 hover:underline" onClick={(e) => { e.stopPropagation(); markNotificationsRead(user.id) }}>Mark all read</button>}
      </div>
      <div className="max-h-80 overflow-y-auto scrollbar-thin">
        {items.length === 0 && <p className="px-4 py-6 text-center text-sm text-ink-400">You’re all caught up.</p>}
        {items.slice(0, 8).map((n) => (
          <button key={n.id} onClick={() => { markNotificationsRead(user.id, [n.id]); if (n.link) navigate(n.link) }} className={cn('flex w-full gap-3 px-4 py-2.5 text-left transition hover:bg-ink-50', !n.read && 'bg-gold-50/50')}>
            <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-ink-200' : 'bg-gold-500')} />
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-ink-800">{n.title}</span>
              <span className="line-clamp-2 block text-xs text-ink-500">{n.body}</span>
              <span className="mt-0.5 block text-[11px] text-ink-400">{timeAgo(n.at)}</span>
            </span>
          </button>
        ))}
      </div>
      <Link to={viewAllTo} className="block border-t border-ink-100 px-4 py-2.5 text-center text-xs font-semibold text-brand-2 hover:bg-ink-50">View all</Link>
    </Dropdown>
  )
}

function SidebarNav({ groups, collapsed, onNavigate }) {
  return (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4 scrollbar-thin" aria-label="Main">
      {groups.map((g) => (
        <div key={g.label}>
          {!collapsed && <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-400/80">{g.label}</p>}
          <ul className="space-y-0.5">
            {g.items.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.end} onClick={onNavigate} title={collapsed ? item.label : undefined}
                  className={({ isActive }) => cn('group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-200',
                    isActive ? 'bg-white/10 text-white' : 'text-ink-200 hover:bg-white/5 hover:text-white', collapsed && 'justify-center px-0')}>
                  {({ isActive }) => (
                    <>
                      {isActive && <motion.span layoutId="nav-active" className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-gold-400" />}
                      <item.icon className={cn('h-[18px] w-[18px] shrink-0 transition-colors', isActive ? 'text-gold-300' : 'text-ink-300 group-hover:text-white')} />
                      {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                      {!collapsed && item.badge ? <span className="rounded-full bg-gold-500 px-1.5 text-[10px] font-bold text-ink-950">{item.badge}</span> : null}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}

/**
 * Shared shell for student and admin portals: collapsible sidebar, top bar,
 * notifications and profile menu. `groups` = [{ label, items: [{ to, label, icon, end?, badge? }] }]
 */
export function PortalLayout({ groups, role, searchPlaceholder, onSearch, profileTo, settingsTo, notificationsTo }) {
  const { user } = useSession()
  const u = useUniversity()
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('agentadmit:sidebar') === '1')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [q, setQ] = useState('')
  useEffect(() => { localStorage.setItem('agentadmit:sidebar', collapsed ? '1' : '0') }, [collapsed])
  useEffect(() => { setMobileOpen(false) }, [location.pathname])

  const doLogout = () => { logout(); navigate(`/${role}/login`) }

  const sidebar = (isMobile) => (
    <div className="flex h-full flex-col bg-ink-950 bg-gradient-to-b from-brand to-ink-950 text-white">
      <div className={cn('flex h-16 items-center gap-3 border-b border-white/10 px-4', collapsed && !isMobile && 'justify-center px-0')}>
        {collapsed && !isMobile ? <UniversityLogo className="h-9 w-9" /> : <BrandMark to={role === 'admin' ? '/admin' : '/student'} light />}
        {isMobile && <button onClick={() => setMobileOpen(false)} className="ml-auto rounded-lg p-1.5 text-ink-300 hover:bg-white/10" aria-label="Close menu"><X className="h-5 w-5" /></button>}
      </div>
      <SidebarNav groups={groups} collapsed={collapsed && !isMobile} onNavigate={() => setMobileOpen(false)} />
      <div className="border-t border-white/10 p-3">
        {!(collapsed && !isMobile) && (
          <div className="mb-2 rounded-xl bg-white/5 p-3 text-xs text-ink-200">
            <p className="font-semibold text-gold-300">{role === 'admin' ? 'Admin Portal' : 'Applicant Portal'}</p>
            <p className="mt-0.5 text-ink-300">{u.session} · {u.academicYear}</p>
          </div>
        )}
        {!isMobile && (
          <button onClick={() => setCollapsed((c) => !c)} className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-ink-300 transition hover:bg-white/5 hover:text-white" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            <ChevronsLeft className={cn('h-4 w-4 transition-transform duration-300', collapsed && 'rotate-180')} />
            {!collapsed && 'Collapse'}
          </button>
        )}
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-ivory">
      <motion.aside className="no-print fixed inset-y-0 left-0 z-40 hidden lg:block" animate={{ width: collapsed ? 76 : 272 }} transition={{ type: 'spring', stiffness: 300, damping: 34 }}>
        {sidebar(false)}
      </motion.aside>
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div className="absolute inset-0 bg-ink-950/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobileOpen(false)} />
            <motion.aside className="absolute inset-y-0 left-0 w-[280px]" initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ type: 'spring', stiffness: 320, damping: 34 }}>
              {sidebar(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className={cn('portal-main transition-[padding] duration-300', collapsed ? 'lg:pl-[76px]' : 'lg:pl-[272px]')}>
        <header className="no-print sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-ink-100 bg-white/85 px-4 backdrop-blur-md sm:px-6">
          <button onClick={() => setMobileOpen(true)} className="rounded-xl p-2 text-ink-600 hover:bg-ink-50 lg:hidden" aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          {onSearch ? (
            <form className="relative hidden max-w-md flex-1 sm:block" onSubmit={(e) => { e.preventDefault(); onSearch(q, navigate) }} role="search">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={searchPlaceholder} aria-label={searchPlaceholder} className="w-full rounded-xl border-0 bg-ink-50 py-2 pl-9 pr-3 text-sm ring-1 ring-transparent transition placeholder:text-ink-400 focus:bg-white focus:ring-brand-2/30" />
            </form>
          ) : <div className="flex-1" />}
          <div className="ml-auto flex items-center gap-1.5">
            <Badge tone="violet" className="hidden md:inline-flex">Frontend demo · simulated backend</Badge>
            <Link to="/" className="rounded-xl p-2 text-ink-500 hover:bg-ink-50 hover:text-ink-900" aria-label="Public website" title="Public website"><Globe className="h-5 w-5" /></Link>
            <NotificationBell user={user} viewAllTo={notificationsTo} />
            <Dropdown trigger={({ toggle }) => (
              <button onClick={toggle} className="flex items-center gap-2.5 rounded-xl py-1 pl-1 pr-2 transition hover:bg-ink-50" aria-label="Account menu">
                <Avatar name={user.name} src={user.avatar} size="sm" />
                <span className="hidden text-left leading-tight md:block">
                  <span className="block max-w-[140px] truncate text-sm font-semibold text-ink-800">{user.name}</span>
                  <span className="block text-[11px] text-ink-400">{role === 'admin' ? user.designation || 'Administrator' : 'Applicant'}</span>
                </span>
              </button>
            )}>
              <div className="border-b border-ink-100 px-4 py-2.5">
                <p className="truncate text-sm font-semibold">{user.name}</p>
                <p className="truncate text-xs text-ink-400">{user.email}</p>
              </div>
              <DropdownItem icon={User} onClick={() => navigate(profileTo)}>Profile</DropdownItem>
              <DropdownItem icon={Settings} onClick={() => navigate(settingsTo)}>Settings</DropdownItem>
              <DropdownItem icon={LogOut} danger onClick={doLogout}>Sign out</DropdownItem>
            </Dropdown>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <PageTransition><Outlet /></PageTransition>
        </main>
      </div>
    </div>
  )
}
