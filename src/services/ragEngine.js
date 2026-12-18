/**
 * Frontend stand-in for the proposal's retrieval layer (§10).
 * Real system: all-MiniLM-L6-v2 → 384-d vectors in SQLite, cosine ranking in NumPy.
 * Here: a hashed bag-of-words vector of the same dimension, ranked by cosine similarity.
 * The ranking is real arithmetic; the "embedding" is a simulation.
 */
export const EMBEDDING_DIM = 384

const STOP = new Set('a an the of and or to in for with at on by is are be as from this that all any must least than within per each its it'.split(' '))

export const tokenize = (text = '') =>
  text.toLowerCase().replace(/[^a-z0-9%\s]/g, ' ').split(/\s+/).filter((w) => w && !STOP.has(w))

function hash(word) {
  let h = 5381
  for (let i = 0; i < word.length; i++) h = (h * 33) ^ word.charCodeAt(i)
  return Math.abs(h) % EMBEDDING_DIM
}

export function embed(text) {
  const v = new Float32Array(EMBEDDING_DIM)
  for (const w of tokenize(text)) {
    v[hash(w)] += 1
    if (w.length > 4) v[hash(w.slice(0, 5))] += 0.5 // crude stemming
  }
  return v
}

export function cosine(a, b) {
  let dot = 0, na = 0, nb = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0
}

/** Splits rule text into sentence-sized chunks with their department metadata. */
export function chunkRules(rules) {
  return rules
    .filter((r) => r.enabled)
    .flatMap((r) =>
      r.text.split(/(?<=\.)\s+/).filter(Boolean).map((sentence, i) => ({
        id: `${r.id}#${i + 1}`,
        ruleId: r.id,
        title: r.title,
        category: r.category,
        departmentId: r.departmentId,
        text: sentence,
      })),
    )
}

/**
 * Department-filtered retrieval: general rules (no department) plus rules of the
 * given department, ranked by cosine similarity to the query.
 */
export function retrieve(rules, query, { departmentId = null, topK = 4 } = {}) {
  const q = embed(query)
  return chunkRules(rules)
    .filter((c) => !departmentId || !c.departmentId || c.departmentId === departmentId)
    .map((c) => ({ ...c, score: cosine(q, embed(`${c.title} ${c.category} ${c.text}`)) }))
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
}
