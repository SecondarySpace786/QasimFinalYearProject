/**
 * SIMULATED authentication. Passwords are salted and hashed before reaching browser
 * storage, but anything in the browser can be read and altered by its user, so this
 * is not a security boundary. A FastAPI backend must own authentication in production.
 */
import { getDb, update } from '../store/db'
import { getSession, setSession } from '../store/session'
import { hashPassword, makeSalt } from '../lib/sha256'
import { EMAIL_RE, validatePassword } from '../lib/validators'
import { nowIso, uid } from '../lib/utils'
import { logActivity, pushNotification, ServiceError, simulateNetwork } from './core'
import { queueTemplateEmail } from './emailService'

const findByEmail = (db, email) => db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase())
const code6 = () => String(Math.floor(100000 + Math.random() * 900000))

function assertCredentials({ email, password, confirmPassword }) {
  if (!EMAIL_RE.test(email)) throw new ServiceError('Enter a valid email address')
  const pwErr = validatePassword(password)
  if (pwErr) throw new ServiceError(pwErr)
  if (password !== confirmPassword) throw new ServiceError('Passwords do not match')
}

export async function registerStudent({ name, email, password, confirmPassword, acceptTerms }) {
  await simulateNetwork()
  if (!name?.trim()) throw new ServiceError('Full name is required')
  assertCredentials({ email, password, confirmPassword })
  if (!acceptTerms) throw new ServiceError('You must accept the terms and conditions')
  return update((db) => {
    if (findByEmail(db, email)) throw new ServiceError('An account with this email already exists')
    const salt = makeSalt()
    const user = { id: uid('usr'), role: 'student', name: name.trim(), email: email.trim().toLowerCase(), salt, passwordHash: hashPassword(password, salt), verified: false, verificationCode: code6(), status: 'active', createdAt: nowIso() }
    db.users.push(user)
    pushNotification(db, user.id, { title: 'Welcome to admissions', body: 'Verify your email to start your application.', type: 'info', link: '/student/apply' })
    queueTemplateEmail(db, 'tpl_registration', user, null)
    logActivity(db, 'Student registered', user.email, user.name)
    return { userId: user.id, email: user.email, verificationCode: user.verificationCode }
  })
}

export async function registerAdmin({ name, email, designation, universityId, password, confirmPassword, inviteCode }) {
  await simulateNetwork()
  if (!name?.trim() || !designation?.trim()) throw new ServiceError('Name and designation are required')
  assertCredentials({ email, password, confirmPassword })
  return update((db) => {
    const existing = findByEmail(db, email)
    if (existing && existing.status !== 'invited') throw new ServiceError('An account with this email already exists')
    const salt = makeSalt()
    const firstAdmin = !db.users.some((u) => u.role === 'admin' && u.status === 'active')
    // Invited admins with the right code, or the very first admin, are activated immediately.
    const invited = existing?.status === 'invited' && inviteCode && inviteCode === existing.inviteCode
    const status = firstAdmin || invited ? 'active' : 'pending'
    const user = existing || { id: uid('usr'), role: 'admin', createdAt: nowIso() }
    Object.assign(user, { name: name.trim(), email: email.trim().toLowerCase(), designation, universityId, salt, passwordHash: hashPassword(password, salt), verified: false, verificationCode: code6(), status, roleId: user.roleId || (firstAdmin ? 'role_super' : 'role_officer') })
    if (!existing) db.users.push(user)
    logActivity(db, 'Administrator registered', `${user.email} (${status})`, user.name)
    return { userId: user.id, email: user.email, verificationCode: user.verificationCode, status }
  })
}

export async function verifyEmail(email, code) {
  await simulateNetwork(300, 600)
  return update((db) => {
    const user = findByEmail(db, email)
    if (!user) throw new ServiceError('Account not found')
    if (user.verified) return true
    if (String(code).trim() !== user.verificationCode) throw new ServiceError('Incorrect verification code')
    user.verified = true
    delete user.verificationCode
    return true
  })
}

export function resendVerification(email) {
  return update((db) => {
    const user = findByEmail(db, email)
    if (!user) throw new ServiceError('Account not found')
    user.verificationCode = code6()
    return user.verificationCode
  })
}

