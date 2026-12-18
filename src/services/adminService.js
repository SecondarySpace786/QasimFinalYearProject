/**
 * Catalogue, RAG knowledge base, branding and other admin CRUD — all SIMULATED in browser storage.
 * Each function maps 1:1 to a future REST endpoint (see README → Backend integration).
 */
import { nowIso, sleep, uid } from '../lib/utils'
import { getDb, update } from '../store/db'
import { currentActorName, logActivity, ServiceError, simulateNetwork } from './core'
import { retrieve } from './ragEngine'

/* -------- generic collection helpers -------- */
async function upsert(collection, item, label) {
  await simulateNetwork(300, 700)
  return update((db) => {
    const list = db[collection]
    const existing = item.id && list.find((x) => x.id === item.id)
    if (existing) Object.assign(existing, item, { updatedAt: nowIso() })
    else list.push({ ...item, id: item.id || uid(collection.slice(0, 3)), createdAt: nowIso() })
    logActivity(db, `${existing ? 'Updated' : 'Created'} ${label}`, item.name || item.title || '')
    return existing || list[list.length - 1]
  })
}

async function remove(collection, id, label) {
  await simulateNetwork(300, 600)
  update((db) => {
    const item = db[collection].find((x) => x.id === id)
    db[collection] = db[collection].filter((x) => x.id !== id)
    logActivity(db, `Deleted ${label}`, item?.name || item?.title || id)
  })
}

/* -------- Departments & Programs -------- */
export const saveDepartment = (d) => {
  const db = getDb()
  if (db.departments.some((x) => x.code.toLowerCase() === d.code.trim().toLowerCase() && x.id !== d.id)) {
    return Promise.reject(new ServiceError(`Department code ${d.code} is already in use`))
  }
  return upsert('departments', d, 'department')
}
export async function deleteDepartment(id) {
  const db = getDb()
  if (db.programs.some((p) => p.departmentId === id)) throw new ServiceError('Remove or move this department’s programmes before deleting it')
  return remove('departments', id, 'department')
}
export const saveProgram = (p) => upsert('programs', p, 'programme')
export async function deleteProgram(id) {
  if (getDb().applications.some((a) => a.form.program.programId === id)) throw new ServiceError('Programme has applications; set it Inactive instead')
  return remove('programs', id, 'programme')
}

/* -------- RAG rules with version history -------- */
export async function saveRule(rule) {
  await simulateNetwork(300, 700)
  return update((db) => {
    const existing = db.rules.find((r) => r.id === rule.id)
    const actor = currentActorName()
    if (existing) {
      existing.history = [{ version: existing.version, title: existing.title, text: existing.text, params: existing.params, category: existing.category, updatedAt: existing.updatedAt, updatedBy: existing.updatedBy }, ...(existing.history || [])]
      Object.assign(existing, rule, { version: existing.version + 1, updatedAt: nowIso(), updatedBy: actor, history: existing.history })
      logActivity(db, 'Updated policy rule', `${existing.title} → v${existing.version}`)
      return existing
    }
    const created = { enabled: true, params: {}, departmentId: null, programId: null, ...rule, id: uid('rule'), version: 1, history: [], updatedAt: nowIso(), updatedBy: actor }
    db.rules.push(created)
    logActivity(db, 'Created policy rule', created.title)
    return created
  })
}

export async function restoreRuleVersion(ruleId, version) {
  const rule = getDb().rules.find((r) => r.id === ruleId)
  const snap = rule?.history.find((h) => h.version === version)
  if (!snap) throw new ServiceError('Version not found')
  return saveRule({ ...rule, title: snap.title, text: snap.text, params: snap.params, category: snap.category })
}

export const toggleRule = (id) => update((db) => {
  const r = db.rules.find((x) => x.id === id)
  r.enabled = !r.enabled
  logActivity(db, r.enabled ? 'Enabled rule' : 'Disabled rule', r.title)
})
export const deleteRule = (id) => remove('rules', id, 'policy rule')

/** Simulated ingestion: upload → parse → chunk → embed → index. */
export async function uploadPolicyDocument(file, onStage) {
  const ok = /\.(pdf|docx|txt)$/i.test(file.name)
  if (!ok) throw new ServiceError('Only PDF, DOCX and TXT files are accepted')
  if (file.size > 10 * 1024 * 1024) throw new ServiceError('Maximum file size is 10 MB')
  const id = uid('pdoc')
  update((db) => { db.policyDocs.unshift({ id, name: file.name, type: file.type, size: file.size, uploadedAt: nowIso(), status: 'indexing', chunks: 0, uploadedBy: currentActorName() }) })
  const stages = ['Uploading', 'Extracting text', 'Splitting into chunks', 'Generating 384-d embeddings (simulated)', 'Writing vectors to index']
  for (let i = 0; i < stages.length; i++) {
    onStage?.(stages[i], (i + 1) / stages.length)
    await sleep(500 + Math.random() * 500)
  }
  const chunks = Math.max(3, Math.round(file.size / 2200))
  update((db) => {
    Object.assign(db.policyDocs.find((d) => d.id === id), { status: 'indexed', chunks, indexedAt: nowIso() })
    logActivity(db, 'Indexed policy document', file.name)
  })
  return chunks
}

