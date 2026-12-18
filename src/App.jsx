import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import {
  Activity, BarChart3, Bell, BookOpenCheck, Bot, Building2, CalendarRange, FileCheck2, FilePlus2, FolderKanban, GraduationCap,
  HelpCircle, Inbox, LayoutDashboard, Library, Mail, Megaphone, Palette, Settings, ShieldCheck, Trophy, UserCircle, Users,
} from 'lucide-react'
import { ThemeSync } from './components/brand/Brand'
import { PortalLayout, RequireRole } from './components/layout/PortalLayout'
import { PublicLayout } from './components/layout/PublicLayout'
import { Spinner } from './components/ui/Display'
import { ToastProvider } from './components/ui/Overlay'
import { processScheduledEmails } from './services/emailService'
import { getDb, useDb } from './store/db'

const page = (loader) => lazy(loader)
const P = {
  Landing: page(() => import('./pages/public/Landing')),
  Programs: page(() => import('./pages/public/Programs')),
  Terms: page(() => import('./pages/public/Terms')),
  NotFound: page(() => import('./pages/public/NotFound')),
  StudentLogin: page(() => import('./pages/auth/StudentLogin')),
  StudentRegister: page(() => import('./pages/auth/StudentRegister')),
  AdminLogin: page(() => import('./pages/auth/AdminLogin')),
  AdminRegister: page(() => import('./pages/auth/AdminRegister')),
  ForgotPassword: page(() => import('./pages/auth/ForgotPassword')),
  ResetPassword: page(() => import('./pages/auth/ResetPassword')),
  VerifyEmail: page(() => import('./pages/auth/VerifyEmail')),
  StudentDashboard: page(() => import('./pages/student/StudentDashboard')),
  ApplyWizard: page(() => import('./pages/student/ApplyWizard')),
  StudentApplications: page(() => import('./pages/student/StudentApplications')),
  StudentApplicationDetail: page(() => import('./pages/student/StudentApplicationDetail')),
  StudentInbox: page(() => import('./pages/student/StudentInbox')),
  StudentProfile: page(() => import('./pages/student/StudentProfile')),
  AdminDashboard: page(() => import('./pages/admin/AdminDashboard')),
  Applications: page(() => import('./pages/admin/Applications')),
  ApplicationDetail: page(() => import('./pages/admin/ApplicationDetail')),
  AgentCenter: page(() => import('./pages/admin/AgentCenter')),
  AgentDetail: page(() => import('./pages/admin/AgentDetail')),
  RagKnowledgeBase: page(() => import('./pages/admin/RagKnowledgeBase')),
  Departments: page(() => import('./pages/admin/Departments')),
  ProgramsAdmin: page(() => import('./pages/admin/ProgramsAdmin')),
  Sessions: page(() => import('./pages/admin/Sessions')),
  EmailCenter: page(() => import('./pages/admin/EmailCenter')),
  MeritLists: page(() => import('./pages/admin/MeritLists')),
  DocumentVerification: page(() => import('./pages/admin/DocumentVerification')),
  Students: page(() => import('./pages/admin/Students')),
  Announcements: page(() => import('./pages/admin/Announcements')),
  Reports: page(() => import('./pages/admin/Reports')),
  Notifications: page(() => import('./pages/admin/Notifications')),
  Roles: page(() => import('./pages/admin/Roles')),
  ActivityLogs: page(() => import('./pages/admin/ActivityLogs')),
  Branding: page(() => import('./pages/admin/Branding')),
  SettingsPage: page(() => import('./pages/admin/SettingsPage')),
  Help: page(() => import('./pages/admin/Help')),
  AdminProfile: page(() => import('./pages/admin/AdminProfile')),
}

function useAdminNav() {
  const counts = useDb((db) => ({
    queued: db.applications.filter((a) => ['queued', 'submitted'].includes(a.status)).length,
    flagged: db.applications.filter((a) => a.status === 'flagged').length,
    pendingAdmins: db.users.filter((u) => u.role === 'admin' && u.status === 'pending').length,
  }))
  return [
    { label: 'Overview', items: [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true }] },
    { label: 'Admissions', items: [
      { to: '/admin/applications', label: 'Applications', icon: FolderKanban, badge: counts.queued || null },
      { to: '/admin/documents', label: 'Document Verification', icon: FileCheck2, badge: counts.flagged || null },
      { to: '/admin/merit', label: 'Merit & Seats', icon: Trophy },
      { to: '/admin/students', label: 'Students', icon: Users },
    ] },
    { label: 'AI & Policy', items: [
      { to: '/admin/agents', label: 'AI Agent Control Center', icon: Bot },
      { to: '/admin/rag', label: 'RAG Knowledge Base', icon: Library },
    ] },
    { label: 'Catalogue', items: [
      { to: '/admin/departments', label: 'Departments', icon: Building2 },
      { to: '/admin/programs', label: 'Programmes', icon: GraduationCap },
      { to: '/admin/sessions', label: 'Admission Sessions', icon: CalendarRange },
    ] },
    { label: 'Communication', items: [
      { to: '/admin/email', label: 'Email Center', icon: Mail },
      { to: '/admin/announcements', label: 'Announcements', icon: Megaphone },
      { to: '/admin/notifications', label: 'Notifications', icon: Bell },
    ] },
    { label: 'Insights', items: [
      { to: '/admin/reports', label: 'Reports & Analytics', icon: BarChart3 },
      { to: '/admin/activity', label: 'Activity Logs', icon: Activity },
    ] },
    { label: 'Administration', items: [
      { to: '/admin/branding', label: 'University Branding', icon: Palette },
      { to: '/admin/roles', label: 'Roles & Access', icon: ShieldCheck, badge: counts.pendingAdmins || null },
      { to: '/admin/settings', label: 'Settings', icon: Settings },
      { to: '/admin/help', label: 'Help & Support', icon: HelpCircle },
    ] },
  ]
}

