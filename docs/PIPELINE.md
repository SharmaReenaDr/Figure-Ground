# Single pipeline: paper → visual story

One path for **PDF upload** or **DOI**: turn the paper into a visual story. No duplicate pages or duplicate parse/figure logic.

## Flow

1. **Ingest** — User uploads a PDF or pastes a DOI. Same app (Library/Workspace); DOI path fetches PDF then continues as upload.
2. **Parse** — Single entry: `GET /api/papers/[id]/paper-json` (when status is `parsing` or `uploaded`) runs the pipeline. Re-parse uses the same endpoint on next GET.
3. **Pipeline** (`src/lib/pipeline.ts`):
   - **Agent 1 – Parser:** Extract text, sections, figure list (fig1, fig1a, …) from PDF.
   - **Agent 2 – Figure regions:** For each page, vision API (if `OPENAI_API_KEY`) detects one or more figure bboxes; otherwise one tight center crop per page.
   - **Agent 3 – Crop & save:** Crop each region with sharp, save to storage, set `figure.image_path` in paper JSON.
4. **Output** — Paper JSON (with `image_path` set) is saved; Story, Presentation, PPTX all read from this.

## Where it runs

- **Paper JSON route only:** `src/app/api/papers/[id]/paper-json/route.ts` → `processStubParseJob()` → `runPaperToVisualStoryPipeline()`.
- **No separate** “figure extraction” page or “parse again” path; re-parse clears `paperJsonObjectKey` and sets status so the **same** GET paper-json runs the pipeline again.

## Figure extraction details

- **With `OPENAI_API_KEY`:** Vision returns one or more bboxes per page; figures are assigned in order (fig1, fig1a, fig1b can come from one page if vision finds two panels).
- **Without:** One tight center crop per page (20% margin each side) so it’s not a full-page screenshot.
- Implemented in `src/lib/pdf-figures.ts`; single function `extractAndSaveFigureImages()` used only from the pipeline.

## Avoid duplicate efforts

- Do **not** add a second route or page that parses PDF or extracts figures; use the pipeline.
- Do **not** duplicate figure-extraction logic; call `extractAndSaveFigureImages` only from `runPaperToVisualStoryPipeline`.
