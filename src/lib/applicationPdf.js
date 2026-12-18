/**
 * Generates a printable PDF summary of an application with jsPDF.
 * Contract (used by student and admin pages):
 *   downloadApplicationPdf(application, db) → void (triggers a download named <id>.pdf)
 */
import { jsPDF } from 'jspdf'
import { DOCUMENT_TYPES, STATUS } from '../config/constants'
import { getDb } from '../store/db'
import { formatDate, formatDateTime, percentage } from './utils'

const PAGE_W = 595.28
const PAGE_H = 841.89
const MARGIN = 40
const CONTENT_W = PAGE_W - MARGIN * 2
const FOOTER_H = 36
const INK = [11, 31, 58]
const MUTED = [107, 125, 158]
const GOLD = [201, 162, 75]
const RULE = [228, 232, 240]

const hexToRgb = (hex = '#0B1F3A') => {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  const n = parseInt(full, 16)
  return Number.isNaN(n) ? INK : [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

// Standard PDF fonts only cover Windows-1252; replace the few symbols the UI uses.
const clean = (v) => (v === null || v === undefined || v === '' ? '—' : String(v))
  .replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/→/g, '->').replace(/[^\x20-\x7E -ÿ–—‘’“”•·]/g, '')

const pct = (q = {}) => {
  const p = percentage(q.obtained, q.total)
  return p === '' ? '—' : `${p}%`
}

/** Small cursor-based layout helper over jsPDF. */
function createWriter(doc) {
  let y = MARGIN
  const w = {
    get y() { return y },
    set y(v) { y = v },
    ensure(height) {
      if (y + height > PAGE_H - FOOTER_H - 10) {
        doc.addPage()
        y = MARGIN
      }
    },
    section(title) {
      w.ensure(40)
      y += 10
      doc.setFont('helvetica', 'bold').setFontSize(11.5).setTextColor(...INK)
      doc.text(clean(title).toUpperCase(), MARGIN, y)
      doc.setDrawColor(...GOLD).setLineWidth(1.2).line(MARGIN, y + 5, MARGIN + 36, y + 5)
      y += 20
    },
    pairs(items, cols = 2) {
      const colW = CONTENT_W / cols
      for (let i = 0; i < items.length; i += cols) {
        const row = items.slice(i, i + cols)
        const heights = row.map(([, value]) => doc.splitTextToSize(clean(value), colW - 12).length)
        const h = 12 + Math.max(...heights) * 12 + 6
        w.ensure(h)
        row.forEach(([label, value], c) => {
          const x = MARGIN + c * colW
          doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...MUTED)
          doc.text(clean(label).toUpperCase(), x, y)
          doc.setFont('helvetica', 'bold').setFontSize(9.5).setTextColor(...INK)
          doc.text(doc.splitTextToSize(clean(value), colW - 12), x, y + 12)
        })
        y += h
      }
    },
    table(headers, rows, widths) {
      const total = widths.reduce((a, b) => a + b, 0)
      const cols = widths.map((x) => (x / total) * CONTENT_W)
      const drawRow = (cells, header) => {
        const lines = cells.map((cell, i) => doc.splitTextToSize(clean(cell), cols[i] - 8))
        const h = Math.max(...lines.map((l) => l.length)) * 11 + 8
        w.ensure(h)
        if (header) doc.setFillColor(243, 245, 249).rect(MARGIN, y - 2, CONTENT_W, h, 'F')
        doc.setFont('helvetica', header ? 'bold' : 'normal').setFontSize(header ? 7.5 : 8.5).setTextColor(...(header ? MUTED : INK))
        let x = MARGIN
        lines.forEach((l, i) => {
          doc.text(l, x + 4, y + 9)
          x += cols[i]
        })
        y += h
        doc.setDrawColor(...RULE).setLineWidth(0.5).line(MARGIN, y - 2, MARGIN + CONTENT_W, y - 2)
      }
      drawRow(headers.map((h) => h.toUpperCase()), true)
      rows.forEach((r) => drawRow(r, false))
      y += 6
    },
    paragraph(text, size = 9) {
      doc.setFont('helvetica', 'normal').setFontSize(size).setTextColor(...INK)
      const lines = doc.splitTextToSize(clean(text), CONTENT_W)
      w.ensure(lines.length * (size + 3))
      doc.text(lines, MARGIN, y)
      y += lines.length * (size + 3) + 4
    },
  }
  return w
}

