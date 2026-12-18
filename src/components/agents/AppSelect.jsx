import { STATUS } from '../../config/constants'
import { useDb } from '../../store/db'
import { Select } from '../ui/Field'

/** Application picker used to start agent runs. */
export function AppSelect({ value, onChange, label = 'Application', className, filter = () => true }) {
  const apps = useDb((db) => db.applications)
  const options = apps.filter(filter).map((a) => ({ value: a.id, label: `${a.id} — ${a.form?.personal?.fullName || 'Applicant'} (${STATUS[a.status]?.label || a.status})` }))
  return <Select label={label} value={value} onChange={(e) => onChange(e.target.value)} options={options} placeholder="Select an application…" className={className} />
}
