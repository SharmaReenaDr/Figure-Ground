# Presentation target: motion-design Webflow style

## Reference

**`scientific-webflow-horizontal-1080p-20260204-005930.mp4`** in the project root is the target visual style for converting research papers into shareable presentations.

- **Format:** Horizontal (16:9), 1080p-style layout.
- **Content:** Paper content is used **as-is** — no rewriting or summarization; title, authors, abstract, methods, figures, conclusions, and references come directly from the parsed paper.
- **Output:** A downloadable PPT (and in-browser presentation view) that can be shared for talks and meetings.

## Pipeline (PDF or DOI → presentation)

1. **Upload PDF or provide DOI** → backend fetches/parses the paper.
2. **Parse** → sections, figures, methods, references extracted (content preserved).
3. **Generate** → story content (hero, findings, impact, etc.) for the Webflow-style Story view.
4. **Output:**
   - **Story** (web): Motion-style narrative with citations.
   - **Presentation** (web): Slide-by-slide view with keyboard nav.
   - **Download PPTX:** 16:9 slides, paper content as-is, figure images embedded when available.

## Outputs

- **Story** (web): Motion-style narrative with citations.
- **Presentation** (web): Slide-by-slide view; **Download PPTX** and **Export video (MP4/WebM)**.
- **PPTX**: 16:9, content as-is, figure images when available.
- **Video (WebM)**: Recording of the presentation page (1080p, auto-advance). From the Presentation page click **Export video (MP4/WebM)**; when ready, **Download video (WebM)**. Requires Playwright and a running server (see below).

## Implementation notes

- **PPTX** (`src/lib/pptx-export.ts`): Uses `LAYOUT_16x9`; optional `getFigureImage(paperId, fig)` to embed actual figure images from storage; text is from `paper.sections`, `paper.methods`, `paper.figures`, etc., without truncation where possible.
- **Video export** (`scripts/export-paper-to-video.mjs`): Playwright records the presentation page at 1920×1080, auto-advances slides, saves WebM. Triggered by POST `/api/papers/[id]/export/mp4`; script posts the file to `/export/mp4/complete`. **Local use:** run `pnpm dev`, then from the Presentation page click Export video. The script needs the app at `http://localhost:3000` and `pnpm exec playwright install chromium` once. For production, run the script in an environment where Playwright and Chromium are installed.
- **Building your Webflow story** (process page): Progress steps and progress bar give real-time feedback while the paper is converted. **Parse runs in-process:** when you land on the process page, the app triggers `GET /api/papers/[id]/paper-json`, which runs the full parse (pdf-parse → sections, figures, methods) inside that request. Step 2 shows **meta-processes in real time**: "Extracting text from PDF…", "Detecting sections…", "Extracting figures & captions…", "Extracting methods…" (stored in `papers.parse_sub_step`, polled every 1.5s). No separate worker or queue consumer — the same Next.js process performs the parse so progress is visible live.
- **Pipeline verification:** The motion visual story is produced by this pipeline: Upload → Parse (in-process, `src/lib/parser`) → PaperJSON → Story page (Webflow-style) and Presentation page (slides, PPTX, video). All steps run in the app process; no external agent services are required. For figure explanations, the app uses `explain-figure` and caches in `figure_explanations`; for story copy it uses the generate API. The parser is the single source of truth for sections, figures, and methods used by Story, Presentation, and PPTX.
