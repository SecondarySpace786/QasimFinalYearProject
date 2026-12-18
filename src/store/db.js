/**
 * Single source of truth for the demo, persisted to localStorage.
 * Services mutate it through `update`; React reads it through `useDb`.
 * Swapping this for REST calls only touches src/services/*.
 */
import { useSyncExternalStore } from 'react'
import { STORAGE_KEY } from '../config/constants'
import { buildSeed } from '../data/seed'

let state = null
const listeners = new Set()

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    /* corrupted storage falls through to a fresh seed */
  }
  const seeded = buildSeed()
  persist(seeded)
  return seeded
}

function persist(next) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch (err) {
    console.warn('AgentAdmit: browser storage is full; latest change kept in memory only.', err)
  }
}

export function getDb() {
  if (!state) state = load()
  return state
}

/** Applies a mutator to a deep copy, persists it and notifies subscribers. */
export function update(mutator) {
  const draft = structuredClone(getDb())
  const result = mutator(draft)
  state = draft
  persist(draft)
  listeners.forEach((l) => l())
  return result
}

export function resetDb() {
  state = buildSeed()
  persist(state)
  listeners.forEach((l) => l())
}

export function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// Keep several open tabs (student + admin) in sync during demonstrations.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== STORAGE_KEY || !e.newValue) return
    state = JSON.parse(e.newValue)
    listeners.forEach((l) => l())
  })
}

export function useDb(selector = (db) => db) {
  return selector(useSyncExternalStore(subscribe, getDb))
}
