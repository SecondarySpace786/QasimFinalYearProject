# AgentAdmit — Frontend

**AgentAdmit: A Privacy-Preserving AI Based Multi-Agent Framework for Educational Document Verification, Tamper Detection, and Assessment**

Final Year Project, BS Computer Science, Department of Computer Science, University of Gujrat.
Supervisor: Prof. Dr. Naveed Anwar Butt · Team: Qasim Hussain, Noor Shahzadi, Muhammad Haseeb.

This folder holds the **complete frontend** of AgentAdmit: a reusable, white-label university admissions portal with a **simulated** multi-agent verification pipeline and a Human-in-the-Loop (HITL) review dashboard.

> **Important — frontend-only prototype**
>
> 1. There is **no backend, database, AI model or email server** in this stage.
> 2. Agents, RAG retrieval, authentication and email delivery are **simulated** in the browser and are labelled "Simulated" in the UI.
> 3. Data is stored in the browser (`localStorage` + `IndexedDB`). All people and records are **fictional**.
> 4. Frontend authentication is **not a security boundary**. Passwords are salted and hashed only so they never sit in storage as plain text.
> 5. This is an academic prototype, **not an official university system**.

---

## 1. Technology stack (as approved in the proposal)

| Layer | Technology |
|-------|-----------|
| UI framework | **React.js 19** (JavaScript) with **Vite** |
| Styling | **Tailwind CSS 3** + `@tailwindcss/forms` |
| Routing | React Router 7 |
| Animation | Framer Motion (respects `prefers-reduced-motion`) |
| Charts | Recharts |
| Icons | Lucide |
| PDF export | jsPDF |
| Fonts | Playfair Display + Inter (self-hosted via Fontsource, OFL licence) |

Proposed backend (not built yet): FastAPI, SQLite, Ollama (Llama), EasyOCR, OpenCV, PyMuPDF, Pillow, all-MiniLM-L6-v2, NumPy, smtplib.

## 2. Installation and running

Requirements: **Node.js 20+** and npm.

```powershell
npm install
npm run dev
```

