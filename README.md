# MOCOF AI Quotation Converter

> Turn a Chinese supplier renovation quotation into a customer-ready, editable English quotation in MYR, with Excel and PDF export.

MOCOF AI Quotation Converter is a web application for renovation and custom-joinery teams. Staff enter the customer's details, choose the quotation Area (1–10, by the number of real rooms), and upload the supplier's Chinese `.xlsx` workbook. A background worker runs the selected Area recipe step by step, translates customer-facing text, recalculates prices, and returns a quotation that staff can review, edit and download.

![New quotation page](docs/screenshots/new-quotation.png)

## Screenshots

| Choose the Area and upload | Rules and terminology |
| --- | --- |
| ![Area selection and upload](docs/screenshots/area-and-upload.png) | ![Rules page](docs/screenshots/rules.png) |

## Features

**Conversion**
- Upload a Chinese supplier quotation workbook (`.xlsx`); sheets, merged cells, formulas and product photos are preserved.
- Choose Area 1–10 by counting real customer rooms only. Services such as Extra m², Curve, Wall Panel and other add-ons are not rooms, and a file that does not match the chosen Area is rejected before conversion starts.
- Run the Area recipe as an ordered sequence of steps, with a checkpoint after every step so an interrupted job resumes without repeating work.
- Fail closed: a step the converter cannot apply exactly stops the job instead of producing a guessed quotation.
- Translate customer-facing descriptions into professional English (Gemini), using an approved Chinese-to-English terminology dictionary first.

**Pricing**
- Convert supplier prices to MYR with live exchange rates.
- Customer-selected payable and supplementary factors (After Price = Before Price × factor).
- Quotation types such as Project, with or without design-fee deduction.
- A reconciled After Price summary for every Area, so totals can be checked against the source.

**Review and export**
- Spreadsheet-style editor with column letters, row numbers and cell references (for example `J7 is 20% discount of I7`).
- Manager instructions in plain English, applied as audited cell changes marked Applied, Needs Review or Failed.
- In-browser PDF preview with page and zoom controls.
- Excel and PDF download of the customer quotation only. PDF pagination keeps merged items, descriptions and "Total Price" subtotals with the rows they belong to.

**Admin**
- Terminology dictionary, markup/discount/tax rules, company branding, terms and conditions, and boss editing rules.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 6, Tailwind CSS 4, Motion, Lucide icons |
| API | Express 4 (local) and a Vercel serverless function (`api/`) |
| AI | Google Gemini via `@google/genai` |
| Workbooks | ExcelJS, JSZip (direct OOXML edits that keep the source layout) |
| PDF | LibreOffice headless (same-workbook rendering) and jsPDF / jspdf-autotable |
| Storage | Vercel Blob for source files, results and job state |
| Background jobs | GitHub Actions worker, started by repository dispatch |
| Hosting | Vercel |
| Tests | Node test runner with `tsx` |
| Package manager | Bun |

## Architecture

Vercel functions handle only the website, job creation and status polling. The long, multi-step conversion runs in GitHub Actions so it is not cut off by the serverless time limit.

```text
Browser upload ──► Vercel Blob (immutable source file)
                └► GitHub Actions dispatch
                     └► Worker runs the selected Area recipe in order
                          └► Vercel Blob (converted XLSX, PDF and result JSON)
Browser polls job status ◄─┘  then opens preview, editor and downloads
```

The official Area recipe documents and brand artwork are private business assets. They are not stored in this repository: the worker loads them from encrypted GitHub Actions secrets (`MOCOF_RECIPE_ASSETS_1…5`) or, locally, from a file named by `MOCOF_RECIPE_ASSETS_FILE`.

## Run locally

Requirements: [Bun](https://bun.sh/) 1.x, Node.js 22, and a Gemini API key.

```bash
git clone https://github.com/Chen-maker-pen/mocof-ai-quotation-converter.git
cd mocof-ai-quotation-converter
bun install
cp .env.example .env      # then fill in GEMINI_API_KEY
bun run dev               # builds and starts http://localhost:3000
```

Run the tests:

```bash
npm test
```

Tests that need the private recipe file or real customer workbooks are skipped or fail with a "missing document" message when those files are not configured.

## Deploy to Vercel

1. Import the repository into Vercel.
2. In **Project Settings → Environment Variables**, add `GEMINI_API_KEY`, `BLOB_READ_WRITE_TOKEN`, `GITHUB_DISPATCH_TOKEN` (fine-grained token with Contents: read and write on this repository) and `MOCOF_GITHUB_REPOSITORY`.
3. In **GitHub → Settings → Secrets and variables → Actions**, add `BLOB_READ_WRITE_TOKEN`, `GEMINI_API_KEY` and the `MOCOF_RECIPE_ASSETS_*` secrets.
4. Redeploy.

Never put API keys in frontend code or commit them.

## Project structure

```text
api/          Vercel API entry point
server/       Recipe executor, Area planners, workbook editing, pricing, PDF pagination, Gemini service
src/          React app: upload, conversion status, editor, PDF preview, admin rules
worker/       Background conversion worker (GitHub Actions)
scripts/      Release and worker verification scripts
tests/        Unit and regression tests
.github/      Conversion, release acceptance and Gemini test workflows
```

## Status

Areas 2, 3, 4 and 6 have been checked against real customer files. Areas 1, 5 and 7–10 run on test samples and are marked "Test preview" in the app until they are checked with real files. Every quotation should be reviewed by an authorised MOCOF staff member before it is sent to a customer.

---

Built for MOCOF SDN BHD.
