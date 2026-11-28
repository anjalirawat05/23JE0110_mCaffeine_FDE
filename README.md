# PEP Brands Purchase Order Management

## 1. Header

- **Name:** Anjali Rawat
- **Admission No.:** 23JE0110
- **Live Public URL:** [frontend](https://pep-po-frontend.onrender.com)
- **Backend Public URL:** [the Render API URL](https://pep-po-backend.onrender.com)
- **Demo Video Link:** [the demo video URL](https://drive.google.com/file/d/1m9q_vpLtuaq-a2sYtZXFKhG2bZXHu9pM/view?usp=drivesdk)
- **AI Session Transcript:** [Read the transcript](./ai-session/transcript.md)
- **ChatGPT Share Link:** TODO — add the public ChatGPT share URL

The transcript preserves user prompts and final responses verbatim. Collapsed internal thinking traces have been stripped for readability.

## 2. Test Accounts Table

These accounts are provided for assignment review.

| Username | Password | Role | Permissions |
|---|---|---|---|
| `creator1` | `Creator1@2026` | Creator | Upload, view, edit and submit their own POs. Cannot approve or reject. |
| `creator2` | `Creator2@2026` | Creator | Same permissions; cannot access creator1's POs. |
| `approver1` | `Approver1@2026` | Approver | Review submitted POs, approve or reject with a reason, and revisit their previous decisions. Cannot edit PO contents. |
| `lead1` | `LeadUser1@2026` | Creator + Approver | Create their own POs and decide other creators' submitted POs. Cannot approve or reject their own PO. |

## 3. What Is Built

The app replaces manual PO entry and informal approvals with an upload, review and approval workflow.

- Part 1 digital PDF extraction: PO number, date, vendor, total and editable line items, including wrapped descriptions.
- Required-field, positive-number, row arithmetic, total arithmetic and duplicate checks.
- Dashboard search, status filters, approval queue and decision history.
- Original PDFs in private cloud storage, with an embedded, responsive PDF review panel.
- JWT login, server-enforced ownership and roles, rejection reasons and append-only workflow history.
- Optional challenge: Gemini Vision OCR fallback for empty or garbled text layers.

The workflow is `DRAFT → SUBMITTED → APPROVED` or `REJECTED → SUBMITTED`. Only the creator can edit a DRAFT or REJECTED PO. APPROVED is final.

## 4. Local Setup & Running Tests

Use Node.js 22.12+ and npm. Prepare a MongoDB Atlas connection and a private Supabase Storage bucket.

From the repository root, install dependencies and create missing environment files:

```powershell
npm --prefix backend ci
npm --prefix frontend ci

if (!(Test-Path backend/.env)) {
    Copy-Item backend/.env.example backend/.env
}
if (!(Test-Path frontend/.env)) {
    Copy-Item frontend/.env.example frontend/.env
}
```

Configure `backend/.env` using [backend/.env.example](./backend/.env.example):

- Set `MONGODB_URI`, including the database name.
- Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_STORAGE_BUCKET`.
- Set a randomly generated `JWT_SECRET` containing at least 32 bytes.
- Set the four `SEED_*_PASSWORD` values to the demo passwords above.
- Use `PORT=3000`, `FRONTEND_URL=http://localhost:5173`, `NODE_ENV=development` and `AUTH_COOKIE_SAME_SITE=lax`.
- Set `GEMINI_API_KEY` to enable OCR. Without it, unreadable PDFs use manual entry. Leave `TRUST_PROXY` blank locally.

In `frontend/.env`, set `VITE_API_URL=http://localhost:3000`. Never put server credentials in frontend environment variables or commit actual `.env` files.

Seed users and start the backend:

```powershell
cd backend
npm run seed
npm run dev
```

Seeding creates users only and skips existing accounts without resetting passwords. In a second terminal, start the frontend:

```powershell
cd frontend
npm run dev
```

Open `http://localhost:5173`. The backend runs at `http://localhost:3000`. Use `npm.cmd` instead of `npm` if PowerShell blocks npm scripts. Restart the backend after changing environment variables.

From the repository root:

```powershell
npm --prefix backend test
npm --prefix frontend run build
```

The 47 automated tests cover health checks, all four sample PDFs, OCR routing/retries/failures, validation, provenance and duplicate responses. External API and database operations are mocked; the suite needs no live credentials.

## 5. Architecture & Request Journey

```mermaid
flowchart LR
    UI["React + Vite"] -->|"HttpOnly JWT cookie"| API["Express API"]
    API --> DB["MongoDB Atlas"]
    API -->|"Original PDFs"| Storage["Supabase private bucket"]
    API -->|"Unreadable PDFs only"| Gemini["Gemini API"]
    API -->|"60-second signed URL"| UI
    UI -->|"Embedded original PDF"| Storage
```

1. The creator uploads one PDF, up to 5 MB. The API checks authentication, role, upload limits and the PDF signature.
2. The backend reads its text layer and uses OCR only if that layer is unusable. It checks for an existing PO number.
3. Supabase stores the original file. MongoDB records upload ownership and provenance. The API returns extracted fields and validation results.
4. The creator reviews the PDF, corrects fields and saves a DRAFT. File metadata comes from the server-owned upload record.
5. Submission reruns server validation. An eligible approver then approves or rejects; rejection requires a reason.
6. Status changes and history entries are written together using conditional updates, preventing concurrent decisions from both succeeding.

## 6. PDF Readability Detection & AI OCR Fallback

`backend/src/services/pdfParserService.js` separates text quality from field recognition. Empty text, a low readable-character ratio or excessive corrupt characters can trigger OCR. Missing fields, unfamiliar readable templates and arithmetic errors do not trigger it. Readable digital results retain `text_layer`.

`geminiOcrService.js` sends the PDF to Google using a strict nullable JSON schema and `temperature: 0`. It requests visibly printed values only, never calculated or guessed numbers. It handles boxed headers, alternate labels, the `Sr.` column, rupee formats and Grand Total.

The primary model is `gemini-3.8-flash`. A model-specific `404` retries once with `gemini-flash-latest`. A `503` or `429` waits two seconds and retries once with `gemini-3.1-flash-lite`. Both attempts share a 20-second deadline. Missing keys, failed requests, timeouts or malformed responses return an empty `manual` review form. Successful OCR saves `ocr` provenance.

AI output is untrusted. `purchaseOrderValidation.js` applies the same server checks to digital, OCR and manual data. Currency uses integer paise; decimal-quantity arithmetic uses exact ratios. Row and document differences exceeding ₹1 block submission and highlight affected fields. Missing required fields and invalid numbers also block submission.

Empty items show **“Line items not checked”** without blocking submission or claiming arithmetic passed. A database unique index rejects duplicate PO numbers across creators and statuses with `409: PO number already exists`.

Handwriting, blur and heavy skew can still defeat OCR. Even mutually consistent misread numbers can pass arithmetic, so visual review remains necessary.

## 7. Auth, Authorization & Error Semantics (`401` / `403` / `404`)

- **401:** Missing, invalid, expired or revoked JWT; invalid login credentials; or a deleted account.
- **403:** Missing role, self-approval/self-rejection, or a disallowed write-request origin.
- **404:** Missing PO/upload, or one outside the user's visibility. Using the same response for inaccessible records reduces ID enumeration.

Creators see only their own POs. Approvers see submitted POs and those they previously approved or rejected. Dual-role users receive both views.

Authentication, role and origin checks live in `backend/src/middleware/authMiddleware.js`; API-wide protection is mounted in `backend/src/app.js`. Endpoint role gates are in `backend/src/routes/purchaseOrderRoutes.js` and `backend/src/routes/pdfUploadRoutes.js`. Ownership, visibility and transition rules live in `backend/src/services/purchaseOrderService.js`.

Validation failures return `400`; duplicate numbers and conflicting transitions return `409`. Responses do not expose stack traces or another PO's owner.

## 8. Key Technical Decisions & Libraries

- **Integer paise and exact arithmetic:** avoid floating-point currency errors and keep checks independent of AI.
- **`pdf-parse` + `@google/genai`:** local text extraction first; visual extraction only when needed.
- **JWT + HttpOnly cookies:** tokens stay outside browser JavaScript. `bcryptjs` hashes passwords; logout invalidates existing tokens through a database token version.
- **Supabase private storage:** originals survive server restarts; short-lived signed links control access.
- **Mongoose unique indexes:** database-level protection against duplicate numbers and reuse of one uploaded PDF.
- **React hooks/services, Express controllers/services:** keep page rendering, HTTP requests and business rules separate.

The UI uses plain CSS with a minimal Vite setup; no purchased template or UI framework was used.

## 9. Known Limitations & Hosting Notes

Gemini can be unavailable or rate-limited; manual entry remains usable. Unsaved reviews are not restored after refresh, abandoned uploads need manual cleanup, and history may show other actors' database IDs. Automated tests do not replace browser checks of PDF embedding and production cookies. `/health` checks MongoDB, not every external provider.

Render free services sleep after inactivity; allow roughly 30–60 seconds, sometimes longer, for a cold start. Supabase free projects may pause after seven days of low activity and can be restored from its dashboard.

For deployment, build the frontend with `npm run build` and publish `frontend/dist`. Run the backend with `npm start`. Configure exact production frontend/backend URLs, `NODE_ENV=production`, and `TRUST_PROXY=1` behind Render's proxy. Separate Vercel/Render sites may require `AUTH_COOKIE_SAME_SITE=none`; secure cookies require HTTPS, and browser third-party-cookie restrictions can still affect login.

Keep database, storage, JWT and Gemini credentials in hosting environment variables. Replace the header placeholders before submission.
