import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Cloud, Eye, FileClock, Info, Loader2, Save, Send, X } from 'lucide-react'
import { STATUS } from '../../config/constants'
import { cn, timeAgo } from '../../lib/utils'
import { discardDraft, saveDraft, submitApplication } from '../../services/applicationService'
import { runPipeline } from '../../services/pipelineService'
import { getDb, useDb } from '../../store/db'
import { useSession } from '../../store/session'
import { Button } from '../../components/ui/Button'
import { EmptyState, PageHeader, StatusBadge } from '../../components/ui/Display'
import { ConfirmDialog, Modal, useToast } from '../../components/ui/Overlay'
import { EDITABLE_STATUSES, STEPS, getIn, hydrateForm, setIn, validateAll } from '../../components/apply/applyModel'
import { StepProgress } from '../../components/apply/StepProgress'
import { StepPersonal } from '../../components/apply/StepPersonal'
import { StepContact } from '../../components/apply/StepContact'
import { StepGuardian } from '../../components/apply/StepGuardian'
import { StepAcademic } from '../../components/apply/StepAcademic'
import { StepProgram } from '../../components/apply/StepProgram'
import { StepDocuments } from '../../components/apply/StepDocuments'
import { StepReview } from '../../components/apply/StepReview'
import { ReviewSummary } from '../../components/apply/ReviewSummary'
import { SubmitSuccess } from '../../components/apply/SubmitSuccess'

const STEP_COMPONENTS = [StepPersonal, StepContact, StepGuardian, StepAcademic, StepProgram, StepDocuments, StepReview]
const AUTOSAVE_MS = 800

function loadInitial(user, editable) {
  const draft = getDb().drafts?.[user.id]
  if (draft) return { form: hydrateForm(draft.form, user), step: draft.step || 0, savedAt: draft.savedAt, restored: true }
  if (editable) return { form: hydrateForm(editable.form, user), step: 0, savedAt: null, restored: false, maxReached: STEPS.length - 1 }
  return { form: hydrateForm(null, user), step: 0, savedAt: null, restored: false }
}

const focusPath = (path) => requestAnimationFrame(() => {
  const el = document.querySelector(`[data-path="${CSS.escape(path)}"]`)
  el?.focus()
  el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
})

function SaveIndicator({ pending, savedAt }) {
  const [, tick] = useState(0)
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 30000)
    return () => clearInterval(t)
  }, [])
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-500" aria-live="polite">
      {pending ? <><Loader2 className="h-3.5 w-3.5 animate-spin" />Saving…</> : savedAt ? <><Cloud className="h-3.5 w-3.5 text-emerald-600" />Saved · {timeAgo(savedAt)}</> : <><Cloud className="h-3.5 w-3.5" />Not saved yet</>}
    </span>
  )
}

function ErrorSummary({ errors, onFocus }) {
  const entries = Object.entries(errors)
  return (
    <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-red-100 bg-red-50 p-4" role="alert">
      <p className="flex items-center gap-2 text-sm font-semibold text-red-700"><AlertCircle className="h-4 w-4" />Please fix {entries.length} {entries.length === 1 ? 'issue' : 'issues'} before continuing</p>
      <ul className="mt-2 space-y-1 pl-6 text-sm text-red-700">
        {entries.slice(0, 8).map(([path, msg]) => (
          <li key={path} className="list-disc"><button type="button" className="text-left underline-offset-2 hover:underline" onClick={() => onFocus(path)}>{msg}</button></li>
        ))}
        {entries.length > 8 && <li className="list-disc">…and {entries.length - 8} more</li>}
      </ul>
    </motion.div>
  )
}

function Banner({ tone = 'royal', icon: Icon = Info, children, onClose }) {
  const tones = { royal: 'border-royal-100 bg-royal-50 text-royal-700', orange: 'border-orange-100 bg-orange-50 text-orange-800', emerald: 'border-emerald-100 bg-emerald-50 text-emerald-700' }
  return (
    <div className={cn('flex items-start gap-3 rounded-2xl border p-4 text-sm', tones[tone])}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
      {onClose && <button type="button" onClick={onClose} className="rounded p-0.5 opacity-70 hover:opacity-100" aria-label="Dismiss"><X className="h-4 w-4" /></button>}
    </div>
  )
}

const slide = {
  enter: (dir) => ({ opacity: 0, x: dir * 40 }),
  center: { opacity: 1, x: 0 },
  exit: (dir) => ({ opacity: 0, x: dir * -40 }),
}

