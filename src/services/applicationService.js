/** Admission Form Intake Module + HITL decisions (proposal §6). Simulated persistence. */
import { STATUS } from '../config/constants'
import { DECISION_TEMPLATE } from '../data/emailTemplates'
import { nowIso } from '../lib/utils'
import { getDb, update } from '../store/db'
import { getSession } from '../store/session'
import { currentActorName, logActivity, pushNotification, ServiceError, simulateNetwork } from './core'
import { queueTemplateEmail } from './emailService'

export const emptyForm = (user) => ({
  personal: { fullName: user?.name || '', fatherName: '', motherName: '', dob: '', gender: '', cnic: '', nationality: 'Pakistani', religion: '', domicile: '', maritalStatus: 'Single' },
  contact: { email: user?.email || '', countryCode: '+92', mobile: '', altMobile: '', permanentAddress: '', currentAddress: '', sameAsPermanent: false, country: 'Pakistan', province: '', district: '', city: '', postalCode: '' },
  guardian: { name: '', relationship: 'Father', cnic: '', occupation: '', phone: '', email: '', monthlyIncome: '' },
  academic: {
    matric: { institute: '', board: '', rollNo: '', regNo: '', year: '', total: '', obtained: '', grade: '', group: '' },
    inter: { institute: '', board: '', rollNo: '', regNo: '', year: '', total: '', obtained: '', grade: '', group: '' },
    additional: [],
    entryTest: { name: '', rollNo: '', date: '', total: '', obtained: '' },
  },
  program: { campus: '', faculty: '', departmentId: '', degreeLevel: 'BS', programId: '', preferences: [], shift: '', category: 'Open Merit', quota: 'None' },
  documents: {},
  declaration: false,
})

const adminIds = (db) => db.users.filter((u) => u.role === 'admin' && u.status === 'active').map((u) => u.id)

/** Draft auto-save — synchronous so it can run on every change without spinners. */
export function saveDraft(userId, form, step) {
  update((db) => {
    db.drafts[userId] = { form, step, savedAt: nowIso() }
  })
}

export function discardDraft(userId) {
  update((db) => { delete db.drafts[userId] })
}

function nextApplicationId(db) {
  const max = db.applications.reduce((m, a) => Math.max(m, Number(a.id.split('-').pop()) || 0), 10000)
  return `AA-${new Date(db.university.admissionCloses).getFullYear()}-${String(max + 7).padStart(6, '0')}`
}

export async function submitApplication(userId, form) {
  await simulateNetwork(900, 1500)
  if (!form.declaration) throw new ServiceError('Please accept the declaration before submitting')
  return update((db) => {
    const user = db.users.find((u) => u.id === userId)
    const at = nowIso()
    const existing = db.applications.find((a) => a.studentId === userId && ['documents_required', 'correction_requested'].includes(a.status))
    let app
    if (existing) {
      // Resubmission after a correction / documents request keeps the same reference.
      existing.form = form
      existing.status = 'queued'
      existing.updatedAt = at
      existing.pipeline = { status: 'idle' }
      existing.history.push({ at, actor: user.name, action: 'Application resubmitted with corrections' })
      app = existing
    } else {
      app = {
        id: nextApplicationId(db), studentId: userId, session: db.university.session, status: 'queued',
        submittedAt: at, updatedAt: at, form, remarks: [], decision: null, pipeline: { status: 'idle' },
        history: [{ at, actor: user.name, action: 'Application submitted' }, { at, actor: 'System', action: 'Queued for agent pipeline' }],
      }
      db.applications.unshift(app)
    }
    delete db.drafts[userId]
    pushNotification(db, userId, { title: 'Application submitted', body: `Reference ${app.id}. Your documents are queued for verification.`, type: 'success', link: `/student/applications/${app.id}` })
    adminIds(db).forEach((id) => pushNotification(db, id, { title: 'New application received', body: `${form.personal.fullName} — ${app.id}`, type: 'info', link: `/admin/applications/${app.id}` }))
    queueTemplateEmail(db, 'tpl_submitted', user, app)
    logActivity(db, existing ? 'Application resubmitted' : 'Application submitted', app.id, user.name)
    return app
  })
}

/**
 * HITL decision. Records who decided, whether the AI recommendation was overridden,
 * notifies the student and (optionally) sends the templated email.
 */
export async function setApplicationStatus(appId, status, { remarks = '', sendEmail = true } = {}) {
  await simulateNetwork(400, 900)
  return update((db) => applyStatus(db, appId, status, { remarks, sendEmail }))
}

function applyStatus(db, appId, status, { remarks, sendEmail }) {
  const app = db.applications.find((a) => a.id === appId)
  if (!app) throw new ServiceError('Application not found')
  const actor = currentActorName()
  const at = nowIso()
  const rec = app.pipeline?.scorecard?.recommendation
  const isDecision = ['approved', 'rejected', 'documents_required', 'correction_requested'].includes(status)
  app.status = status
  app.updatedAt = at
  if (isDecision) {
    app.decision = { status, by: actor, at, remarks, recommendation: rec || null, overrode: Boolean(rec && rec !== 'flagged' && rec !== status) }
  }
  if (remarks) app.remarks.push({ at, by: actor, text: remarks })
  app.history.push({ at, actor, action: `Status changed to ${STATUS[status].label}${app.decision?.overrode && isDecision ? ' (AI recommendation overridden)' : ''}`, note: remarks })
  const student = db.users.find((u) => u.id === app.studentId)
  if (student) {
    pushNotification(db, student.id, { title: `Application ${STATUS[status].label}`, body: remarks || `Your application ${app.id} is now ${STATUS[status].label.toLowerCase()}.`, type: status === 'approved' ? 'success' : status === 'rejected' ? 'error' : 'warning', link: `/student/applications/${app.id}` })
    if (sendEmail && DECISION_TEMPLATE[status]) queueTemplateEmail(db, DECISION_TEMPLATE[status], student, app, remarks)
  }
  logActivity(db, `Set status: ${STATUS[status].label}`, app.id, actor)
  return app
}

export async function bulkSetStatus(ids, status, opts = {}) {
  await simulateNetwork(600, 1200)
  return update((db) => ids.map((id) => applyStatus(db, id, status, { remarks: opts.remarks || '', sendEmail: opts.sendEmail ?? true })))
}

export async function addRemark(appId, text) {
  await simulateNetwork(200, 400)
  update((db) => {
    const app = db.applications.find((a) => a.id === appId)
    const at = nowIso()
    app.remarks.push({ at, by: currentActorName(), text })
    app.history.push({ at, actor: currentActorName(), action: 'Added administrative remark', note: text })
  })
}

export async function setDocumentVerification(appId, docKey, verification, note = '') {
  await simulateNetwork(200, 400)
  update((db) => {
    const app = db.applications.find((a) => a.id === appId)
    const doc = app.form.documents[docKey]
    if (!doc) return
    doc.verification = verification
    doc.verificationNote = note
    app.history.push({ at: nowIso(), actor: currentActorName(), action: `Document ${verification}: ${doc.name}`, note })
    logActivity(db, `Document ${verification}`, `${app.id} / ${doc.name}`)
  })
}

export const applicationsOf = (userId) => getDb().applications.filter((a) => a.studentId === userId)
export const myApplications = () => applicationsOf(getSession()?.userId)
