export const TEMPLATE_VARIABLES = [
  'student_name', 'application_id', 'university_name', 'program_name', 'application_status', 'deadline', 'admin_remarks',
]

const sign = '\n\nRegards,\nAdmissions Office\n{{university_name}}'

const t = (id, name, category, subject, body) => ({ id, name, category, subject, body: body + sign, updatedAt: '2026-11-20T09:00:00.000Z' })

export const SEED_TEMPLATES = [
  t('tpl_registration', 'Registration Confirmation', 'Account', 'Welcome to {{university_name}} admissions', 'Dear {{student_name}},\n\nYour applicant account has been created successfully. You can now start your application for the {{university_name}} admission session. Applications close on {{deadline}}.'),
  t('tpl_submitted', 'Application Submission Confirmation', 'Application', 'Application {{application_id}} received', 'Dear {{student_name}},\n\nWe have received your application {{application_id}} for {{program_name}}. Your documents are now queued for verification. You can track progress from your applicant dashboard.'),
  t('tpl_under_review', 'Application Under Review', 'Application', 'Your application {{application_id}} is under review', 'Dear {{student_name}},\n\nYour application for {{program_name}} has completed automated verification and is now being reviewed by the Admissions Committee.'),
  t('tpl_documents_required', 'Missing Documents (Documents Required)', 'Decision', 'Action required: documents for {{application_id}}', 'Dear {{student_name}},\n\nWe could not complete the verification of your application {{application_id}}. Please upload the following documents from your dashboard before {{deadline}}:\n\n{{admin_remarks}}'),
  t('tpl_doc_verified', 'Document Verification', 'Application', 'Documents verified for {{application_id}}', 'Dear {{student_name}},\n\nThe documents attached to application {{application_id}} have been verified successfully.'),
  t('tpl_correction', 'Application Correction Request', 'Decision', 'Correction requested for {{application_id}}', 'Dear {{student_name}},\n\nThe Admissions Committee has requested corrections to your application {{application_id}}:\n\n{{admin_remarks}}\n\nPlease update your application before {{deadline}}.'),
  t('tpl_eligible', 'Eligibility Confirmation', 'Application', 'You are eligible for {{program_name}}', 'Dear {{student_name}},\n\nBased on the published criteria you are eligible for {{program_name}}. Your name will be considered in the merit list.'),
  t('tpl_approved', 'Admission Approval', 'Decision', 'Congratulations — admission offered for {{program_name}}', 'Dear {{student_name}},\n\nWe are pleased to inform you that your application {{application_id}} for {{program_name}} has been approved. Please follow the instructions on your dashboard to pay the admission fee before {{deadline}}.\n\n{{admin_remarks}}'),
  t('tpl_rejected', 'Application Rejection', 'Decision', 'Update on your application {{application_id}}', 'Dear {{student_name}},\n\nThank you for applying to {{program_name}}. After careful review we are unable to offer you admission in this session.\n\nReason: {{admin_remarks}}'),
  t('tpl_merit', 'Merit List Notification', 'Merit', 'Merit list published for {{program_name}}', 'Dear {{student_name}},\n\nThe merit list for {{program_name}} has been published. Your current status is: {{application_status}}.'),
  t('tpl_interview', 'Interview Notification', 'Merit', 'Interview scheduled for {{program_name}}', 'Dear {{student_name}},\n\nYou have been shortlisted for an interview for {{program_name}}. Details: {{admin_remarks}}'),
  t('tpl_deadline', 'Admission Deadline Reminder', 'Reminder', 'Reminder: admissions close on {{deadline}}', 'Dear {{student_name}},\n\nThis is a reminder that admissions for {{university_name}} close on {{deadline}}. Complete and submit your application before the deadline.'),
]

/** Decision → template mapping used by the HITL dashboard (proposal §5: Approved, Rejected, Documents Required). */
export const DECISION_TEMPLATE = {
  approved: 'tpl_approved',
  rejected: 'tpl_rejected',
  documents_required: 'tpl_documents_required',
  correction_requested: 'tpl_correction',
  under_review: 'tpl_under_review',
}
