# AgentAdmit — Feature Checklist

Extracted from the approved proposal (**P**) and the frontend brief (**B**). The checklist drives development and the final traceability matrix (`02_Documentation/Testing`).

## 1. Technology stack (from proposal §8, §10)

| # | Item | Source | Frontend decision |
|---|------|--------|-------------------|
| 1 | **React.js** (JavaScript) | P §8, §10 | React 19 + Vite |
| 2 | **Tailwind CSS** | P §7, §10 | Tailwind CSS 3 |
| 3 | FastAPI, SQLite, Ollama/Llama, EasyOCR, OpenCV, PyMuPDF, MiniLM, NumPy | P §8, §10 | **Not built** — simulated in `src/services/*` behind a mock API |
| 4 | Three-tier REST architecture | P §7 | `src/services/*Service.js` functions mirror the future REST endpoints (see README) |

## 2. Proposal modules (P §6, §7.1) — must keep names and order

1. **Admission Form Intake Module** — online form, documents, auto-queue for pipeline
2. **Agent 1 — Integrity & Tampering Detection** — corrupt / password-protected check, metadata, Error Level Analysis, layout consistency, tamper-risk score; **high risk → Flagged for Manual Review (skips 2–4)**
3. **Agent 2 — Triage & Extraction (OCR)** — page render, OpenCV clean-up, EasyOCR fields (name, roll no., subject marks, total marks) as JSON with per-field confidence
4. **Agent 3 — Cross-Verification** — fuzzy string + exact numeric match of form vs extracted data; LLM only for ambiguous cases
5. **Agent 4 — Policy & Eligibility (RAG)** — department-filtered retrieval (MiniLM + NumPy cosine), deterministic eligibility / aggregate
6. **Verification Scorecard & HITL Dashboard** — recommended status Approved / Rejected / Flagged for Manual Review; staff review, approve, override
7. **Email Notification Module** — templated Approved / Rejected / Documents Required, outbox log, retry failed sends

## 3. Frontend features (brief §4–§17)

- [x] White-label university configuration + live branding preview (no hard-coded university data) — *tested: TC-24*
- [x] Public landing page (hero, countdown, programs, departments, eligibility, documents, steps, announcements, FAQ, contact, footer) — *tested: TC-00, TC-00b*
- [x] Student auth: register, login, remember me, forgot / reset password, email verification simulation, terms, logout — *tested: TC-01 – TC-05*
- [x] Admin auth: register (university selection, designation), approval/invitation workflow, login, forgot / reset, verification, logout — *tested: TC-06, TC-07*
- [x] Password policy with live checklist and strength meter — *tested: TC-01*
- [x] Student portal: dashboard, progress timeline, applications, status, documents, inbox, deadlines, download form, history, profile, change password — *tested: TC-05, TC-11, TC-20*
- [x] Multi-step admission form (7 steps), drafts, auto-save, validation, CNIC / phone formatting, marks checks, auto percentage — *tested: TC-08 – TC-10*
- [x] Per-document upload cards with drag-and-drop, progress, preview, replace, remove, validation, verification status, sample documents — *tested: TC-12*
- [x] Review step, declaration, confirmation modal, success screen, reference number, print, PDF download — *tested: TC-13*
- [x] Admin dashboard KPIs, charts, recent items, activity, deadlines, quick actions — *tested: TC-14*
- [x] Application management: search, filters, sort, pagination, bulk actions, CSV export, print, history, remarks, status actions — *tested: TC-14, TC-17, TC-18*
- [x] AI Agent Control Center: per-agent pages, run / run again / run all, enable/disable, logs, history, config, confidence, dependency graph, override — *tested: TC-15, TC-16, TC-27*
- [x] RAG knowledge base: policy upload, simulated indexing, rules CRUD, versions + restore, query tester with retrieved chunks — *tested: TC-23*
- [x] Department and Program CRUD feeding the form and public pages — *tested: TC-21, TC-22*
- [x] Email module: compose, recipients, bulk, templates with variables, preview, attachments, drafts, scheduled, failed + retry, history — *tested: TC-19, TC-20*
- [x] Merit lists, seat allocation, sessions, document verification centre, students, announcements, reports, notifications, roles, activity logs, settings, data export, help, admin profile — *tested: TC-25, TC-28*
- [x] Toasts, skeletons, empty / error states, confirm dialogs, reduced-motion support, keyboard access, responsive layouts — *tested: TC-26 (responsive); others by review*
- [x] End-to-end demo flow (brief §17, 18 steps) — *tested: TC-01 – TC-25 together*

## 4. Status notes

1. **[x]** means implemented in the frontend **and** exercised by the automated end-to-end suite (`02_Documentation/Testing/Test_Report.md`), unless the note says otherwise.
2. AI agents, RAG retrieval and email delivery are **simulated** in the browser and labelled as such in the UI.
3. Keyboard access and reduced-motion support were reviewed in code and with oxlint `jsx-a11y` rules; they were **not** tested with assistive technology.