const STUDENT_NAV = [
  { label: 'My Admission', items: [
    { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/student/apply', label: 'Application Form', icon: FilePlus2 },
    { to: '/student/applications', label: 'My Applications', icon: BookOpenCheck },
    { to: '/student/inbox', label: 'Messages & Notifications', icon: Inbox },
  ] },
  { label: 'Account', items: [{ to: '/student/profile', label: 'Profile & Settings', icon: UserCircle }] },
]

function adminSearch(q, navigate) {
  const term = q.trim()
  if (!term) return
  const hit = getDb().applications.find((a) => a.id.toLowerCase() === term.toLowerCase())
  navigate(hit ? `/admin/applications/${hit.id}` : `/admin/applications?q=${encodeURIComponent(term)}`)
}

function AdminShell() {
  const groups = useAdminNav()
  return (
    <RequireRole role="admin">
      <PortalLayout role="admin" groups={groups} searchPlaceholder="Search applications by name, CNIC, email or ID…" onSearch={adminSearch} profileTo="/admin/profile" settingsTo="/admin/settings" notificationsTo="/admin/notifications" />
    </RequireRole>
  )
}

function StudentShell() {
  return (
    <RequireRole role="student">
      <PortalLayout role="student" groups={STUDENT_NAV} profileTo="/student/profile" settingsTo="/student/profile" notificationsTo="/student/inbox" />
    </RequireRole>
  )
}

const Fallback = () => <div className="flex min-h-[60vh] items-center justify-center"><Spinner className="h-7 w-7" /></div>

export default function App() {
  useEffect(() => {
    const t = setInterval(processScheduledEmails, 15000)
    return () => clearInterval(t)
  }, [])
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <ThemeSync />
        <BrowserRouter>
          <Suspense fallback={<Fallback />}>
            <Routes>
              <Route element={<PublicLayout />}>
                <Route index element={<P.Landing />} />
                <Route path="programs" element={<P.Programs />} />
                <Route path="terms" element={<P.Terms />} />
              </Route>
              <Route path="student/login" element={<P.StudentLogin />} />
              <Route path="student/register" element={<P.StudentRegister />} />
              <Route path="admin/login" element={<P.AdminLogin />} />
              <Route path="admin/register" element={<P.AdminRegister />} />
              <Route path="forgot-password" element={<P.ForgotPassword />} />
              <Route path="reset-password" element={<P.ResetPassword />} />
              <Route path="verify-email" element={<P.VerifyEmail />} />

              <Route path="student" element={<StudentShell />}>
                <Route index element={<P.StudentDashboard />} />
                <Route path="apply" element={<P.ApplyWizard />} />
                <Route path="applications" element={<P.StudentApplications />} />
                <Route path="applications/:id" element={<P.StudentApplicationDetail />} />
                <Route path="inbox" element={<P.StudentInbox />} />
                <Route path="profile" element={<P.StudentProfile />} />
              </Route>

              <Route path="admin" element={<AdminShell />}>
                <Route index element={<P.AdminDashboard />} />
                <Route path="applications" element={<P.Applications />} />
                <Route path="applications/:id" element={<P.ApplicationDetail />} />
                <Route path="agents" element={<P.AgentCenter />} />
                <Route path="agents/:agentId" element={<P.AgentDetail />} />
                <Route path="rag" element={<P.RagKnowledgeBase />} />
                <Route path="departments" element={<P.Departments />} />
                <Route path="programs" element={<P.ProgramsAdmin />} />
                <Route path="sessions" element={<P.Sessions />} />
                <Route path="email" element={<P.EmailCenter />} />
                <Route path="merit" element={<P.MeritLists />} />
                <Route path="documents" element={<P.DocumentVerification />} />
                <Route path="students" element={<P.Students />} />
                <Route path="announcements" element={<P.Announcements />} />
                <Route path="reports" element={<P.Reports />} />
                <Route path="notifications" element={<P.Notifications />} />
                <Route path="roles" element={<P.Roles />} />
                <Route path="activity" element={<P.ActivityLogs />} />
                <Route path="branding" element={<P.Branding />} />
                <Route path="settings" element={<P.SettingsPage />} />
                <Route path="help" element={<P.Help />} />
                <Route path="profile" element={<P.AdminProfile />} />
              </Route>
              <Route path="home" element={<Navigate to="/" replace />} />
              <Route path="*" element={<P.NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </ToastProvider>
    </MotionConfig>
  )
}