export async function login({ email, password, role, remember }) {
  await simulateNetwork(400, 900)
  const db = getDb()
  const user = findByEmail(db, email)
  if (!user || !user.passwordHash || user.role !== role || hashPassword(password, user.salt) !== user.passwordHash) {
    throw new ServiceError('Invalid email or password')
  }
  if (!user.verified) throw Object.assign(new ServiceError('Please verify your email address first'), { code: 'unverified', verificationCode: user.verificationCode })
  if (user.status === 'pending') throw new ServiceError('Your administrator account is awaiting approval by a Super Administrator')
  if (user.status === 'suspended') throw new ServiceError('This account has been suspended')
  setSession({ userId: user.id, role: user.role, at: nowIso() }, remember)
  update((d) => {
    const u = d.users.find((x) => x.id === user.id)
    u.lastLoginAt = nowIso()
    if (role === 'admin') logActivity(d, 'Signed in', '', u.name)
  })
  return user
}

export function logout() {
  setSession(null)
}

export async function requestPasswordReset(email) {
  await simulateNetwork()
  return update((db) => {
    const user = findByEmail(db, email)
    // Same response whether or not the account exists, to avoid account enumeration.
    if (!user) return { token: null }
    user.resetToken = uid('rst')
    user.resetExpires = new Date(Date.now() + 30 * 60000).toISOString()
    return { token: user.resetToken }
  })
}

export async function resetPassword(token, password, confirmPassword) {
  await simulateNetwork()
  if (validatePassword(password)) throw new ServiceError(validatePassword(password))
  if (password !== confirmPassword) throw new ServiceError('Passwords do not match')
  return update((db) => {
    const user = db.users.find((u) => u.resetToken && u.resetToken === token)
    if (!user || new Date(user.resetExpires) < new Date()) throw new ServiceError('This reset link is invalid or has expired')
    user.salt = makeSalt()
    user.passwordHash = hashPassword(password, user.salt)
    delete user.resetToken
    delete user.resetExpires
    return { role: user.role }
  })
}

export async function changePassword(current, next, confirm) {
  await simulateNetwork()
  const s = getSession()
  return update((db) => {
    const user = db.users.find((u) => u.id === s?.userId)
    if (!user || hashPassword(current, user.salt) !== user.passwordHash) throw new ServiceError('Current password is incorrect')
    if (validatePassword(next)) throw new ServiceError(validatePassword(next))
    if (next !== confirm) throw new ServiceError('Passwords do not match')
    user.salt = makeSalt()
    user.passwordHash = hashPassword(next, user.salt)
    pushNotification(db, user.id, { title: 'Password changed', body: 'Your password was changed successfully.', type: 'success' })
    return true
  })
}

export async function updateProfile(patch) {
  await simulateNetwork(200, 400)
  const s = getSession()
  return update((db) => {
    const user = db.users.find((u) => u.id === s?.userId)
    Object.assign(user, patch)
    return user
  })
}

/* --------- Administrator approval & invitation workflow --------- */
export async function setAdminStatus(userId, status) {
  await simulateNetwork(200, 400)
  update((db) => {
    const u = db.users.find((x) => x.id === userId)
    u.status = status
    if (status === 'active') u.verified = true
    logActivity(db, `Administrator ${status === 'active' ? 'approved' : status}`, u.email)
  })
}

export async function inviteAdmin({ name, email, designation, roleId }) {
  await simulateNetwork()
  if (!EMAIL_RE.test(email)) throw new ServiceError('Enter a valid email address')
  return update((db) => {
    if (findByEmail(db, email)) throw new ServiceError('A user with this email already exists')
    const inviteCode = code6()
    db.users.push({ id: uid('usr'), role: 'admin', name, email: email.toLowerCase(), designation, roleId, status: 'invited', inviteCode, verified: false, universityId: db.university.id, createdAt: nowIso() })
    logActivity(db, 'Invited administrator', email)
    return { inviteCode }
  })
}

export async function updateAdmin(userId, patch) {
  await simulateNetwork(200, 400)
  update((db) => {
    Object.assign(db.users.find((u) => u.id === userId), patch)
    logActivity(db, 'Updated administrator', userId)
  })
}

export const currentUser = () => getDb().users.find((u) => u.id === getSession()?.userId) || null
