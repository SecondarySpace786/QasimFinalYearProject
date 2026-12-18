import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight, Bot, Building2, CheckCircle2, ClipboardList, FileCheck2, FileText, GitCompareArrows, GraduationCap, Lock, MailCheck,
  MapPin, Megaphone, Pin, Scale, ScanText, ShieldCheck, Upload, UserCheck, UserPlus, Armchair,
} from 'lucide-react'
import { AGENTS } from '../../config/agents'
import { DOCUMENT_TYPES } from '../../config/constants'
import { Badge, CountUp, Reveal } from '../ui/Display'
import { Button } from '../ui/Button'
import { Accordion } from '../ui/Overlay'
import { cn, formatDate } from '../../lib/utils'
import { ProgramCard, ProgramDetailModal } from './ProgramCard'

export function SectionHeading({ eyebrow, title, children, center = false, light = false }) {
  return (
    <Reveal className={cn('mb-10 max-w-2xl', center && 'mx-auto text-center')}>
      <p className={cn('eyebrow', light && 'text-gold-300')}>{eyebrow}</p>
      <h2 className={cn('section-title mt-2', light && 'text-white')}>{title}</h2>
      <div className={cn('gold-rule mt-4', center && 'mx-auto')} />
      {children && <p className={cn('mt-4 text-base leading-relaxed', light ? 'text-ink-200' : 'text-ink-500')}>{children}</p>}
    </Reveal>
  )
}

