# AgentAdmit — Backend Integration Notes

> The backend (**FastAPI + SQLite + Ollama/Llama**, EasyOCR, OpenCV, PyMuPDF, all-MiniLM-L6-v2, NumPy) is **proposed, not built**. Every backend call is simulated in `src/services/*`. The table maps each frontend service function to the REST endpoint that will replace it.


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

## Agent order (must not change)

1. Admission Form Intake
2. Agent 1 — Integrity & Tampering Detection (high risk → Flagged for Manual Review, Agents 2–4 skipped)
3. Agent 2 — Triage & Extraction (OCR)
4. Agent 3 — Cross-Verification
5. Agent 4 — Policy & Eligibility (RAG)
6. Verification Scorecard → Human-in-the-Loop review → Email notification

## Data to migrate

1. `localStorage` key `agentadmit:db:v1` holds every collection (users, applications, rules, emails, logs); each becomes an SQLite table.
2. IndexedDB `agentadmit-files` holds uploaded files; these move to server storage.
