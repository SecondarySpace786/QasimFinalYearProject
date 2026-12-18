import { AlertTriangle, Send } from 'lucide-react'
import { Button } from '../ui/Button'
import { STEPS } from './applyModel'
import { ReviewSummary } from './ReviewSummary'

function Declaration({ form, set, error, universityName }) {
  const err = error('declaration')
  return (
    <div className="card card-pad">
      <h3 className="font-display text-lg font-semibold text-ink-900">Declaration</h3>
      <label className="mt-3 flex cursor-pointer items-start gap-3 text-sm text-ink-600">
        <input type="checkbox" data-path="declaration" checked={form.declaration} onChange={(e) => set('declaration', e.target.checked)}
          aria-invalid={Boolean(err) || undefined} className="mt-0.5 h-[18px] w-[18px] shrink-0 rounded-md border-ink-300 text-brand-2 focus:ring-brand-2/30" />
        <span>
          I declare that the information provided is true and complete, and that the documents uploaded are genuine. I understand that
          {' '}{universityName} may verify my documents with the issuing boards, that altered documents lead to rejection, and that the final
          decision is made by the Admissions Committee. I accept the{' '}
          <a href="/terms" target="_blank" rel="noreferrer" className="font-semibold text-brand-2 underline-offset-2 hover:underline">terms &amp; admission policy</a>.
        </span>
      </label>
      {err && <p className="error-text" role="alert">{err}</p>}
    </div>
  )
}

export function StepReview({ form, db, set, error, errorsByStep, onEdit, onSubmit }) {
  const incomplete = STEPS.slice(0, -1).map((s, i) => ({ ...s, index: i })).filter((s) => Object.keys(errorsByStep[s.id]).length)
  const ready = incomplete.length === 0 && form.declaration
  return (
    <div className="space-y-5">
      <ReviewSummary form={form} db={db} onEdit={onEdit} errorsByStep={errorsByStep} />
      <Declaration form={form} set={set} error={error} universityName={db.university.name} />
      {incomplete.length > 0 && (
        <div className="rounded-2xl border border-orange-100 bg-orange-50 p-4 text-sm text-orange-800" role="status">
          <p className="flex items-center gap-2 font-semibold"><AlertTriangle className="h-4 w-4" />Complete these steps before submitting</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {incomplete.map((s) => (
              <li key={s.id}><Button size="xs" variant="outline" onClick={() => onEdit(s.index)}>Step {s.index + 1}: {s.short} ({Object.keys(errorsByStep[s.id]).length})</Button></li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex flex-col items-stretch gap-3 rounded-2xl bg-ink-900 p-5 text-white sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold">Ready to submit?</p>
          <p className="text-sm text-ink-200">You cannot edit the application after submission unless the committee requests corrections.</p>
        </div>
        <Button variant="gold" size="lg" icon={Send} disabled={!ready} onClick={onSubmit}>Final Submit</Button>
      </div>
    </div>
  )
}
