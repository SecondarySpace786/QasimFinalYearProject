/**
 * Uploaded files live in IndexedDB (localStorage is too small for scans).
 * Document records keep `src: "idb:<key>"`; `resolveDocumentSrc` turns that into an object URL.
 * Sample documents keep `src: null` and are regenerated from the form on demand.
 */
import { makeSampleDocument } from './sampleDocuments'

const DB_NAME = 'agentadmit-files'
const STORE = 'files'

function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function tx(mode, fn) {
  const db = await open()
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode)
    const req = fn(t.objectStore(STORE))
    t.oncomplete = () => resolve(req?.result)
    t.onerror = () => reject(t.error)
  })
}

export const putFile = (key, blob) => tx('readwrite', (s) => s.put(blob, key))
export const getFile = (key) => tx('readonly', (s) => s.get(key))
export const deleteFile = (key) => tx('readwrite', (s) => s.delete(key))

const urlCache = new Map()

export async function resolveDocumentSrc(doc, key, form) {
  if (!doc) return null
  if (doc.src?.startsWith('idb:')) {
    if (urlCache.has(doc.src)) return urlCache.get(doc.src)
    const blob = await getFile(doc.src.slice(4))
    if (!blob) return null
    const url = URL.createObjectURL(blob)
    urlCache.set(doc.src, url)
    return url
  }
  if (doc.src) return doc.src
  if (doc.sample) return makeSampleDocument(key, form, doc.variant).src
  return null
}
