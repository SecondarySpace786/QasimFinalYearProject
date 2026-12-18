/** Help centre content: module guides and the end-to-end demonstration walkthrough. */
export const GUIDES = [
  { module: 'Applications', q: 'How do I review an application and make a decision?', a: 'Open Applications, select an applicant and review the Verification Scorecard, agent evidence and documents. Choose Approve, Reject or Documents Required with remarks. The decision is always yours — the AI only recommends — and a templated email is queued automatically.' },
  { module: 'Applications', q: 'What does “Flagged for Manual Review” mean?', a: 'Agent 1 found a high tamper risk, a document was missing, OCR confidence was low, or Agent 3 found mismatches. Agents 2–4 are skipped when Agent 1 flags high risk. Verify the documents yourself before deciding.' },
  { module: 'AI Agents', q: 'Can I re-run a single agent?', a: 'Yes. In the AI Agent Control Center or on an application, run any agent individually; downstream results are recalculated. Agent thresholds (risk threshold, OCR confidence, fuzzy threshold, top-K) are configurable per agent.' },
  { module: 'RAG Knowledge Base', q: 'How does Agent 4 use policy rules?', a: 'Rules are split into sentence chunks, embedded, filtered by the applicant’s department and ranked by cosine similarity. The top-K chunks are cited in the scorecard. Numbers such as percentages and aggregates are always computed deterministically, never by the language model.' },
  { module: 'RAG Knowledge Base', q: 'What happens when I edit a rule?', a: 'A new version is saved and the previous one is kept in Version history, where you can compare before/after and restore any version.' },
  { module: 'Catalogue', q: 'Why can’t I delete a department or programme?', a: 'Departments with programmes, and programmes with applications, are protected. Move or deactivate them instead — inactive items disappear from the student form but keep historical records intact.' },
  { module: 'Catalogue', q: 'How do I open a new admission cycle?', a: 'Create a session under Admission Sessions and click Activate. The portal’s session name, academic year and opening/closing dates update everywhere, including the landing-page countdown.' },
  { module: 'Email Center', q: 'Are emails really sent?', a: 'No. Delivery is simulated: emails are recorded in the outbox and copied to the student’s in-app inbox. Some deliveries fail on purpose so you can demonstrate the retry workflow from the Failed tab.' },
  { module: 'Email Center', q: 'How do template variables work?', a: 'Variables like {{student_name}} or {{application_id}} are replaced per recipient when the email is sent. Use the Insert variable menu in the editor and check the live preview for the first recipient.' },
  { module: 'Branding', q: 'Can this portal be used by another university?', a: 'Yes. Everything university-specific — name, logo, colours, contacts, dates, campuses and policies — is configured under University Branding. Nothing is hard-coded.' },
  { module: 'Roles & Access', q: 'How do new administrators get access?', a: 'Either invite them (they register with a one-time code and are activated immediately) or let them register and approve the pending request under Roles & Access.' },
  { module: 'Reports', q: 'Can I export the analytics?', a: 'Use Export CSV on Reports & Analytics for the current date range, or Print for a paper copy. Activity Logs and Settings → Data export provide further CSV/JSON downloads.' },
]

export const WALKTHROUGH = [
  ['Administrator registers', '/admin/register'],
  ['Super Administrator approves the new administrator', '/admin/roles'],
  ['Configure university branding and colours', '/admin/branding'],
  ['Set up departments and programmes', '/admin/programs'],
  ['Activate the admission session', '/admin/sessions'],
  ['Review policy rules in the RAG knowledge base', '/admin/rag'],
  ['Student creates an applicant account', '/student/register'],
  ['Student verifies their email address', '/verify-email'],
  ['Student completes the multi-step admission form', '/student/apply'],
  ['Student uploads the required documents', '/student/apply'],
  ['Student submits — confirmation email arrives in the inbox', '/student/inbox'],
  ['Agent 1: Integrity & Tampering Detection runs', '/admin/agents'],
  ['Agent 2: Triage & Extraction (OCR) runs', '/admin/agents'],
  ['Agent 3: Cross-Verification runs', '/admin/agents'],
  ['Agent 4: Policy & Eligibility (RAG) runs', '/admin/agents'],
  ['Verification Scorecard is generated', '/admin/applications'],
  ['Admin performs Human-in-the-Loop review and decides', '/admin/applications'],
  ['Email notification is sent and the student’s status updates', '/admin/email'],
]

export const SHORTCUTS = [
  ['Tab / Shift + Tab', 'Move between controls; every action is keyboard reachable'],
  ['Enter / Space', 'Activate the focused button, switch or tab'],
  ['Esc', 'Close the open dialog, drawer or menu'],
  ['Enter in a chip field', 'Add the typed value (campuses, recipients search)'],
  ['Header search + Enter', 'Jump straight to an application by its ID'],
]
