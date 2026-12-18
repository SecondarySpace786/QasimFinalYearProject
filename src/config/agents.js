/**
 * The four agents and two pipeline stages defined in the proposal (§6, §7.1).
 * Names, responsibilities and order follow the proposal exactly.
 * `futureStack` documents the real implementation that replaces the simulation.
 */
export const AGENTS = [
  {
    id: 'integrity',
    order: 1,
    code: 'Agent 1',
    name: 'Integrity & Tampering Detection',
    module: 'Integrity & Tampering Detection Module',
    icon: 'ShieldCheck',
    color: '#B4532A',
    description:
      'Gatekeeper agent. Confirms each uploaded file opens correctly and is not corrupt or password-protected, then applies image-forensics checks to compute a tamper-risk score.',
    responsibilities: [
      'Detect corrupt or unreadable files',
      'Detect password-protected PDFs',
      'Inspect document metadata (producer, editing software, timestamps)',
      'Error Level Analysis (ELA) on re-compressed images',
      'Layout consistency checks against known board templates',
      'Compute a tamper-risk score; high risk routes the application to Flagged for Manual Review',
    ],
    steps: ['Open file & integrity check', 'Password-protection check', 'Metadata inspection', 'Error Level Analysis', 'Layout consistency check', 'Compute tamper-risk score'],
    futureStack: 'PyMuPDF, Pillow (ELA), OpenCV',
    defaults: { enabled: true, riskThreshold: 60, elaQuality: 90, checkMetadata: true, checkLayout: true },
    dependsOn: [],
  },
  {
    id: 'extraction',
    order: 2,
    code: 'Agent 2',
    name: 'Triage & Extraction (OCR)',
    module: 'Triage & Extraction Module',
    icon: 'ScanText',
    color: '#2A4FC2',
    description:
      'Converts documents to images, cleans scan noise with preprocessing, and extracts key fields (name, roll number, subject marks, total marks) into structured JSON with per-field confidence scores.',
    responsibilities: [
      'Render PDF pages to images',
      'Pre-process scans (deskew, denoise, binarise)',
      'Classify the document type (triage)',
      'Extract name, roll number, subject marks and total marks',
      'Produce structured JSON with per-field confidence scores',
    ],
    steps: ['Render pages to images', 'Deskew & denoise', 'Document triage', 'Text recognition', 'Field mapping to JSON', 'Confidence scoring'],
    futureStack: 'PyMuPDF, OpenCV, EasyOCR (CPU)',
    defaults: { enabled: true, minFieldConfidence: 0.75, language: 'en', preprocess: true },
    dependsOn: ['integrity'],
  },
  {
    id: 'crossverify',
    order: 3,
    code: 'Agent 3',
    name: 'Cross-Verification',
    module: 'Cross-Verification Module',
    icon: 'GitCompareArrows',
    color: '#6D3FC0',
    description:
      'Compares the applicant’s submitted form data against the extracted data using fuzzy string matching and exact numeric comparison, consulting the local LLM only for ambiguous cases.',
    responsibilities: [
      'Fuzzy match names (applicant, father)',
      'Exact match roll numbers and passing years',
      'Exact numeric comparison of obtained / total marks',
      'Escalate ambiguous matches to the local LLM (Llama via Ollama)',
      'Report every mismatch with evidence',
    ],
    steps: ['Load form & extracted JSON', 'Fuzzy name matching', 'Exact identifier matching', 'Numeric marks comparison', 'LLM check for ambiguous fields', 'Compile mismatch report'],
    futureStack: 'Python (rapidfuzz), Llama via Ollama',
    defaults: { enabled: true, fuzzyThreshold: 0.9, ambiguousLow: 0.75, useLlmForAmbiguous: true },
    dependsOn: ['extraction'],
  },
  {
    id: 'eligibility',
    order: 4,
    code: 'Agent 4',
    name: 'Policy & Eligibility (RAG)',
    module: 'Policy & Eligibility Module',
    icon: 'Scale',
    color: '#0E7C66',
    description:
      'Retrieves the admission rules relevant to the applicant’s department from a lightweight vector store and checks eligibility and the aggregate score using deterministic calculations.',
    responsibilities: [
      'Filter policy chunks by department',
      'Rank chunks by cosine similarity (all-MiniLM-L6-v2 + NumPy)',
      'Interpret retrieved policy text with the local LLM',
      'Deterministically compute percentages and the merit aggregate',
      'Return eligibility with cited policy references',
    ],
    steps: ['Build retrieval query', 'Department filter', 'Cosine-similarity ranking', 'Policy interpretation', 'Deterministic aggregate calculation', 'Eligibility decision'],
    futureStack: 'sentence-transformers (all-MiniLM-L6-v2), NumPy, SQLite, Llama via Ollama',
    defaults: { enabled: true, topK: 4, temperature: 0.1 },
    dependsOn: ['crossverify'],
  },
]

export const PIPELINE_STAGES = [
  { id: 'intake', name: 'Admission Form Intake', detail: 'Form data saved, documents stored, application queued' },
  ...AGENTS.map((a) => ({ id: a.id, name: `${a.code}: ${a.name}`, detail: a.module })),
  { id: 'scorecard', name: 'Verification Scorecard', detail: 'Compiled result with recommended status' },
  { id: 'hitl', name: 'HITL Review', detail: 'Admission staff approve or override' },
  { id: 'email', name: 'Email Notification', detail: 'Templated status email, logged in outbox' },
]

export const agentById = (id) => AGENTS.find((a) => a.id === id)
