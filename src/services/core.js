/** Cross-cutting helpers shared by all services: latency simulation, activity log, notifications. */
import { getSession } from '../store/session'
import { getDb } from '../store/db'
import { nowIso, sleep, uid } from '../lib/utils'

/** Every service call goes through here so the UI shows realistic loading states. */
export async function simulateNetwork(min = 250, max = 700) {
  await sleep(min + Math.random() * (max - min))
}

export function currentActorName() {
  const s = getSession()
  return getDb().users.find((u) => u.id === s?.userId)?.name || 'System'
}

export function logActivity(db, action, target = '', actor = currentActorName()) {
  db.activity.unshift({ id: uid('act'), at: nowIso(), actor, action, target })
  db.activity = db.activity.slice(0, 300)
}

export function pushNotification(db, userId, { title, body, type = 'info', link = '' }) {
  db.notifications.unshift({ id: uid('ntf'), userId, title, body, type, link, read: false, at: nowIso() })
}

export class ServiceError extends Error {}