/** Returns a PNG data URL for the logo if it is already loaded on the page (or is a data URL). */
function logoDataUrl(src) {
  if (!src) return null
  if (src.startsWith('data:image/png') || src.startsWith('data:image/jp')) return src
  const img = [...document.images].find((i) => i.complete && i.naturalWidth && i.getAttribute('src') === src)
  if (!img) return null
  try {
    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    canvas.getContext('2d').drawImage(img, 0, 0)
    return canvas.toDataURL('image/png')
  } catch {
    return null
  }
}

function drawLogo(doc, university) {
  const data = logoDataUrl(university.logo)
  if (!data) return 0
  try {
    const { width, height } = doc.getImageProperties(data)
    const h = 46
    const w = Math.min(90, (width / height) * h)
    doc.setFillColor(255, 255, 255).roundedRect(MARGIN, 20, w + 12, h + 8, 6, 6, 'F')
    doc.addImage(data, 'PNG', MARGIN + 6, 24, w, h)
    return w + 26
  } catch {
    return 0
  }
}

function drawHeader(doc, university, application, brand) {
  doc.setFillColor(...brand).rect(0, 0, PAGE_W, 86, 'F')
  doc.setFillColor(...GOLD).rect(0, 86, PAGE_W, 3, 'F')
  const x = MARGIN + drawLogo(doc, university)
  doc.setFont('helvetica', 'bold').setFontSize(17).setTextColor(255, 255, 255)
  doc.text(clean(university.name), x, 38)
  doc.setFont('helvetica', 'normal').setFontSize(9.5).setTextColor(...GOLD)
  doc.text(clean(`Admissions ${university.session} · Application Summary`), x, 56)
  doc.setFontSize(8).setTextColor(220, 226, 236)
  doc.text(clean(university.address || ''), x, 72, { maxWidth: CONTENT_W - 170 - (x - MARGIN) })
  doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...GOLD)
  doc.text('REFERENCE NO.', PAGE_W - MARGIN, 34, { align: 'right' })
  doc.setFont('helvetica', 'bold').setFontSize(13).setTextColor(255, 255, 255)
  doc.text(clean(application.id), PAGE_W - MARGIN, 52, { align: 'right' })
}

function drawFooters(doc) {
  const pages = doc.getNumberOfPages()
  const generated = formatDateTime(new Date().toISOString())
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i)
    doc.setDrawColor(...RULE).setLineWidth(0.5).line(MARGIN, PAGE_H - FOOTER_H, PAGE_W - MARGIN, PAGE_H - FOOTER_H)
    doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...MUTED)
    doc.text(clean(`Generated by AgentAdmit — demonstration system · ${generated}`), MARGIN, PAGE_H - FOOTER_H + 14)
    doc.text(`Page ${i} of ${pages}`, PAGE_W - MARGIN, PAGE_H - FOOTER_H + 14, { align: 'right' })
  }
}

function embedPhoto(doc, photo, x, y) {
  const match = /^data:image\/(png|jpe?g);base64,/i.exec(photo?.src || '')
  if (!match) return false
  try {
    doc.addImage(photo.src, match[1].toUpperCase().startsWith('J') ? 'JPEG' : 'PNG', x, y, 72, 90)
    doc.setDrawColor(...GOLD).setLineWidth(1).rect(x, y, 72, 90)
    return true
  } catch {
    return false
  }
}