export function StatsStrip({ programs, departments, campuses }) {
  const seats = programs.reduce((s, p) => s + Number(p.seats || 0), 0)
  const stats = [
    { label: 'Programmes', value: programs.length, icon: GraduationCap },
    { label: 'Departments', value: departments, icon: Building2 },
    { label: 'Campuses', value: campuses, icon: MapPin },
    { label: 'Seats available', value: seats, icon: Armchair },
  ]
  return (
    <section className="relative z-10 -mt-12">
      <div className="container-page">
        <Reveal className="card grid grid-cols-2 divide-ink-100 md:grid-cols-4 md:divide-x">
          {stats.map((s) => (
            <div key={s.label} className="flex items-center gap-4 p-5 sm:p-6">
              <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-ivory-200 text-brand sm:flex"><s.icon className="h-5 w-5" /></span>
              <div>
                <p className="font-display text-3xl font-semibold text-ink-900"><CountUp value={s.value} /></p>
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">{s.label}</p>
              </div>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  )
}

export function ProgrammesSection({ programs }) {
  const faculties = useMemo(() => [...new Set(programs.map((p) => p.department.faculty))], [programs])
  const [faculty, setFaculty] = useState('all')
  const [selected, setSelected] = useState(null)
  const shown = faculty === 'all' ? programs : programs.filter((p) => p.department.faculty === faculty)
  return (
    <section id="programs" className="scroll-mt-20 py-20 sm:py-24">
      <div className="container-page">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow="Programmes" title="Find your programme">Undergraduate and graduate programmes offered for the current session, with seats, eligibility and fees.</SectionHeading>
          <Button to="/programs" variant="outline" iconRight={ArrowRight} className="mb-10">Full catalogue</Button>
        </div>
        <div className="mb-8 flex gap-2 overflow-x-auto pb-1 scrollbar-thin" role="tablist" aria-label="Filter by faculty">
          {['all', ...faculties].map((f) => (
            <button key={f} type="button" role="tab" aria-selected={faculty === f} onClick={() => setFaculty(f)}
              className={cn('whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-medium transition', faculty === f ? 'border-brand bg-brand text-white' : 'border-ink-200 bg-white text-ink-600 hover:border-ink-300')}>
              {f === 'all' ? 'All faculties' : f.replace('Faculty of ', '')}
            </button>
          ))}
        </div>
        <motion.div layout className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence>
            {shown.map((p, i) => <ProgramCard key={p.id} program={p} index={i} onOpen={setSelected} />)}
          </AnimatePresence>
        </motion.div>
      </div>
      <ProgramDetailModal program={selected} onClose={() => setSelected(null)} />
    </section>
  )
}

export function DepartmentsSection({ departments, programs }) {
  const byFaculty = departments.reduce((acc, d) => ({ ...acc, [d.faculty]: [...(acc[d.faculty] || []), d] }), {})
  return (
    <section className="bg-white py-20 sm:py-24">
      <div className="container-page">
        <SectionHeading eyebrow="Academic departments" title="Faculties & departments">Teaching departments admitting students this session, organised by faculty.</SectionHeading>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Object.entries(byFaculty).map(([faculty, deps], i) => (
            <Reveal key={faculty} delay={i * 0.05} className="rounded-2xl border border-ink-100 bg-ivory-50 p-6">
              <h3 className="font-display text-lg font-semibold text-ink-900">{faculty}</h3>
              <ul className="mt-4 space-y-3">
                {deps.map((d) => (
                  <li key={d.id} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-12 shrink-0 items-center justify-center rounded-lg bg-brand text-[11px] font-bold tracking-wide text-white">{d.code}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink-800">{d.name}</p>
                      <p className="text-xs text-ink-500">{d.description}</p>
                      <p className="mt-0.5 text-[11px] text-ink-400">{programs.filter((p) => p.departmentId === d.id).length} programme(s)</p>
                    </div>
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

export function EligibilitySection({ rules, programs }) {
  const general = rules.filter((r) => r.enabled && !r.departmentId && r.category !== 'Required Documents')
  return (
    <section id="eligibility" className="scroll-mt-20 py-20 sm:py-24">
      <div className="container-page grid gap-10 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <SectionHeading eyebrow="Eligibility" title="Who can apply">Criteria come directly from the admission policy rules maintained by the university — the same rules the eligibility agent cites.</SectionHeading>
          <ul className="space-y-4">
            {general.map((r, i) => (
              <Reveal as="li" key={r.id} delay={i * 0.05} className="flex gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-2" />
                <div><p className="font-semibold text-ink-800">{r.title}</p><p className="text-sm leading-relaxed text-ink-500">{r.text}</p></div>
              </Reveal>
            ))}
          </ul>
        </div>
        <Reveal className="card overflow-hidden self-start">
          <div className="border-b border-ink-100 px-5 py-4"><h3 className="font-semibold text-ink-900">Programme minimums</h3></div>
          <div className="max-h-[520px] overflow-auto scrollbar-thin">
            <table className="table-base">
              <thead><tr><th>Programme</th><th>Min. marks</th><th>Subjects</th><th>Entry test</th></tr></thead>
              <tbody>
                {programs.map((p) => (
                  <tr key={p.id}>
                    <td className="font-medium text-ink-800">{p.name}</td>
                    <td>{p.minPercentage}%</td>
                    <td className="text-xs">{p.requiredSubjects.join(', ') || 'Any group'}</td>
                    <td className="text-xs">{p.entryTest.required ? `${p.entryTest.name} ≥ ${p.entryTest.minScore}%` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

export function DocumentsSection() {
  return (
    <section className="bg-white py-20 sm:py-24">
      <div className="container-page">
        <SectionHeading eyebrow="Checklist" title="Required documents">Prepare clear scans or photos before you begin. Each file is checked for format and size on upload.</SectionHeading>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DOCUMENT_TYPES.map((d, i) => (
            <Reveal key={d.key} delay={(i % 6) * 0.04} className="flex gap-3 rounded-2xl border border-ink-100 p-4 transition hover:border-ink-200 hover:shadow-card">
              <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', d.required ? 'bg-brand/10 text-brand' : 'bg-ink-50 text-ink-400')}><FileText className="h-5 w-5" /></span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-ink-800">{d.name}</p>
                  <Badge tone={d.required ? 'red' : 'neutral'}>{d.required ? 'Required' : 'Optional'}</Badge>
                </div>
                <p className="mt-1 text-xs text-ink-500">{d.where}</p>
                <p className="mt-1.5 text-[11px] font-medium uppercase tracking-wide text-ink-400">{d.formats.join(', ')} · max {d.maxMb} MB</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

const STEPS = [
  { icon: UserPlus, title: 'Register', text: 'Create your applicant account and verify your email.' },
  { icon: ClipboardList, title: 'Complete the form', text: 'Seven guided steps — personal, contact, guardian, academics and programme choice. Drafts save automatically.' },
  { icon: Upload, title: 'Upload documents', text: 'Result cards, CNIC, domicile and photograph in PDF or image format.' },
  { icon: Bot, title: 'AI-assisted verification', text: 'Documents are pre-screened for integrity, data extraction and eligibility (simulated in this demo).' },
  { icon: UserCheck, title: 'Committee review', text: 'Admissions staff review every application and its verification scorecard.' },
  { icon: MailCheck, title: 'Decision email', text: 'You receive the decision by email and in your portal inbox.' },
]

export function ProcessSection() {
  return (
    <section id="process" className="scroll-mt-20 py-20 sm:py-24">
      <div className="container-page">
        <SectionHeading eyebrow="How to apply" title="Six steps to your admission" center />
        <ol className="relative grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((s, i) => (
            <Reveal as="li" key={s.title} delay={i * 0.07} className="card relative p-6">
              <span className="absolute right-5 top-4 font-display text-5xl font-semibold text-ink-50">{String(i + 1).padStart(2, '0')}</span>
              <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-gold-300 shadow-lift"><s.icon className="h-5 w-5" /></span>
              <h3 className="relative mt-5 font-semibold text-ink-900">{s.title}</h3>
              <p className="relative mt-1.5 text-sm leading-relaxed text-ink-500">{s.text}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  )
}

const AGENT_ICONS = { ShieldCheck, ScanText, GitCompareArrows, Scale }

export function VerificationSection() {
  return (
    <section className="relative overflow-hidden bg-brand py-20 text-white sm:py-24">
      <div className="absolute inset-0 bg-grid opacity-60" aria-hidden />
      <div className="container-page relative">
        <SectionHeading eyebrow="How verification works" title="Four agents. One human decision." light center>
          Uploaded documents pass through a privacy-preserving pipeline that runs on university infrastructure. The agents recommend — the Admissions Committee decides.
        </SectionHeading>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {AGENTS.map((a, i) => {
            const Icon = AGENT_ICONS[a.icon] || Bot
            return (
              <Reveal key={a.id} delay={i * 0.1} className="relative rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
                {i < AGENTS.length - 1 && <ArrowRight className="absolute -right-3.5 top-1/2 hidden h-5 w-5 -translate-y-1/2 text-gold-400 lg:block" aria-hidden />}
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-gold-300"><Icon className="h-5 w-5" /></span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-gold-300">{a.code}</span>
                </div>
                <h3 className="mt-4 font-semibold">{a.name}</h3>
                <p className="mt-1.5 line-clamp-4 text-sm text-ink-200">{a.description}</p>
              </Reveal>
            )
          })}
        </div>
        <Reveal className="mt-8 grid gap-3 text-sm text-ink-200 sm:grid-cols-3">
          {[[Lock, 'Local processing — documents never leave university servers'], [UserCheck, 'Human-in-the-loop — staff approve or override every result'], [FileCheck2, 'Explainable — every flag cites its evidence']].map(([Icon, t]) => (
            <p key={t} className="flex items-center gap-2.5 rounded-xl border border-white/10 px-4 py-3"><Icon className="h-4 w-4 shrink-0 text-gold-300" />{t}</p>
          ))}
        </Reveal>
        <p className="mt-6 text-center text-xs text-ink-300">In this demonstration deployment, all AI results are simulated in the browser.</p>
      </div>
    </section>
  )
}

export function AnnouncementsSection({ announcements }) {
  return (
    <section id="announcements" className="scroll-mt-20 bg-white py-20 sm:py-24">
      <div className="container-page">
        <SectionHeading eyebrow="News" title="Announcements" />
        {announcements.length === 0 ? <p className="text-sm text-ink-500">No announcements at the moment. Please check back soon.</p> : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {announcements.map((a, i) => (
              <Reveal as="article" key={a.id} delay={i * 0.06} className={cn('card flex flex-col p-6', a.pinned && 'ring-1 ring-gold-300')}>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-ink-400"><Megaphone className="h-3.5 w-3.5" />{formatDate(a.publishedAt)}</span>
                  {a.pinned && <Badge tone="gold"><Pin className="h-3 w-3" />Pinned</Badge>}
                </div>
                <h3 className="mt-3 font-display text-lg font-semibold text-ink-900">{a.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-500">{a.body}</p>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export function FaqSection({ university }) {
  const items = [
    { q: 'Who can apply for undergraduate programmes?', a: 'Candidates with an Intermediate (HSSC) or equivalent qualification meeting the minimum marks of their chosen programme. See the Eligibility section for programme-wise requirements.' },
    { q: `When is the last date to apply for ${university.session}?`, a: `Online applications close on ${formatDate(university.admissionCloses)}. Incomplete applications are not considered for merit.` },
    { q: 'Can I apply if my final Intermediate result is awaited?', a: 'Yes. Upload your Part-I result card; your admission remains provisional until you submit the final result before enrolment.' },
    { q: 'Which documents do I need?', a: 'A photograph, Matric and Intermediate result cards and certificates, your CNIC or B-Form, guardian CNIC and domicile certificate. Optional documents are listed in the checklist above.' },
    { q: 'How is my document verified?', a: 'An automated, privacy-preserving pipeline checks integrity, extracts marks and cross-checks them with your form. It only recommends — every decision is made by the Admissions Committee.' },
    { q: 'Is my personal data shared with third parties?', a: 'No. Verification runs entirely on university infrastructure. In this demonstration, all data stays in your browser.' },
    { q: 'How is the merit aggregate calculated?', a: 'Each programme publishes its own weights for Matric, Intermediate and entry test marks. Open any programme card to see its merit formula.' },
    { q: 'What happens if I am asked for more documents?', a: 'Your dashboard shows an action-required notice. Update the requested items and resubmit — your reference number stays the same.' },
    { q: 'Can I apply for more than one programme?', a: 'Choose your preferred programme in the form and list alternatives in programme preferences; merit is computed for each preference.' },
    { q: 'How will I know the decision?', a: 'You receive an email and a portal notification as soon as the Admissions Committee records a decision.' },
  ]
  return (
    <section id="faq" className="scroll-mt-20 py-20 sm:py-24">
      <div className="container-page grid gap-10 lg:grid-cols-[1fr_1.6fr]">
        <div>
          <SectionHeading eyebrow="FAQ" title="Frequently asked questions">Still have questions? Contact the admissions office at <a href={`mailto:${university.email}`} className="font-medium text-brand-2 hover:underline">{university.email}</a>.</SectionHeading>
          <Button to="/student/register" variant="gold" iconRight={ArrowRight}>Start your application</Button>
        </div>
        <Reveal><Accordion items={items} /></Reveal>
      </div>
    </section>
  )
}
