import { formatCnic, formatPhone } from '../../lib/validators'
import { Input, Select } from '../ui/Field'
import { FormSection, Grid } from './FormSection'
import { RELATIONSHIPS } from './applyModel'

const digits = (v) => v.replace(/\D/g, '').slice(0, 9)

export function StepGuardian({ bind }) {
  return (
    <FormSection title="Guardian information" description="The guardian’s CNIC is cross-checked against the guardian CNIC document you upload in Step 6.">
      <Grid>
        <Input label="Guardian’s name" required {...bind('guardian.name')} />
        <Select label="Relationship" required options={RELATIONSHIPS} {...bind('guardian.relationship')} />
        <Input label="Guardian CNIC" required inputMode="numeric" placeholder="12345-1234567-1" {...bind('guardian.cnic', formatCnic)} />
        <Input label="Occupation" required placeholder="e.g. Teacher" {...bind('guardian.occupation')} />
        <Input label="Contact number (+92)" required type="tel" inputMode="tel" placeholder="300-1234567" {...bind('guardian.phone', (v) => formatPhone(v, '+92'))} />
        <Input label="Email" type="email" optional {...bind('guardian.email')} />
        <Input label="Monthly income (PKR)" optional inputMode="numeric" placeholder="e.g. 85000" hint="Used only for need-based scholarship screening." {...bind('guardian.monthlyIncome', digits)} />
      </Grid>
    </FormSection>
  )
}
