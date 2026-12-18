import { ArrowRight } from 'lucide-react'
import { Hero } from '../../components/public/Hero'
import {
  AnnouncementsSection, DepartmentsSection, DocumentsSection, EligibilitySection, FaqSection, ProcessSection, ProgrammesSection, StatsStrip, VerificationSection,
} from '../../components/public/LandingSections'
import { activeCatalogue } from '../../components/public/ProgramCard'
import { Button } from '../../components/ui/Button'
import { Reveal } from '../../components/ui/Display'
import { useDb } from '../../store/db'

function ClosingCta({ university }) {
  return (
    <section className="bg-white pb-20 sm:pb-24">
      <div className="container-page">
        <Reveal className="relative overflow-hidden rounded-3xl bg-brand px-6 py-12 text-center text-white sm:px-12">
          <div className="absolute inset-0 bg-grid opacity-60" aria-hidden />
          <div className="relative">
            <h2 className="font-display text-3xl font-semibold sm:text-4xl">Ready to join {university.shortName}?</h2>
            <p className="mx-auto mt-3 max-w-xl text-ink-200">Create your account today and complete your {university.session} application at your own pace — your progress is saved automatically.</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Button to="/student/register" variant="gold" size="lg" iconRight={ArrowRight}>Apply Now</Button>
              <Button to="/programs" variant="outline-light" size="lg">Browse programmes</Button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

export default function Landing() {
  const university = useDb((db) => db.university)
  const programs = useDb(activeCatalogue)
  const departments = useDb((db) => db.departments.filter((d) => d.status !== 'inactive'))
  const rules = useDb((db) => db.rules)
  const announcements = useDb((db) => db.announcements
    .filter((a) => a.status === 'published' && a.audience === 'public')
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || String(b.publishedAt).localeCompare(String(a.publishedAt))))

  return (
    <>
      <Hero />
      <StatsStrip programs={programs} departments={departments.length} campuses={university.campuses?.length || 1} />
      <ProgrammesSection programs={programs} />
      <DepartmentsSection departments={departments} programs={programs} />
      <EligibilitySection rules={rules} programs={programs} />
      <DocumentsSection />
      <ProcessSection />
      <VerificationSection />
      <AnnouncementsSection announcements={announcements} />
      <FaqSection university={university} />
      <ClosingCta university={university} />
    </>
  )
}
