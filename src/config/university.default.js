/**
 * Demonstration university profile. Every university-specific value shown in the
 * UI comes from this object (persisted in the store and editable in Admin → Branding).
 * Contact details are placeholders: this is not an official university system.
 */
export const DEFAULT_UNIVERSITY = {
  id: 'uog-demo',
  name: 'University of Gujrat',
  shortName: 'UoG',
  tagline: 'A World Class University',
  description:
    'A public sector university in Punjab offering undergraduate and graduate programmes across computing, engineering, sciences, management and the humanities.',
  address: 'Hafiz Hayat Campus, Jalalpur Jattan Road, Gujrat, Punjab, Pakistan',
  website: 'https://www.example.edu.pk',
  email: 'admissions@example.edu.pk',
  phone: '+92 53 000 0000',
  logo: '/branding/uog-logo.png', // path or data URL; empty → generated crest
  banner: '', // data URL; empty → built-in academic illustration
  primaryColor: '#0B1F3A',
  secondaryColor: '#0E7C66',
  session: 'Fall 2027',
  academicYear: '2027–2028',
  admissionOpens: '2026-12-01',
  admissionCloses: '2027-02-15',
  campuses: ['Hafiz Hayat Campus', 'City Campus', 'Rawalpindi Campus'],
  policies:
    'Admissions are merit-based and follow the eligibility criteria published for each programme. Incomplete applications or applications with altered documents are not processed. Final decisions are made by the Admissions Committee.',
  social: {
    facebook: 'https://facebook.com/',
    x: 'https://x.com/',
    linkedin: 'https://linkedin.com/',
    youtube: 'https://youtube.com/',
  },
  footerText: 'Powered by AgentAdmit — an open-source admissions framework. Demonstration deployment.',
}

/** Other institutions that can be selected at admin registration (multi-university ready). */
export const SAMPLE_UNIVERSITIES = [
  { id: 'uog-demo', name: 'University of Gujrat', shortName: 'UoG' },
  { id: 'nsu-demo', name: 'Northfield State University', shortName: 'NSU' },
  { id: 'crest-demo', name: 'Crestwood Institute of Technology', shortName: 'CIT' },
]
