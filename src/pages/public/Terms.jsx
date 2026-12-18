import { FileText, ShieldCheck } from 'lucide-react'
import { Reveal } from '../../components/ui/Display'
import { formatDate } from '../../lib/utils'
import { useDb } from '../../store/db'

function Clause({ n, title, children }) {
  return (
    <Reveal as="section" className="scroll-mt-28">
      <h3 className="font-semibold text-ink-900">{n}. {title}</h3>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-ink-600">{children}</div>
    </Reveal>
  )
}

export default function Terms() {
  const u = useDb((db) => db.university)
  return (
    <>
      <section className="relative overflow-hidden bg-brand pb-14 pt-32 text-white sm:pt-36">
        <div className="absolute inset-0 bg-grid opacity-60" aria-hidden />
        <div className="container-page relative">
          <p className="eyebrow text-gold-300">{u.name}</p>
          <h1 className="mt-3 font-display text-4xl font-semibold sm:text-5xl">Terms &amp; Privacy Notice</h1>
          <p className="mt-3 text-ink-200">Applies to the online admissions portal for {u.session}. Last reviewed {formatDate(u.admissionOpens)}.</p>
          <nav className="mt-6 flex flex-wrap gap-2 text-sm" aria-label="On this page">
            <a href="#terms" className="rounded-full border border-white/20 px-4 py-1.5 hover:bg-white/10">Terms &amp; conditions</a>
            <a href="#privacy" className="rounded-full border border-white/20 px-4 py-1.5 hover:bg-white/10">Privacy notice</a>
          </nav>
        </div>
      </section>

      <div className="container-page grid gap-8 py-12 lg:grid-cols-2 lg:py-16">
        <article id="terms" className="card card-pad scroll-mt-24 space-y-6">
          <header className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ivory-200 text-brand"><FileText className="h-5 w-5" /></span><h2 className="font-display text-2xl font-semibold">Terms &amp; conditions</h2></header>
          <Clause n={1} title="Accuracy of information">
            <p>You confirm that all information and documents you submit are true, complete and your own. Submitting altered or forged documents leads to rejection and may be reported to the issuing board.</p>
          </Clause>
          <Clause n={2} title="Eligibility and merit">
            <p>Admission is offered on merit according to the published eligibility criteria and merit formula of each programme. Meeting the minimum criteria does not guarantee admission.</p>
            <p>{u.policies}</p>
          </Clause>
          <Clause n={3} title="Automated verification">
            <p>Documents are pre-screened by an automated verification pipeline that checks file integrity, extracts marks and compares them with your form. Its output is a recommendation only; the final decision is always made by the Admissions Committee.</p>
          </Clause>
          <Clause n={4} title="Deadlines and fees">
            <p>Applications must be submitted before {formatDate(u.admissionCloses)}. Fees shown on this portal are indicative and confirmed in the admission offer letter.</p>
          </Clause>
          <Clause n={5} title="Account responsibility">
            <p>Keep your password confidential. You are responsible for activity under your account. Contact {u.email} if you suspect unauthorised access.</p>
          </Clause>
        </article>

        <article id="privacy" className="card card-pad scroll-mt-24 space-y-6">
          <header className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><ShieldCheck className="h-5 w-5" /></span><h2 className="font-display text-2xl font-semibold">Privacy notice</h2></header>
          <div className="rounded-xl border border-violet-100 bg-violet-50 p-4 text-sm text-violet-900">
            <p className="font-semibold">Demonstration deployment</p>
            <p className="mt-1">This portal is a frontend demonstration. Everything you enter — accounts, forms and uploaded files — is stored <strong>only in this browser</strong> (local storage and IndexedDB). Nothing is sent to a server, and emails and AI results are simulated. Clearing your browser data removes it.</p>
          </div>
          <Clause n={1} title="What we collect">
            <p>Identity and contact details, guardian information, academic records, programme preferences and the documents you upload.</p>
          </Clause>
          <Clause n={2} title="Why we use it">
            <p>Solely to assess your eligibility, calculate merit, verify documents and communicate admission decisions.</p>
          </Clause>
          <Clause n={3} title="Privacy-preserving processing">
            <p>In a production deployment, verification models run on university-controlled servers. Your documents are never shared with external AI services or third parties.</p>
          </Clause>
          <Clause n={4} title="Retention and your rights">
            <p>Records of unsuccessful applicants are retained only as long as required by university policy. You may request access to or correction of your data by writing to {u.email}.</p>
          </Clause>
        </article>
      </div>
    </>
  )
}
