import { motion } from 'framer-motion'
import { ArrowLeft, Compass, GraduationCap, Home, LogIn } from 'lucide-react'
import { UniversityLogo, useUniversity } from '../../components/brand/Brand'
import { Button } from '../../components/ui/Button'

export default function NotFound() {
  const u = useUniversity()
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-brand px-4 py-16 text-white">
      <div className="absolute inset-0 bg-grid opacity-60" aria-hidden />
      <div className="absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold-500/10 blur-[120px]" aria-hidden />
      <motion.div className="relative max-w-lg text-center" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
        <UniversityLogo className="mx-auto h-14 w-14" />
        <p className="mt-8 font-display text-[110px] font-semibold leading-none text-white/90 sm:text-[140px]">
          4<motion.span className="inline-block text-gold-400" animate={{ rotate: [0, 12, -12, 0] }} transition={{ duration: 4, repeat: Infinity }}><Compass className="inline h-[0.75em] w-[0.75em] align-[-0.05em]" aria-hidden /></motion.span>4
        </p>
        <h1 className="mt-4 font-display text-2xl font-semibold sm:text-3xl">This page has wandered off campus</h1>
        <p className="mt-3 text-ink-200">The page you are looking for does not exist or has moved. Let us guide you back to {u.name} admissions.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button to="/" variant="gold" icon={Home}>Home</Button>
          <Button to="/programs" variant="outline-light" icon={GraduationCap}>Programmes</Button>
          <Button to="/student/login" variant="outline-light" icon={LogIn}>Student login</Button>
        </div>
        <button type="button" onClick={() => window.history.back()} className="mt-6 inline-flex items-center gap-1.5 text-sm text-ink-300 hover:text-white"><ArrowLeft className="h-4 w-4" />Go back</button>
      </motion.div>
    </main>
  )
}