export function downloadApplicationPdf(application, db) {
  if (!application) return
  const source = db || getDb()
  const university = source.university
  const f = application.form || {}
  const p = f.personal || {}
  const c = f.contact || {}
  const g = f.guardian || {}
  const a = f.academic || {}
  const pr = f.program || {}
  const programName = (id) => source.programs.find((x) => x.id === id)?.name
  const dept = source.departments.find((d) => d.id === pr.departmentId)

  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  doc.setProperties({ title: `Application ${application.id}`, subject: `${university.name} admission application`, creator: 'AgentAdmit' })
  drawHeader(doc, university, application, hexToRgb(university.primaryColor))

  const w = createWriter(doc)
  w.y = 112
  const hasPhoto = embedPhoto(doc, f.documents?.photo, PAGE_W - MARGIN - 72, 104)
  const metaWidth = hasPhoto ? CONTENT_W - 90 : CONTENT_W
  doc.setFont('helvetica', 'bold').setFontSize(15).setTextColor(...INK)
  doc.text(clean(p.fullName), MARGIN, w.y, { maxWidth: metaWidth })
  w.y += 22
  const meta = [
    ['Status', STATUS[application.status]?.label || application.status],
    ['Submitted', formatDateTime(application.submittedAt)],
    ['Last updated', formatDateTime(application.updatedAt)],
    ['Programme', programName(pr.programId)],
  ]
  meta.forEach(([label, value], i) => {
    const x = MARGIN + (i % 2) * (metaWidth / 2)
    const yy = w.y + Math.floor(i / 2) * 26
    doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...MUTED).text(label.toUpperCase(), x, yy)
    doc.setFont('helvetica', 'bold').setFontSize(9.5).setTextColor(...INK).text(clean(value), x, yy + 12, { maxWidth: metaWidth / 2 - 10 })
  })
  w.y = Math.max(w.y + 52, hasPhoto ? 206 : 0)

  w.section('Personal information')
  w.pairs([
    ['Full name', p.fullName], ["Father's name", p.fatherName], ["Mother's name", p.motherName],
    ['Date of birth', p.dob && formatDate(p.dob)], ['Gender', p.gender], ['CNIC / B-Form', p.cnic],
    ['Nationality', p.nationality], ['Religion', p.religion], ['Domicile', p.domicile], ['Marital status', p.maritalStatus],
  ], 3)

  w.section('Contact details')
  w.pairs([
    ['Email', c.email], ['Mobile', c.mobile && `${c.countryCode} ${c.mobile}`], ['Alternative number', c.altMobile && `${c.countryCode} ${c.altMobile}`],
    ['City / district', [c.city, c.district].filter(Boolean).join(', ')], ['Province', c.province], ['Country / postal code', [c.country, c.postalCode].filter(Boolean).join(' ')],
  ], 3)
  w.pairs([['Permanent address', c.permanentAddress], ['Current address', c.sameAsPermanent ? 'Same as permanent address' : c.currentAddress]], 2)

  w.section('Guardian information')
  w.pairs([
    ['Name', g.name], ['Relationship', g.relationship], ['CNIC', g.cnic], ['Occupation', g.occupation],
    ['Contact', g.phone && `+92 ${g.phone}`], ['Email', g.email], ['Monthly income', g.monthlyIncome && `PKR ${Number(g.monthlyIncome).toLocaleString('en-PK')}`],
  ], 3)

  w.section('Academic record')
  const q = (label, x = {}) => [label, [x.institute, x.board].filter(Boolean).join(' / '), x.rollNo, x.year, `${x.obtained || '—'} / ${x.total || '—'}`, pct(x), [x.group, x.grade && `Grade ${x.grade}`].filter(Boolean).join(', ')]
  const rows = [q('Matric / SSC', a.matric), q('Intermediate / HSSC', a.inter), ...(a.additional || []).map((r) => q(r.qualification || 'Additional', r))]
  if (a.entryTest?.name) rows.push([`Entry test: ${a.entryTest.name}`, '—', a.entryTest.rollNo, a.entryTest.date && formatDate(a.entryTest.date), `${a.entryTest.obtained || '—'} / ${a.entryTest.total || '—'}`, pct(a.entryTest), ''])
  w.table(['Qualification', 'Institute / board', 'Roll no.', 'Year', 'Marks', '%', 'Group / grade'], rows, [1.3, 2, 0.9, 0.8, 1, 0.7, 1.3])

  w.section('Programme selection')
  w.pairs([
    ['First choice', programName(pr.programId)], ['Department', dept?.name], ['Faculty', pr.faculty],
    ['Campus', pr.campus], ['Degree level', pr.degreeLevel], ['Shift', pr.shift],
    ['Other preferences', (pr.preferences || []).map(programName).filter(Boolean).join(', ') || 'None'], ['Admission category', pr.category], ['Quota', pr.quota],
  ], 3)

  w.section('Uploaded documents')
  const docs = DOCUMENT_TYPES.filter((t) => f.documents?.[t.key])
  const verification = { pending: 'Pending verification', verified: 'Verified', rejected: 'Rejected' }
  if (docs.length) {
    w.table(['Document', 'File', 'Source', 'Verification'], docs.map((t) => {
      const d = f.documents[t.key]
      return [t.name, d.name, d.sample ? `Synthetic sample${d.variant !== 'clean' ? ` (${d.variant})` : ''}` : 'Applicant upload', verification[d.verification] || d.verification]
    }), [2, 2.4, 1.3, 1.2])
  } else {
    w.paragraph('No documents uploaded.')
  }

  w.section('Declaration')
  w.paragraph(f.declaration
    ? `The applicant declared that the information provided is true and complete and that the uploaded documents are genuine, and accepted that ${university.name} may verify them with the issuing authorities. Final admission decisions are made by the Admissions Committee.`
    : 'The declaration has not been accepted.')
  w.paragraph('AI verification results, where shown elsewhere, are simulated in this demonstration and are advisory only.', 8)

  drawFooters(doc)
  doc.save(`${application.id}.pdf`)
}
