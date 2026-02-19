# FigureGround — What’s core vs optional

Use this to prioritize and refactor. **Core** = needed for “upload/DOI → story & presentation & PPTX.” **Optional** = extra tools or future features.

---

## Core (keep)

| Area | Path / key files | Purpose |
|------|------------------|--------|
| **Library & upload** | `/workspace`, `UploadForm.tsx`, `WorkspaceContent.tsx` | My Library: upload PDF, optional DOI, recent files. |
| **DOI fetch** | `POST /api/papers/from-doi`, `src/lib/doi-fetch.ts` | Resolve DOI (e.g. `10.1016/…` or `https://doi.org/10.1016/…`) to OA PDF via Unpaywall. |
| **PDF upload** | `POST /api/papers`, `src/app/api/papers/route.ts` | Store PDF, create paper, enqueue parse. |
| **Parse pipeline** | `src/app/api/papers/[id]/paper-json/route.ts`, `src/lib/parser/`, `src/lib/pdf-figures.ts` | Extract text, sections, figures, methods; optionally extract figure images (PDF → PNG). |
| **Process page** | `src/app/paper/[id]/process/page.tsx` | “Building your Webflow story” progress; triggers parse; links to Story / Presentation / Summary. |
| **Story** | `src/app/paper/[id]/story/page.tsx` | Webflow-style narrative; figures, findings, methods; “Re-parse to get figure images.” |
| **Presentation** | `src/app/paper/[id]/presentation/page.tsx` | Slide view; Download PPTX; Export video. |
| **Generate** | `GET /api/papers/[id]/generate`, `src/lib/generator.ts` | Story content (hero, findings, etc.) from paper. |
| **PPTX export** | `src/lib/pptx-export.ts`, `POST/GET .../export/pptx` | 16:9 slides with paper content and figure images when available. |
| **Figure images** | `src/lib/pdf-figures.ts`, `GET /api/papers/[id]/figures/[figId]/image` | Extract figures from PDF (pdfjs + @napi-rs/canvas); serve for Story/Presentation/PPTX. |
| **Visual presets** | DB column `visual_preset_id`, `PATCH /api/papers/[id]`, Story/Presentation/PPTX/Workspace | Per-paper preset (default, key_result, minimal, methods, full_context) drives figure layout in Story, Presentation, PPTX, and Workspace toolbar. |
| **DB & storage** | `src/lib/db/`, `src/lib/storage.ts`, `drizzle/` | Papers, jobs, exports, video_exports; local file storage. |
| **Orchestrator** | `src/lib/orchestrator.ts` | Enqueue parse / export jobs (in-process execution, no Redis required for basic flow). |

---

## Optional (can trim or defer)

| Area | Path | Note |
|------|------|------|
| Chat with PDF | `src/app/paper/[id]/chat/`, `.../chat/route.ts` | Chat API; separate from core story/presentation. |
| Explain figure | `src/app/api/papers/[id]/explain-figure`, `src/lib/explanation.ts` | Per-figure explanations; optional enrichment. |
| Literature review / Draft / Find topics / etc. | `src/app/literature-review/`, `draft/`, `find-topics/`, … | Standalone tools; not required for upload → story → PPTX. |
| Video export | `scripts/export-paper-to-video.mjs`, `.../export/mp4/*` | Playwright recording; needs Chromium. |
| Demo routes | `src/app/api/demo/*` | For demos; can remove if unused. |
| Agent gallery / AI Writer / Paraphraser / Citation / Extract data / AI Detector | Various `src/app/*` | Feature pages; keep only if you use them. |

---

## Refactor / optimize space

- **Unused routes:** Remove or stub `src/app/api/demo/*` and any app pages you don’t use (e.g. under `agent-gallery`, `paraphraser`, …).
- **Dependencies:** Core flow needs `next`, `drizzle-orm`, `postgres`, `pdf-parse`, `pdfjs-dist`, `@napi-rs/canvas`, `pptxgenjs`, `uuid`. You can drop or lazy-load others if not used.
- **Storage:** All uploads and figures go under `storage/` (or `STORAGE_ROOT`). Clean old papers if you need disk space.
- **DB:** Only `papers`, `jobs`, `exports`, `figure_explanations`, `video_exports` are used by core; prune old rows if needed.

---

## DOI and upload quick checks

- **DOI:** Paste full URL (`https://doi.org/10.1016/j.stress.2025.100854`) or short form (`10.1016/j.stress.2025.100854`). Both are normalized before calling Unpaywall. If you see “DOI could not be resolved,” try the short form or upload the PDF.
- **Upload:** Choose a PDF and click “Upload PDF and open.” You should be sent to the process page; if not, check the browser console and that `POST /api/papers` returns 201.
- **Figures:** If figures show placeholders, open the paper in Story and click “Re-parse to get figure images,” then wait for the process page to finish. New parses run figure extraction (when @napi-rs/canvas is available).