export const deletePolicyDocument = (id) => remove('policyDocs', id, 'policy document')

export async function reindexKnowledgeBase(onStage) {
  const docs = getDb().policyDocs
  for (let i = 0; i < docs.length; i++) {
    onStage?.(docs[i].name, (i + 1) / docs.length)
    await sleep(350)
  }
  update((db) => {
    db.policyDocs.forEach((d) => { d.status = 'indexed'; d.indexedAt = nowIso() })
    db.knowledgeBaseIndexedAt = nowIso()
    logActivity(db, 'Re-indexed knowledge base', `${docs.length} documents`)
  })
}

export async function queryPolicies(query, departmentId, topK = 5) {
  await simulateNetwork(500, 900)
  const refs = retrieve(getDb().rules, query, { departmentId: departmentId || null, topK })
  const answer = refs.length
    ? `Based on ${refs.length} retrieved polic${refs.length > 1 ? 'ies' : 'y'}: ${refs[0].text}${refs[1] ? ` Also relevant: ${refs[1].text}` : ''}`
    : 'No relevant policy was found. Consider adding a rule for this case.'
  return { refs, answer, simulated: true }
}

/* -------- University branding -------- */
export async function saveUniversity(patch) {
  await simulateNetwork(400, 800)
  update((db) => {
    Object.assign(db.university, patch)
    logActivity(db, 'Updated university configuration', Object.keys(patch).join(', '))
  })
}

/* -------- Announcements, sessions, roles, settings -------- */
export const saveAnnouncement = (a) => upsert('announcements', a, 'announcement')
export const deleteAnnouncement = (id) => remove('announcements', id, 'announcement')
export const saveSession = (s) => upsert('sessions', s, 'admission session')
export const deleteSession = (id) => remove('sessions', id, 'admission session')
export const saveRole = (r) => upsert('roles', r, 'role')
export async function deleteRole(id) {
  if (getDb().users.some((u) => u.roleId === id)) throw new ServiceError('Role is assigned to users')
  return remove('roles', id, 'role')
}

export async function activateSession(id) {
  await simulateNetwork(300, 600)
  update((db) => {
    db.sessions.forEach((s) => { s.status = s.id === id ? 'active' : s.status === 'active' ? 'closed' : s.status })
    const s = db.sessions.find((x) => x.id === id)
    Object.assign(db.university, { session: s.name, academicYear: s.academicYear, admissionOpens: s.opens, admissionCloses: s.closes })
    logActivity(db, 'Activated admission session', s.name)
  })
}

export async function saveSettings(patch) {
  await simulateNetwork(200, 500)
  update((db) => {
    Object.assign(db.settings, patch)
    logActivity(db, 'Updated general settings')
  })
}

/* -------- Merit lists & seat allocation -------- */
export async function generateMeritList(programId) {
  await simulateNetwork(700, 1200)
  return update((db) => {
    const program = db.programs.find((p) => p.id === programId)
    const ranked = db.applications
      .filter((a) => a.form.program.programId === programId && a.pipeline?.scorecard?.eligible && !['rejected', 'documents_required'].includes(a.status))
      .map((a) => ({ appId: a.id, name: a.form.personal.fullName, aggregate: a.pipeline.scorecard.aggregate, inter: Number(a.form.academic.inter.obtained), status: a.status }))
      .sort((x, y) => y.aggregate - x.aggregate || y.inter - x.inter)
      .map((r, i) => ({ ...r, rank: i + 1, allocated: i < program.seats }))
    const list = { id: uid('merit'), programId, programName: program.name, generatedAt: nowIso(), generatedBy: currentActorName(), seats: program.seats, closingMerit: ranked[Math.min(program.seats, ranked.length) - 1]?.aggregate ?? null, entries: ranked, published: false }
    db.meritLists = [list, ...db.meritLists.filter((m) => m.programId !== programId)]
    logActivity(db, 'Generated merit list', program.name)
    return list
  })
}

export async function publishMeritList(id) {
  await simulateNetwork(300, 600)
  update((db) => {
    const m = db.meritLists.find((x) => x.id === id)
    m.published = true
    m.publishedAt = nowIso()
    logActivity(db, 'Published merit list', m.programName)
  })
}

export async function setUserStatus(userId, status) {
  await simulateNetwork(200, 400)
  update((db) => {
    const u = db.users.find((x) => x.id === userId)
    u.status = status
    logActivity(db, `User ${status}`, u.email)
  })
}
