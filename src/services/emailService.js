/**
 * SIMULATED Email Notification Module (proposal §6).
 * Emails are written to an outbox, "delivered" by changing status, and mirrored
 * into the student's in-app inbox. Failures are simulated so retry logic can be shown.
 * Future: FastAPI + smtplib against a local SMTP server, same outbox fields.
 */
import { STATUS } from '../config/constants'
import { formatDate, nowIso, renderTemplate, uid } from '../lib/utils'
import { getDb, update } from '../store/db'
import { logActivity, pushNotification, ServiceError, simulateNetwork } from './core'

export function templateVars(db, { user, app, remarks = '' } = {}) {
  const program = db.programs.find((p) => p.id === app?.form?.program?.programId)
  return {
    student_name: user?.name || app?.form?.personal?.fullName || 'Applicant',
    application_id: app?.id || '—',
    university_name: db.university.name,
    program_name: program?.name || 'your selected programme',
    application_status: app ? STATUS[app.status]?.label : '—',
    deadline: formatDate(db.university.admissionCloses, { day: 'numeric', month: 'long', year: 'numeric' }),
    admin_remarks: remarks || app?.decision?.remarks || '—',
  }
}

function deliver(db, email) {
  const { simulateEmailFailures, emailFailureRate } = db.settings
  email.attempts = (email.attempts || 0) + 1
  email.lastAttemptAt = nowIso()
  const fails = simulateEmailFailures && Math.random() < emailFailureRate
  if (fails) {
    email.status = 'failed'
    email.error = 'SMTP 421: mail server temporarily unavailable (simulated)'
    return false
  }
  email.status = 'sent'
  email.sentAt = nowIso()
  email.error = null
  for (const r of email.to) {
    if (r.userId) pushNotification(db, r.userId, { title: email.subject, body: email.body.split('\n').find((l) => l.trim() && !/^dear/i.test(l)) || '', type: 'email', link: '/student/inbox' })
  }
  return true
}

/** Used inside other services' update() calls. */
export function queueTemplateEmail(db, templateId, user, app, remarks = '') {
  const tpl = db.emailTemplates.find((t) => t.id === templateId)
  if (!tpl || !user) return null
  const vars = templateVars(db, { user, app, remarks })
  const email = {
    id: uid('eml'), to: [{ userId: user.id, email: user.email, name: user.name }],
    subject: renderTemplate(tpl.subject, vars), body: renderTemplate(tpl.body, vars),
    templateId, applicationId: app?.id || null, attachments: [], status: 'queued', attempts: 0, createdAt: nowIso(),
  }
  db.emails.unshift(email)
  deliver(db, email)
  return email
}

/**
 * Compose module: sends one personalised email per recipient.
 * mode: 'send' | 'draft' | 'schedule'
 */
export async function sendEmail({ recipients, subject, body, templateId = null, attachments = [], mode = 'send', scheduledAt = null, draftId = null }) {
  if (mode !== 'draft') {
    if (!recipients?.length) throw new ServiceError('Select at least one recipient')
    if (!subject?.trim()) throw new ServiceError('Subject is required')
  }
  await simulateNetwork(500, 1100)
  return update((db) => {
    if (draftId) db.emails = db.emails.filter((e) => e.id !== draftId)
    if (mode === 'draft') {
      const draft = { id: uid('eml'), to: recipients.map((r) => ({ userId: r.userId, email: r.email, name: r.name })), subject, body, templateId, attachments, status: 'draft', attempts: 0, createdAt: nowIso() }
      db.emails.unshift(draft)
      return { sent: 0, failed: 0, drafted: 1 }
    }
    let sent = 0, failed = 0
    for (const r of recipients) {
      const user = db.users.find((u) => u.id === r.userId)
      const app = db.applications.find((a) => a.studentId === r.userId)
      const vars = templateVars(db, { user: user || r, app })
      const email = {
        id: uid('eml'), to: [{ userId: r.userId, email: r.email, name: r.name }],
        subject: renderTemplate(subject, vars), body: renderTemplate(body, vars), templateId, attachments,
        applicationId: app?.id || null, status: mode === 'schedule' ? 'scheduled' : 'queued', scheduledAt, attempts: 0, createdAt: nowIso(),
      }
      db.emails.unshift(email)
      if (mode === 'send') deliver(db, email) ? sent++ : failed++
    }
    logActivity(db, mode === 'schedule' ? 'Scheduled email' : 'Sent email', `${subject} → ${recipients.length} recipient(s)`)
    return { sent, failed, scheduled: mode === 'schedule' ? recipients.length : 0 }
  })
}

export async function retryEmail(id) {
  await simulateNetwork(600, 1200)
  return update((db) => {
    const email = db.emails.find((e) => e.id === id)
    if (!email) throw new ServiceError('Email not found')
    if (email.attempts >= db.settings.maxRetries + 1) throw new ServiceError('Maximum retry attempts reached')
    // Retries succeed more often, as transient SMTP errors usually clear.
    const rate = db.settings.emailFailureRate
    db.settings.emailFailureRate = rate / 3
    const ok = deliver(db, email)
    db.settings.emailFailureRate = rate
    logActivity(db, ok ? 'Email retry succeeded' : 'Email retry failed', email.subject)
    return ok
  })
}

export function deleteEmail(id) {
  update((db) => { db.emails = db.emails.filter((e) => e.id !== id) })
}

/** Sends scheduled emails whose time has passed. Called periodically by the app shell. */
export function processScheduledEmails() {
  const due = getDb().emails.some((e) => e.status === 'scheduled' && new Date(e.scheduledAt) <= new Date())
  if (!due) return
  update((db) => {
    for (const e of db.emails) if (e.status === 'scheduled' && new Date(e.scheduledAt) <= new Date()) deliver(db, e)
  })
}

export async function saveTemplate(template) {
  await simulateNetwork(200, 500)
  update((db) => {
    const existing = db.emailTemplates.find((t) => t.id === template.id)
    if (existing) Object.assign(existing, template, { updatedAt: nowIso() })
    else db.emailTemplates.push({ ...template, id: uid('tpl'), updatedAt: nowIso() })
    logActivity(db, 'Saved email template', template.name)
  })
}

export async function deleteTemplate(id) {
  await simulateNetwork(200, 400)
  update((db) => { db.emailTemplates = db.emailTemplates.filter((t) => t.id !== id) })
}

export function markNotificationsRead(userId, ids = null) {
  update((db) => db.notifications.forEach((n) => { if (n.userId === userId && (!ids || ids.includes(n.id))) n.read = true }))
}