Open the printed URL (default http://localhost:5173).

Other scripts:

```powershell
npm run build      # production build into dist/
npm run preview    # serve the production build
npm run lint       # oxlint static checks
```

## 3. Demo accounts

| Role | Email | Password |
|------|-------|----------|
| Administrator (Super Admin) | `admin@agentadmit.demo` | `Admin@2027!` |
| Student (applicant) | `student@agentadmit.demo` | `Student@2027!` |

1. Both login pages have a **"Demo accounts"** box that fills these in.
2. New accounts receive a **simulated verification code**, shown on the verification page.
3. Password reset links are shown in a **simulated email** card.
4. A second admin (`k.nawaz@agentadmit.demo`) is seeded as **pending approval** to demonstrate the approval workflow.
5. To start again from the original data: **Admin → Settings → Reset demonstration data**.

## 4. End-to-end demonstration (18 steps)

1. Admin registers (`/admin/register`) and verifies the code; a Super Admin approves them in **Roles & Access** (or sign in with the demo admin).
2. **University Branding**: change name, logo, colours, dates — the public site updates instantly.
3. **Departments / Programmes**: create or edit; the form and landing page follow.
4. **RAG Knowledge Base**: add or edit rules, upload policy files, test a policy query.
5. Visit `/` as a student.
6. Register and log in.
7. Complete the 7-step admission form (drafts auto-save).
8. Upload files or use **sample documents** (variants: clean, tampered, mismatch).
9. Review and submit; download the PDF.
10. The application appears in **Admin → Applications**.
11. Open it to see the full profile and documents.
12. Run the **simulated agents** (live pipeline view).
13. Inspect the **Verification Scorecard** and each agent's output.
14. Review and, if needed, override the recommendation.
15. Approve, reject, request documents or request corrections.
16. A templated email is sent through the **simulated email module**.
17. The student sees the notification and email in **Messages**.
18. The student's status timeline updates automatically.

Tip: open the student and admin portals in two tabs; storage changes sync across tabs.

## 5. Proposal agents (names and order unchanged)

```
Admission Form Intake
        │
Agent 1: Integrity & Tampering Detection ──high risk──► Flagged for Manual Review
        │ low risk                                              │
Agent 2: Triage & Extraction (OCR)                              │
        │                                                       │
Agent 3: Cross-Verification                                     │
        │                                                       │
Agent 4: Policy & Eligibility (RAG)                             │
        │                                                       │
Verification Scorecard ◄────────────────────────────────────────┘
        │
HITL Review → Email Notification
```

## 6. Project structure

```
src/
  config/        university defaults, constants, agent definitions
  data/          seed data, catalogue, email templates
  store/         db store (localStorage) and session store
  services/      mock API: auth, applications, pipeline, agents, RAG, email, files
  lib/           utilities, validators, SHA-256, PDF export
  components/    ui kit, layouts, brand, documents, apply, admin, agents, modules
  pages/         public, auth, student, admin
```

1. **UI** components never write storage directly; they call **services**.
2. **Services** are the only layer to replace when the FastAPI backend exists.
3. **Agent logic** is pure functions in `services/agentEngine.js`, so it is unit-testable.

## 7. White-label configuration

1. No university data is hard-coded in pages; everything reads `db.university`.
2. Defaults live in `src/config/university.default.js`.
3. Admins edit all fields in **Admin → University Branding**, with a live preview.
4. Colours are applied through CSS variables (`--brand`, `--brand-2`).
5. The default logo is the **University of Gujrat** logo at `public/branding/uog-logo.png`. Remove it in Branding and a crest is generated from the short name; upload another logo for a different university.

## 8. Future backend integration

| Frontend service function | Proposed REST endpoint |
|---------------------------|------------------------|
| `authService.login` | `POST /api/auth/login` |
| `authService.registerStudent` / `registerAdmin` | `POST /api/auth/register` |
| `applicationService.saveDraft` | `PUT /api/applications/draft` |
| `applicationService.submitApplication` | `POST /api/applications` (multipart) |
| `pipelineService.runPipeline` | `POST /api/applications/{id}/pipeline` + SSE progress |
| `pipelineService.runSingleAgent` | `POST /api/applications/{id}/agents/{agent}` |
| `applicationService.setApplicationStatus` | `PATCH /api/applications/{id}/decision` |
| `adminService.saveRule` / `restoreRuleVersion` | `PUT /api/rules/{id}`, `POST /api/rules/{id}/restore` |
| `adminService.uploadPolicyDocument` | `POST /api/policies` (ingest + embed) |
| `adminService.queryPolicies` | `POST /api/policies/query` |
| `emailService.sendEmail` / `retryEmail` | `POST /api/emails`, `POST /api/emails/{id}/retry` |
| `adminService.saveUniversity` | `PUT /api/university` |

Steps to integrate:

1. Keep each function's signature and result shape.
2. Replace the body with a `fetch` call to FastAPI.
3. Move hashing, sessions and authorisation to the server (HTTP-only cookies).
4. Replace `simulateNetwork` delays with real requests.

## 9. Quality and security checks

1. `npm run lint` runs **oxlint** (React, hooks and accessibility rules).
2. `.github/workflows/ci.yml` runs lint, `npm audit` and a build on every push and pull request.
3. **Recommended**: add a pre-commit hook (for example `husky` + `lint-staged` running `oxlint`) and a secret scanner such as `gitleaks` before the backend is added.
4. No API keys or secrets are used or stored.
5. Test evidence: `../02_Documentation/Testing/Test_Report.md` (automated Playwright run in Microsoft Edge, with results and the requirement traceability checklist).

## 10. Licence

Released under the **MIT License** — see `LICENSE`.