function WizardForm({ user, editable, onSubmit }) {
  const db = useDb()
  const toast = useToast()
  const [initial] = useState(() => loadInitial(user, editable))
  const [form, setForm] = useState(initial.form)
  const [step, setStep] = useState(initial.step)
  const [maxReached, setMaxReached] = useState(initial.maxReached ?? initial.step)
  const [direction, setDirection] = useState(1)
  const [touched, setTouched] = useState(() => new Set())
  const [attempted, setAttempted] = useState(() => new Set())
  const [saved, setSaved] = useState({ form: initial.form, step: initial.step, at: initial.savedAt })
  const [showRestored, setShowRestored] = useState(initial.restored)
  const [confirmSubmit, setConfirmSubmit] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const topRef = useRef(null)

  const errorsByStep = useMemo(() => validateAll(form, db), [form, db])
  const stepId = STEPS[step].id
  const stepErrors = errorsByStep[stepId]
  const pending = saved.form !== form || saved.step !== step

  useEffect(() => {
    if (!pending) return
    const t = setTimeout(() => {
      saveDraft(user.id, form, step)
      setSaved({ form, step, at: new Date().toISOString() })
    }, AUTOSAVE_MS)
    return () => clearTimeout(t)
  }, [pending, form, step, user.id])

  const set = useCallback((path, value) => setForm((f) => setIn(f, path, value)), [])
  const setDoc = useCallback((key, doc) => setForm((f) => {
    const documents = { ...f.documents }
    if (doc) documents[key] = doc
    else delete documents[key]
    return { ...f, documents }
  }), [])
  const touch = useCallback((path) => setTouched((t) => (t.has(path) ? t : new Set(t).add(path))), [])

  const error = (path) => {
    const owner = Object.values(errorsByStep).find((errs) => errs[path])
    if (!owner) return undefined
    return touched.has(path) || attempted.has(step) ? owner[path] : undefined
  }

  const bind = (path, format, live = false) => ({
    'data-path': path,
    value: getIn(form, path) ?? '',
    onChange: (e) => {
      set(path, format ? format(e.target.value) : e.target.value)
      if (live) touch(path)
    },
    onBlur: () => touch(path),
    error: error(path),
  })

  const go = (target) => {
    setDirection(target > step ? 1 : -1)
    setStep(target)
    setMaxReached((m) => Math.max(m, target))
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const next = () => {
    const paths = Object.keys(stepErrors)
    if (paths.length) {
      setAttempted((a) => new Set(a).add(step))
      focusPath(paths[0])
      return
    }
    go(step + 1)
  }

  const saveNow = () => {
    saveDraft(user.id, form, step)
    setSaved({ form, step, at: new Date().toISOString() })
    toast.success('Draft saved', 'You can close this page and continue later.')
  }

  const discard = () => {
    discardDraft(user.id)
    const fresh = loadInitial(user, editable)
    setForm(fresh.form)
    setSaved({ form: fresh.form, step: 0, at: null })
    setStep(0)
    setMaxReached(fresh.maxReached ?? 0)
    setTouched(new Set())
    setAttempted(new Set())
    setConfirmDiscard(false)
    setShowRestored(false)
    toast.info('Draft discarded', editable ? 'The form was reset to your submitted application.' : 'The form was cleared.')
  }

  const submit = async () => {
    setSubmitting(true)
    try {
      await onSubmit(form)
    } catch (err) {
      toast.error('Submission failed', err.message)
      setSubmitting(false)
      setConfirmSubmit(false)
    }
  }

  const StepComponent = STEP_COMPONENTS[step]
  const ctx = { form, db, bind, set, setDoc, error, errorsByStep, onEdit: go, onSubmit: () => setConfirmSubmit(true) }
  const isComplete = (i) => Object.keys(errorsByStep[STEPS[i].id]).length === 0

  return (
    <div ref={topRef} className="scroll-mt-24 space-y-5">
      <PageHeader eyebrow={`Admissions ${db.university.session}`} title={editable ? 'Update your application' : 'Admission application'}
        subtitle={`${db.university.name} — complete all ${STEPS.length} steps. Your progress is saved automatically.`}
        actions={<>
          <SaveIndicator pending={pending} savedAt={saved.at} />
          {saved.at && <Button variant="ghost" size="sm" onClick={() => setConfirmDiscard(true)}>Discard draft</Button>}
          <Button variant="outline" size="sm" icon={Save} onClick={saveNow}>Save as Draft</Button>
        </>} />

      {editable && (
        <Banner tone="orange" icon={FileClock}>
          <p className="font-semibold">You are updating application {editable.id} ({STATUS[editable.status].label}).</p>
          <p className="mt-0.5">Make the requested changes and submit again; your reference number stays the same.
            {editable.remarks?.length > 0 && <> Committee remark: “{editable.remarks[editable.remarks.length - 1].text}”</>}</p>
        </Banner>
      )}
      {showRestored && (
        <Banner tone="emerald" icon={CheckCircle2} onClose={() => setShowRestored(false)}>
          Your saved draft from {timeAgo(initial.savedAt)} was restored. Continue where you left off.
        </Banner>
      )}

      <StepProgress steps={STEPS} current={step} maxReached={maxReached} isComplete={isComplete} onJump={go} />

      <div>
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-ink-900">Step {step + 1}: {STEPS[step].title}</h2>
          <p className="text-xs text-ink-400"><span className="text-red-500">*</span> Required field</p>
        </div>
        {attempted.has(step) && Object.keys(stepErrors).length > 0 && (
          <div className="mb-4"><ErrorSummary errors={stepErrors} onFocus={focusPath} /></div>
        )}
        <AnimatePresence mode="wait" custom={direction} initial={false}>
          <motion.div key={stepId} custom={direction} variants={slide} initial="enter" animate="center" exit="exit" transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}>
            <StepComponent {...ctx} />
          </motion.div>
        </AnimatePresence>
      </div>

      {step < STEPS.length - 1 && (
        <div className="sticky bottom-0 z-20 -mx-4 flex items-center justify-between gap-3 border-t border-ink-100 bg-ivory/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:bg-white/95 sm:shadow-card">
          <Button variant="outline" icon={ArrowLeft} onClick={() => go(step - 1)} disabled={step === 0}>Previous</Button>
          <span className="hidden text-xs text-ink-400 sm:block">Step {step + 1} of {STEPS.length}</span>
          <Button iconRight={ArrowRight} onClick={next}>Next: {STEPS[step + 1].short}</Button>
        </div>
      )}
      {step === STEPS.length - 1 && (
        <Button variant="outline" icon={ArrowLeft} onClick={() => go(step - 1)}>Previous</Button>
      )}

      <Modal open={confirmSubmit} onClose={() => !submitting && setConfirmSubmit(false)} title="Submit your application?" icon={Send} size="sm"
        footer={<>
          <Button variant="outline" onClick={() => setConfirmSubmit(false)} disabled={submitting}>Review again</Button>
          <Button loading={submitting} icon={Send} onClick={submit}>{submitting ? 'Submitting…' : 'Confirm & submit'}</Button>
        </>}>
        <p className="text-sm text-ink-600">Your application and {Object.keys(form.documents).length} documents will be sent to the admissions office and queued for verification by the AI agents (simulated) and the Admissions Committee.</p>
        <p className="mt-3 text-sm text-ink-600">You will not be able to edit it afterwards unless corrections are requested.</p>
      </Modal>
      <ConfirmDialog open={confirmDiscard} onClose={() => setConfirmDiscard(false)} onConfirm={discard} title="Discard saved draft?" confirmLabel="Discard draft"
        message="All unsaved answers and attached documents in this draft will be cleared. This cannot be undone." />
    </div>
  )
}

