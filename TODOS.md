# FigureGround — Master TODO List

Use this as the single source of truth for product and engineering work. Agents, sub-agents, and workers should update and consume this list.

---

## Phase 0: Clickable prototype (DONE)

- [x] Repo + Next.js + Postgres schema + local object storage
- [x] Papers table; jobs; figure_explanations; exports
- [x] Orchestrator stub (enqueue parse / explain / export)
- [x] POST /api/papers (upload PDF, store, enqueue parse)
- [x] GET /api/papers/:id, paper-json, jobs, job by id
- [x] Upload UI + placeholder PaperJSON when no parse yet
- [x] Figure list + explain panel (mock then real)
- [x] Main screen = workspace with all outputs visible

---

## Phase 1: MVP (DONE)

- [x] PDF parser (pdf-parse) → sections, text_chunks
- [x] Figure extraction (captions + mention_spans from text)
- [x] PaperJSON writer (buildPaperJsonFromParseResult)
- [x] Methods extractor (steps from Methods section, evidence_spans)
- [x] FigurePack builder + explanation generator (templated, grounded)
- [x] POST explain-figure → generate + cache in figure_explanations
- [x] PPTX export (pptxgenjs): title, question, methods, figures, conclusions, limitations, references
- [x] GET export/pptx/download → generate on demand if pending job
- [x] Wire UI: real PaperJSON, click figure → explanation, Export PPTX button
- [x] Verification view (evidence spans) in explain panel
- [x] Scientist vs Non-scientist mode for explanations

---

## Phase 1.5: Run & polish (IN PROGRESS)

- [x] Docker Compose for Postgres (one-command backend)
- [x] dev:up / dev:down scripts; .env.example with DB URL
- [x] TODOS.md (this file) — giant list for agents/workers
- [x] Landing page polish (hero, value prop, CTA)
- [x] Workspace UI: loading skeletons, parsing status, empty states
- [x] Health check: return 200 degraded when DB down
- [x] Clean run: pnpm kill-ports (frees 3000/3003); pnpm dev:clean = kill-ports + rm .next + dev (use if Server Error / Cannot find module chunk)
- [ ] README: “Quick start” with docker compose + pnpm dev

---

## SciSpace parity / clone website (product goal)

Reach parity with the reference site (SciSpace-style portal): discover → ingest → read/explain → export. Plan: portal shell, Auth, Library "My papers", real search, Chat on paper, section summaries, data export. Differentiators: Story-first narrative, figure-native methods, one-click presentation/PPTX, evidence-first.

---

## Phase 1.5+: DOI & robustness (PENDING)

- [ ] DOI resolver API: resolve DOI → metadata (title, authors, venue, year)
- [ ] Optional OA PDF fetch (Unpaywall/API) with licensing guard
- [ ] Cache PaperJSON by DOI where legal; skip re-parse for same DOI
- [ ] BullMQ + Redis queue for parse/explain/export jobs (replace in-process)
- [ ] Retries + failure_reason + trace_id on all jobs
- [ ] Rate limiting on upload and export endpoints

---

## Phase 2: Paper map & collaboration (PENDING)

- [ ] Paper map generator: question → approach → experiments → results → conclusions
- [ ] Storyboard UI (visual narrative on main screen)
- [ ] Editable slide text / reorder (overlay schema, persist)
- [ ] Shareable read-only link to paper workspace + deck
- [ ] Permissions model for shared links

---

## Phase 3: Multi-paper & systematic (PENDING)

- [ ] Multi-paper schema (compare by paper_id set)
- [ ] Side-by-side methods/figures view
- [ ] Contradiction detection (claim-level)
- [ ] Systematic extraction tables (e.g. PICO, outcomes across papers)

---

## Phase 4: Omics companion (PENDING)

- [ ] Separate PRD/module for NGS, proteomics, metabolomics, transcriptomics
- [ ] Link to papers; different pipeline and schema

---

## Security & quality (continuous)

- [ ] CI: npm audit (or pnpm) fail on high/critical
- [ ] Dependabot or Renovate; merge on green tests
- [ ] SAST (Semgrep or CodeQL) in pipeline
- [ ] Security headers (CSP, HSTS, X-Frame-Options) in Next.js
- [ ] Input validation and output encoding on all API inputs
- [x] E2E smoke tests (Playwright): home, workspace, links, upload form. Run: pnpm exec playwright install then pnpm test:e2e
- [ ] Golden test paper(s): parse → PaperJSON → explain → PPTX regression
- [ ] Hallucination guard tests (no sentence without evidence span)

---

## Infrastructure & observability

- [ ] Structured logs with trace_id and paper_id (no PII)
- [ ] Failure reason always stored on failed jobs
- [ ] Optional: OpenTelemetry or similar for traces
- [ ] Production: object storage (S3 or compatible) instead of local disk
- [ ] Production: Redis for BullMQ; separate worker processes if needed

---

## Product & UX

- [ ] Onboarding: first-time tooltip or short tour
- [ ] Keyboard shortcuts (e.g. next/prev figure)
- [ ] Export format options (PDF of deck in future)
- [ ] Paper list / history (list of uploaded papers for session or user)
- [ ] Accessibility: ARIA, focus order, contrast (WCAG 2.1 AA target)

---

## Agents & workers (architecture)

- [ ] Document orchestrator → worker contract (input/output per job type)
- [ ] Optional: dedicated worker process (Node script) consuming BullMQ
- [ ] Optional: LLM-based orchestrator for “should I re-parse or use cache?”
- [ ] Sub-agents: Parse Worker, Figure Extractor, Methods Extractor, Explanation Worker, PPTX Worker — each can be scaled independently

---

*Last updated: product evolution pass. Check off items as completed and add new rows as scope expands.*
