# Scientific Webflow

Transform research papers (DOI, title, or PDF upload) into **interactive, citation-grounded story websites** and optional presentation views. Every claim links to the source — no hallucinations.

## Features

- **Webflow Story view** — Cover, Main Findings, Impact, Methods pipeline, Figures, Results & Discussion, Conclusion (all with citation chips and confidence)
- **Figure-native exploration** — What each figure shows, how it was made, what you can/cannot conclude, stats (p, n) from the paper
- **Quick Summary** — 8–12 bullets with citations; expand to full story
- **Presentation view** — Slide-style layout; export to PDF (print) or Markdown
- **Source Panel** — Click any citation to see the supporting text from the paper
- **Light + Dark themes**

## Stack

- **Frontend**: Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS
- **Backend**: Next.js API routes, optional Postgres (Drizzle) + local storage for uploads
- **Parsing**: pdf-parse → PaperJSON (sections, figures, methods)
- **Generator**: Grounded content from PaperJSON with strict citation enforcement (evidence spans)

## Quick start (no database)

1. **Install and run:**
   ```bash
   pnpm install
   pnpm dev
   ```
2. Open **http://localhost:3000** → paste a **DOI** (open-access) or go to **Library** to upload a PDF. You get Story, Summary, and Presentation for real papers only.

**If you see "Server Error" or "Cannot find module" on load:** run a clean start: `pnpm dev:clean` (kills anything on port 3000/3003, removes `.next`, then starts dev). Then use `pnpm dev` as usual; it runs `kill-ports` first so the port is free.

## Quick start (with uploads)

1. **Start Postgres** (Docker):
   ```bash
   docker compose up -d
   ```
2. **Environment:** Copy `.env.example` to `.env.local`. Default `DATABASE_URL` matches docker-compose.
3. **Run:**
   ```bash
   pnpm install
   pnpm dev
   ```
4. Open **http://localhost:3000** → paste a **DOI** and click **Generate Webflow** (we fetch the open-access PDF, parse it, and take you to the story), or **Upload PDF** from the workspace → after parsing, **View as Webflow story**.

**DOI flow:** On the home page, enter a DOI (e.g. `10.1111/pbi.13285`) and click **Generate Webflow**. The app fetches the paper via Unpaywall (open access only). You see a **processing** page (Resolving DOI → Parsing → Generating story), then are redirected to the Webflow story and can open the **Presentation** or export **PPTX**. If the paper is not open access, you’ll be asked to upload the PDF instead.

**Figure images:** After parsing, the app extracts figure images from the PDF (one per page, mapped to fig1, fig2, …) using pdfjs-dist + **@napi-rs/canvas** (prebuilt binaries, no system deps). Re-upload a PDF or use **Reparse** on an existing paper to run extraction; then Story, Presentation, and PPTX will show real figures.

## Local / free LLM (bypass paywall)

The app uses an LLM for **figure-region detection** (crop to actual figures, not full-page screenshots) and **Understand figures** (summaries and preset suggestions). You can use a **local or free** provider so no API key or payment is required.

1. **Ollama (recommended, free):** Install [Ollama](https://ollama.com), then:
   ```bash
   ollama pull llava
   ```
   In `.env.local` set:
   ```bash
   OLLAMA_BASE_URL=http://localhost:11434
   ```
   The app will use Ollama first. No API key needed. Optionally set `OLLAMA_VISION_MODEL=llava` and `OLLAMA_MODEL=llava` (or another model for text-only).

2. **OpenAI (optional, paid):** If you don’t set `OLLAMA_BASE_URL`, you can set `OPENAI_API_KEY` and the app will use GPT-4o (vision) and gpt-4o-mini (text) instead.

**Priority:** Ollama → OpenAI. If neither is configured, figure extraction uses a tight center crop (no vision) and **Understand figures** returns caption-based fallbacks.

## Visual presets

**Presets** (Default, Emphasize key result, Methods-focused, Minimal, Full context) control how figures and narrative are shown in **Story**, **Presentation**, and **PPTX** (e.g. minimal = figure-only slides, key result = emphasis layout). Change the preset in the **Story** page (Story Figures section) or in the **Workspace** toolbar; the choice is stored per paper and applied everywhere. Use a local/free LLM (Ollama) or **OPENAI_API_KEY** to enable AI figure-region cropping and **Understand figures**.

## Routes

| Path | Description |
|------|-------------|
| `/` | Home — DOI / title / PDF input; sidebar (Home, Library); output options: Story, Summary, Presentation |
| `/presentation` | Presentation (link from sidebar) |
| `/literature-review` | Literature Review |
| `/draft` | Draft |
| `/diagrams` | Diagrams |
| `/search` | Search papers |
| `/agent-gallery` | Agent Gallery — list of tools |
| `/find-topics` | Find Topics |
| `/paraphraser` | Paraphraser — rephrase text; returns result with Copy |
| `/citation-generator` | Citation Generator — DOI → APA/MLA/Chicago citation |
| `/extract-data` | Extract Data — paste DOI or pick from Library; tables and key numbers from paper-json |
| `/ai-detector` | AI Detector — analyze text (word count, disclaimer) |
| `/paper/[id]/chat` | Chat with paper |
| `/paper/[id]/process` | Processing — visible steps while paper is fetched/parsed; redirects to story when ready |
| `/workspace` | Upload PDF or “Fetch from DOI” (when DOI is filled); figure list, methods, PPTX export |
| `/paper/[id]/story` | Webflow Story view (7 sections, citations, export) |
| `/paper/[id]/summary` | Quick Summary (8–12 bullets, cited) |
| `/paper/[id]/presentation` | Presentation (slides) |

## API

| Method | Path | Purpose |
|--------|------|--------|
| POST | `/api/papers` | Create paper (multipart: file, optional doi) |
| POST | `/api/papers/from-doi` | Create paper from DOI (fetches OA PDF via Unpaywall; 402 if paywalled) |
| GET | `/api/papers/:id` | Paper metadata and status |
| GET | `/api/papers/:id/paper-json` | PaperJSON (sections, figures, methods) |
| GET | `/api/papers/:id/generate` | Webflow-generated content (findings, impact, pipeline, etc.) with citations |
| GET | `/api/health` | Health check |

## How citations are enforced

- The **generator** (`src/lib/generator.ts`) only uses text from PaperJSON. Every output (hero, key findings, impact, methods nodes, figure explanations, conclusion) includes `evidence_spans` with `section_id`, `chunk_id`, `start_char`, `end_char`.
- **Source Panel**: Clicking a citation chip opens a panel that resolves those spans to the actual paper text via `getSourceTextForSpan()`.
- No numeric values, tools, or claims are invented; weak support is labeled **Low confidence**.

## Where to add API keys

- **DOI fetch:** Uses [Unpaywall](https://unpaywall.org/products/api) (no key required; email requested for rate limits). Optionally set `UNPAYWALL_EMAIL` in `.env.local` to your email for higher limits.
- **PDF upload:** No API keys required. Never commit secrets.

## Tests

- **Unit:** `pnpm test` (Vitest) — parser and generator tests.
- **Smoke:** `pnpm test:smoke` — hits `/api/health`.
- **E2E:** `pnpm test:e2e` (Playwright). First time: `pnpm exec playwright install`. E2E covers the normal use case: home → DOI or workspace → process → story/summary/presentation and export.

## Tasks checklist

See **[/docs/tasks.md](/docs/tasks.md)** for the full MVP and nice-to-have checklist.

## License

Private / as specified by the project owner.
