/**
 * Generates synthetic, clearly watermarked sample documents (SVG) so the demo never
 * needs real personal documents. Variants drive the simulated agents:
 *  - clean     → passes all checks
 *  - tampered  → Agent 1 flags editing-software metadata and ELA anomalies
 *  - mismatch  → Agent 3 finds marks that differ from the submitted form
 */
import { DOCUMENT_TYPES } from '../config/constants'

const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

function shell(title, subtitle, rows, { tampered = false, photo = false } = {}) {
  const lines = rows
    .map(([k, v], i) => `<text x="40" y="${200 + i * 34}" font-size="15" fill="#475569">${esc(k)}</text>
      <text x="300" y="${200 + i * 34}" font-size="16" font-weight="600" fill="#0f172a" ${tampered && i === rows.length - 1 ? 'font-family="Arial Black" fill="#111"' : ''}>${esc(v)}</text>`)
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="${260 + rows.length * 34 + 80}" viewBox="0 0 720 ${260 + rows.length * 34 + 80}" font-family="Georgia, serif">
  <rect width="100%" height="100%" fill="#fbf8ef"/>
  <rect x="14" y="14" width="692" height="${232 + rows.length * 34 + 80}" fill="none" stroke="#0b1f3a" stroke-width="3"/>
  <rect x="22" y="22" width="676" height="${216 + rows.length * 34 + 80}" fill="none" stroke="#c9a24b" stroke-width="1"/>
  <circle cx="80" cy="82" r="38" fill="#0b1f3a"/><text x="80" y="90" font-size="22" fill="#c9a24b" text-anchor="middle">★</text>
  <text x="380" y="72" font-size="24" font-weight="700" fill="#0b1f3a" text-anchor="middle">${esc(title)}</text>
  <text x="380" y="102" font-size="14" fill="#475569" text-anchor="middle">${esc(subtitle)}</text>
  ${photo ? '<rect x="580" y="46" width="90" height="110" fill="#e2e8f0" stroke="#94a3b8"/><circle cx="625" cy="86" r="20" fill="#94a3b8"/><rect x="598" y="112" width="54" height="34" rx="14" fill="#94a3b8"/>' : ''}
  <line x1="40" y1="150" x2="680" y2="150" stroke="#c9a24b"/>
  ${lines}
  <text x="360" y="${260 + rows.length * 34 + 40}" font-size="12" fill="#b91c1c" text-anchor="middle" font-family="Arial">SYNTHETIC SAMPLE DOCUMENT — FOR DEMONSTRATION ONLY — NOT A REAL RECORD</text>
  ${tampered ? `<rect x="292" y="${200 + (rows.length - 1) * 34 - 18}" width="140" height="26" fill="#fffbe6" opacity=".55"/>` : ''}
  <text x="360" y="300" font-size="64" fill="#0b1f3a" opacity=".05" text-anchor="middle" transform="rotate(-18 360 300)">SAMPLE</text>
</svg>`
}

function resultRows(form, level, variant) {
  const a = form?.academic?.[level] || {}
  const obtained = Number(a.obtained || 0)
  const shownObtained = variant === 'mismatch' ? obtained + 37 : variant === 'tampered' ? Math.min(Number(a.total || 0), obtained + 64) : obtained
  return [
    ['Name of Candidate', form?.personal?.fullName || 'Sample Candidate'],
    ["Father's Name", form?.personal?.fatherName || 'Sample Father'],
    ['Roll Number', a.rollNo || '000000'],
    ['Registration No.', a.regNo || '—'],
    ['Group', a.group || '—'],
    ['Year of Passing', a.year || '—'],
    ['Total Marks', a.total || '—'],
    ['Marks Obtained', shownObtained || '—'],
  ]
}

function svgFor(key, form, variant) {
  const p = form?.personal || {}
  const tampered = variant === 'tampered'
  switch (key) {
    case 'matric_result':
    case 'inter_result': {
      const level = key === 'matric_result' ? 'matric' : 'inter'
      const board = form?.academic?.[level]?.board || 'Board of Intermediate & Secondary Education'
      return shell(level === 'matric' ? 'Secondary School Certificate — Result Card' : 'Higher Secondary School Certificate — Result Card', board, resultRows(form, level, variant), { tampered, photo: true })
    }
    case 'matric_cert':
    case 'inter_cert':
      return shell(key === 'matric_cert' ? 'Secondary School Certificate' : 'Higher Secondary School Certificate', 'Certificate of Pass', [['Awarded to', p.fullName || 'Sample Candidate'], ['Son / Daughter of', p.fatherName || 'Sample Father'], ['Division', 'First']], { tampered })
    case 'cnic_front':
    case 'cnic_back':
    case 'guardian_cnic':
    case 'bform':
      return shell('Identity Card (Sample)', key === 'cnic_back' ? 'Reverse side' : 'Front side', [['Name', key === 'guardian_cnic' ? form?.guardian?.name || 'Sample Guardian' : p.fullName || 'Sample Candidate'], ['Identity Number', key === 'guardian_cnic' ? form?.guardian?.cnic || '00000-0000000-0' : p.cnic || '00000-0000000-0'], ['Date of Birth', p.dob || '—']], { tampered, photo: key !== 'cnic_back' })
    case 'domicile':
      return shell('Domicile Certificate', 'Office of the District Officer', [['Name', p.fullName || 'Sample Candidate'], ['District', form?.contact?.district || 'Gujrat'], ['Province', form?.contact?.province || 'Punjab']], { tampered })
    case 'entry_test': {
      const t = form?.academic?.entryTest || {}
      return shell('Entry Test Result', t.name || 'University Entry Test', [['Candidate', p.fullName || 'Sample Candidate'], ['Test Roll No.', t.rollNo || '—'], ['Total Marks', t.total || '—'], ['Marks Obtained', variant === 'mismatch' ? Number(t.obtained || 0) + 12 : t.obtained || '—']], { tampered })
    }
    case 'photo':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="380" viewBox="0 0 300 380"><rect width="300" height="380" fill="#dbe4f0"/><circle cx="150" cy="140" r="64" fill="#8ea2c0"/><rect x="60" y="220" width="180" height="160" rx="80" fill="#8ea2c0"/><text x="150" y="365" font-size="13" fill="#b91c1c" text-anchor="middle" font-family="Arial">SAMPLE PHOTO</text></svg>`
    default:
      return shell(DOCUMENT_TYPES.find((d) => d.key === key)?.name || 'Supporting Document', 'Issued for demonstration', [['Issued to', p.fullName || 'Sample Candidate'], ['Remarks', 'Character: Good']], { tampered })
  }
}

export function makeSampleDocument(key, form, variant = 'clean') {
  const svg = svgFor(key, form, variant)
  const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  const base = DOCUMENT_TYPES.find((d) => d.key === key)?.name.replace(/[^A-Za-z0-9]+/g, '_') || key
  return {
    name: `${base}${variant === 'clean' ? '' : `_${variant}`}_SAMPLE.svg`,
    size: svg.length,
    type: 'image/svg+xml',
    src,
    sample: true,
    variant,
    // Simulated metadata read by Agent 1. A tampered sample reports editing software.
    meta: { producer: variant === 'tampered' ? 'Adobe Photoshop 25.1 (Windows)' : 'Board Scanner FW 3.2', modified: variant === 'tampered' },
    uploadedAt: new Date().toISOString(),
    verification: 'pending',
  }
}
