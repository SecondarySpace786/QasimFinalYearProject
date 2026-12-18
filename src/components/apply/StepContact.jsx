import { COUNTRY_CODES, PROVINCES } from '../../config/constants'
import { formatPhone } from '../../lib/validators'
import { Checkbox, Input, Select, Textarea } from '../ui/Field'
import { FormSection, Grid } from './FormSection'

function PhoneInput({ label, required, optional, path, bind, form, set }) {
  const code = form.contact.countryCode
  return (
    <div className="flex gap-2">
      <Select label="Code" className="w-28 shrink-0" placeholder={null} options={COUNTRY_CODES.map((c) => ({ value: c.code, label: c.code }))}
        value={code} onChange={(e) => set('contact', { ...form.contact, countryCode: e.target.value, mobile: formatPhone(form.contact.mobile, e.target.value), altMobile: formatPhone(form.contact.altMobile, e.target.value) })}
        aria-label={`${label} country code`} />
      <Input className="min-w-0 flex-1" label={label} required={required} optional={optional} type="tel" inputMode="tel" autoComplete="tel-national"
        placeholder={code === '+92' ? '300-1234567' : 'Digits only'} {...bind(path, (v) => formatPhone(v, code))} />
    </div>
  )
}

export function StepContact({ form, bind, set }) {
  const c = form.contact
  const pakistan = c.country.trim().toLowerCase() === 'pakistan'
  const setPermanent = (e) => set('contact', { ...c, permanentAddress: e.target.value, currentAddress: c.sameAsPermanent ? e.target.value : c.currentAddress })
  const toggleSame = (e) => set('contact', { ...c, sameAsPermanent: e.target.checked, currentAddress: e.target.checked ? c.permanentAddress : c.currentAddress })

  return (
    <div className="space-y-5">
      <FormSection title="Contact details" description="Admission updates are sent to this email and mobile number.">
        <Grid cols="sm:grid-cols-2">
          <Input label="Email address" type="email" required autoComplete="email" className="sm:col-span-2" {...bind('contact.email')} hint="Use an inbox you check regularly; decisions are emailed here." />
          <PhoneInput label="Mobile number" required path="contact.mobile" bind={bind} form={form} set={set} />
          <PhoneInput label="Alternative number" optional path="contact.altMobile" bind={bind} form={form} set={set} />
        </Grid>
      </FormSection>
      <FormSection title="Address">
        <div className="space-y-4">
          <Textarea label="Permanent address" required rows={2} autoComplete="street-address" placeholder="House, street, area" {...bind('contact.permanentAddress')} onChange={setPermanent} />
          <Checkbox label="Current address is the same as permanent address" checked={c.sameAsPermanent} onChange={toggleSame} />
          <Textarea label="Current / mailing address" required={!c.sameAsPermanent} rows={2} disabled={c.sameAsPermanent} placeholder="House, street, area" {...bind('contact.currentAddress')} />
          <Grid>
            <Input label="Country" required autoComplete="country-name" {...bind('contact.country')} />
            {pakistan
              ? <Select label="Province / territory" required options={PROVINCES} {...bind('contact.province')} />
              : <Input label="State / province" required {...bind('contact.province')} />}
            <Input label="District" required placeholder="e.g. Gujrat" {...bind('contact.district')} />
            <Input label="City" required autoComplete="address-level2" placeholder="e.g. Kharian" {...bind('contact.city')} />
            <Input label="Postal code" optional inputMode="numeric" autoComplete="postal-code" placeholder="50700" {...bind('contact.postalCode', (v) => v.replace(/[^\dA-Za-z -]/g, '').slice(0, 10))} />
          </Grid>
        </div>
      </FormSection>
    </div>
  )
}