function LockedState({ app, db }) {
  const [viewing, setViewing] = useState(false)
  const programName = db.programs.find((p) => p.id === app.form.program.programId)?.name
  return (
    <div className="space-y-5">
      <PageHeader eyebrow={`Admissions ${db.university.session}`} title="Admission application" />
      <div className="card">
        <EmptyState icon={FileClock} title="Your application has already been submitted"
          description={`Application ${app.id} for ${programName || 'your selected programme'} is being processed. Only one application is allowed per session.`}
          action={
            <div className="flex flex-col items-center gap-4">
              <StatusBadge status={app.status} />
              <div className="flex flex-wrap justify-center gap-2">
                <Button variant="outline" icon={Eye} onClick={() => setViewing((v) => !v)} aria-expanded={viewing}>{viewing ? 'Hide submitted form' : 'View submitted form'}</Button>
                <Button iconRight={ArrowRight} to={`/student/applications/${app.id}`}>View application status</Button>
              </div>
            </div>
          } />
      </div>
      <AnimatePresence>
        {viewing && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}>
            <p className="mb-3 text-sm text-ink-500">Read-only copy of the form you submitted.</p>
            <ReviewSummary form={hydrateForm(app.form)} db={db} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function ApplyWizard() {
  const { user } = useSession()
  const db = useDb()
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)

  const mine = db.applications.filter((a) => a.studentId === user.id)
  const editable = mine.find((a) => EDITABLE_STATUSES.includes(a.status))
  const locked = mine.find((a) => a.status !== 'draft' && !EDITABLE_STATUSES.includes(a.status))

  const handleSubmit = async (form) => {
    setBusy(true)
    try {
      const app = await submitApplication(user.id, form)
      if (getDb().settings?.autoRunPipeline) runPipeline(app.id).catch(() => {})
      setResult({ id: app.id, resubmitted: Boolean(editable) })
    } finally {
      setBusy(false)
    }
  }

  if (result) {
    const app = db.applications.find((a) => a.id === result.id)
    if (app) {
      const programName = db.programs.find((p) => p.id === app.form.program.programId)?.name
      return <SubmitSuccess app={app} programName={programName} resubmitted={result.resubmitted} />
    }
  }
  if (locked && !editable && !busy) return <LockedState app={locked} db={db} />
  return <WizardForm user={user} editable={editable} onSubmit={handleSubmit} />
}
