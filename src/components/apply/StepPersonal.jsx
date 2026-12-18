import { DOCUMENT_TYPES } from '../../config/constants'
import { formatCnic } from '../../lib/validators'
import { Input, Select } from '../ui/Field'
import { DocumentUploadCard } from './DocumentUploadCard'
import { FormSection, Grid } from './FormSection'
import { GENDERS, MARITAL_STATUSES, MAX_AGE, MIN_AGE, NATIONALITIES, RELIGIONS } from './applyModel'

const isoYearsAgo = (years) => {
  const d = new Date()
  d.setFullYear(d.getFullYear() - years)
  return d.toISOString().slice(0, 10)
}

const DOB_MIN = isoYearsAgo(MAX_AGE)
const DOB_MAX = isoYearsAgo(MIN_AGE)
const PHOTO = DOCUMENT_TYPES.find((t) => t.key === 'photo')

export function StepPersonal({ form, bind, setDoc, error }) {
  return (
    <div className="space-y-5">
      <FormSection title="Personal information" description="Enter details exactly as they appear on your CNIC / B-Form and academic certificates.">
        <Grid>
          <Input label="Full name" required autoComplete="name" placeholder="e.g. Ayesha Khan" {...bind('personal.fullName')} />
          <Input label="Father’s name" required placeholder="e.g. Muhammad Khan" {...bind('personal.fatherName')} />
          <Input label="Mother’s name" required placeholder="e.g. Shazia Bibi" {...bind('personal.motherName')} />
          <Input label="Date of birth" type="date" required min={DOB_MIN} max={DOB_MAX} {...bind('personal.dob')} />
          <Select label="Gender" required options={GENDERS} {...bind('personal.gender')} />
          <Input label="CNIC / B-Form number" required inputMode="numeric" placeholder="12345-1234567-1" hint="13 digits; dashes are added automatically" {...bind('personal.cnic', formatCnic)} />
          <Select label="Nationality" required options={NATIONALITIES} {...bind('personal.nationality')} />
          <Select label="Religion" required options={RELIGIONS} {...bind('personal.religion')} />
          <Input label="Domicile (district)" required placeholder="e.g. Gujrat" {...bind('personal.domicile')} />
          <Select label="Marital status" required options={MARITAL_STATUSES} {...bind('personal.maritalStatus')} />
        </Grid>
      </FormSection>
      <FormSection title="Passport-size photograph" description="Shown on your admission record and identity checks. The same photo appears in Step 6.">
        <div className="max-w-xl">
          <DocumentUploadCard type={PHOTO} doc={form.documents.photo} required form={form} photo error={error('documents.photo')}
            onChange={(doc) => setDoc('photo', doc)} />
        </div>
      </FormSection>
    </div>
  )
}
