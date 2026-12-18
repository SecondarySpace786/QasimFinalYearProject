import { STATUS } from '../../../config/constants'
import { downloadText, toCsv } from '../../../lib/utils'

const SECRET_KEYS = ['salt', 'passwordHash', 'resetToken', 'resetExpires', 'verificationCode', 'inviteCode']
const stripSecrets = (u) => Object.fromEntries(Object.entries(u).filter(([k]) => !SECRET_KEYS.includes(k)))
const stamp = () => new Date().toISOString().slice(0, 10)

export function exportDatabaseJson(db) {
  const safe = { ...db, users: db.users.map(stripSecrets), exportedAt: new Date().toISOString() }
  downloadText(`agentadmit-database-${stamp()}.json`, JSON.stringify(safe, null, 2), 'application/json')
}

export function exportApplicationsCsv(db) {
  const program = (id) => db.programs.find((p) => p.id === id)?.name || ''
  downloadText(`applications-${stamp()}.csv`, toCsv(db.applications, [
    { label: 'Application ID', value: (a) => a.id },
    { label: 'Applicant', value: (a) => a.form.personal.fullName },
    { label: 'Email', value: (a) => a.form.contact.email },
    { label: 'CNIC', value: (a) => a.form.personal.cnic },
    { label: 'Gender', value: (a) => a.form.personal.gender },
    { label: 'District', value: (a) => a.form.contact.district },
    { label: 'Programme', value: (a) => program(a.form.program.programId) },
    { label: 'Session', value: (a) => a.session },
    { label: 'Status', value: (a) => STATUS[a.status]?.label || a.status },
    { label: 'AI recommendation (simulated)', value: (a) => a.pipeline?.scorecard?.recommendation || '' },
    { label: 'Merit aggregate', value: (a) => a.pipeline?.scorecard?.aggregate ?? '' },
    { label: 'Decision', value: (a) => a.decision?.status || '' },
    { label: 'Submitted at', value: (a) => a.submittedAt },
  ]), 'text/csv')
}

export function exportUsersCsv(db) {
  downloadText(`users-${stamp()}.csv`, toCsv(db.users, [
    { label: 'User ID', value: (u) => u.id }, { label: 'Name', value: (u) => u.name }, { label: 'Email', value: (u) => u.email },
    { label: 'Role', value: (u) => u.role }, { label: 'Status', value: (u) => u.status }, { label: 'Verified', value: (u) => (u.verified ? 'yes' : 'no') },
    { label: 'Designation', value: (u) => u.designation || '' }, { label: 'Created at', value: (u) => u.createdAt }, { label: 'Last login', value: (u) => u.lastLoginAt || '' },
  ]), 'text/csv')
}

/** Approximate bytes used by this app in localStorage (UTF-16, 2 bytes per char). */
export function storageUsage() {
  let bytes = 0
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)
    if (k.startsWith('agentadmit')) bytes += (k.length + (localStorage.getItem(k) || '').length) * 2
  }
  return bytes
}

/** Future FastAPI endpoints, mapped to the frontend service that simulates each one today. */
export const BACKEND_ENDPOINTS = [
  ['POST /api/auth/register · /login · /verify-email', 'authService'],
  ['POST /api/admins/invite · PATCH /api/admins/{id}', 'authService (inviteAdmin, setAdminStatus, updateAdmin)'],
  ['POST /api/applications · GET /api/applications/{id}', 'applicationService'],
  ['POST /api/applications/{id}/pipeline', 'pipelineService (runPipeline, runSingleAgent)'],
  ['POST /api/applications/{id}/decision', 'applicationService (HITL decision)'],
  ['GET/POST /api/rag/rules · POST /api/rag/documents', 'adminService (saveRule, uploadPolicyDocument)'],
  ['POST /api/rag/query', 'adminService.queryPolicies → ragEngine'],
  ['CRUD /api/departments · /api/programs · /api/sessions', 'adminService'],
  ['POST /api/emails · POST /api/emails/{id}/retry', 'emailService (sendEmail, retryEmail)'],
  ['PUT /api/university · PUT /api/settings', 'adminService (saveUniversity, saveSettings)'],
]
