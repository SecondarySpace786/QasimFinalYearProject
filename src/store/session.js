import { useSyncExternalStore } from 'react'
import { SESSION_KEY } from '../config/constants'
import { useDb } from './db'

const listeners = new Set()
const read = () => {
  const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY)
  return raw ? JSON.parse(raw) : null
}
let session = read()

export function setSession(next, remember = false) {
  localStorage.removeItem(SESSION_KEY)
  sessionStorage.removeItem(SESSION_KEY)
  if (next) (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(next))
  session = next
  listeners.forEach((l) => l())
}

export const getSession = () => session

const subscribe = (l) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** Returns { session, user } where user is the live record from the store. */
export function useSession() {
  const s = useSyncExternalStore(subscribe, getSession)
  const user = useDb((db) => (s ? db.users.find((u) => u.id === s.userId) : null)) || null
  return { session: s, user }
}
