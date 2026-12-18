import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { GraduationCap, RotateCcw } from 'lucide-react'
import { activeCatalogue, ProgramCard, ProgramDetailModal } from '../../components/public/ProgramCard'
import { Button } from '../../components/ui/Button'
import { Select } from '../../components/ui/Field'
import { SearchInput } from '../../components/ui/Inputs'
import { EmptyState } from '../../components/ui/Display'
import { useDb } from '../../store/db'

const EMPTY_FILTERS = { q: '', faculty: '', departmentId: '', level: '', shift: '' }
const unique = (list) => [...new Set(list)].sort()

export default function Programs() {
  const university = useDb((db) => db.university)
  const programs = useDb(activeCatalogue)
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [selected, setSelected] = useState(null)
  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value, ...(k === 'faculty' ? { departmentId: '' } : {}) }))

  const options = useMemo(() => ({
    faculties: unique(programs.map((p) => p.department.faculty)),
    departments: [...new Map(programs.filter((p) => !filters.faculty || p.department.faculty === filters.faculty).map((p) => [p.department.id, p.department])).values()],
    levels: unique(programs.map((p) => p.degreeLevel)),
    shifts: unique(programs.flatMap((p) => p.shifts)),
  }), [programs, filters.faculty])

  const term = filters.q.trim().toLowerCase()
  const results = programs.filter((p) =>
    (!term || `${p.name} ${p.department.name} ${p.department.faculty}`.toLowerCase().includes(term))
    && (!filters.faculty || p.department.faculty === filters.faculty)
    && (!filters.departmentId || p.departmentId === filters.departmentId)
    && (!filters.level || p.degreeLevel === filters.level)
    && (!filters.shift || p.shifts.includes(filters.shift)))
  const active = Object.values(filters).some(Boolean)

  return (
    <>
      <section className="relative overflow-hidden bg-brand pb-16 pt-32 text-white sm:pt-36">
        <div className="absolute inset-0 bg-grid opacity-60" aria-hidden />
        <div className="container-page relative">
          <p className="eyebrow text-gold-300">{university.name} · {university.session}</p>
          <h1 className="mt-3 font-display text-4xl font-semibold sm:text-5xl">Programme catalogue</h1>
          <p className="mt-4 max-w-2xl text-ink-200">Compare programmes by faculty, degree level and shift. Open any programme for its merit formula, eligibility and fee structure.</p>
        </div>
      </section>

      <section className="container-page py-10 sm:py-14">
        <div className="card mb-8 grid gap-4 p-5 md:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <p className="label">Search</p>
            <SearchInput value={filters.q} onChange={(q) => setFilters((f) => ({ ...f, q }))} placeholder="Search programmes…" />
          </div>
          <Select label="Faculty" value={filters.faculty} onChange={set('faculty')} placeholder="All faculties" options={options.faculties} />
          <Select label="Department" value={filters.departmentId} onChange={set('departmentId')} placeholder="All departments" options={options.departments.map((d) => ({ value: d.id, label: d.name }))} />
          <Select label="Degree level" value={filters.level} onChange={set('level')} placeholder="All levels" options={options.levels} />
          <Select label="Shift" value={filters.shift} onChange={set('shift')} placeholder="Any shift" options={options.shifts} />
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-500" aria-live="polite"><span className="font-semibold text-ink-800">{results.length}</span> of {programs.length} programmes</p>
          {active && <Button size="sm" variant="ghost" icon={RotateCcw} onClick={() => setFilters(EMPTY_FILTERS)}>Clear filters</Button>}
        </div>

        {results.length === 0 ? (
          <div className="card"><EmptyState icon={GraduationCap} title="No programmes match your filters" description="Try a different search term or clear the filters." action={<Button variant="outline" onClick={() => setFilters(EMPTY_FILTERS)}>Clear filters</Button>} /></div>
        ) : (
          <motion.div layout className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <AnimatePresence>{results.map((p, i) => <ProgramCard key={p.id} program={p} index={i} onOpen={setSelected} />)}</AnimatePresence>
          </motion.div>
        )}
      </section>
      <ProgramDetailModal program={selected} onClose={() => setSelected(null)} />
    </>
  )
}
