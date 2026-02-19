# Scientific Webflow — Tasks checklist

## MVP (must have)

- [x] **Home page** — DOI, title, PDF upload options; primary CTA "Generate Webflow"; secondary "Quick Summary"; demo preview
- [x] **PaperJSON schema** — metadata, sections with text spans, figures with captions and mention locations, methods, claims
- [x] **PDF upload & parse** — upload PDF, parse to PaperJSON (sections, figures, methods)
- [x] **Figure extraction** — caption extraction and figure mention spans (image extraction basic/placeholder for MVP)
- [x] **Webflow Story view** — Cover/Hero, Main Findings, Impact, Methods Pipeline, Figures, Results & Discussion, Conclusion
- [x] **Figure detail** — what it shows, how made, what you can/cannot conclude, stats (p, n) from caption
- [x] **Quick Summary** — 8–12 bullets with citations; expand to full story
- [x] **Citation panel (Source Panel)** — show supporting text for any claim
- [x] **Presentation view** — slide-style layout from same content
- [x] **Export** — Markdown download, PDF (print)
- [x] **Themes** — Light + Dark (toggle)
- [x] **Demo paper** — open-access demo so app works out of the box
- [x] **Generator** — grounded content with strict citations (every output maps to PaperJSON spans)
- [x] **API** — `/api/papers/[id]/paper-json`, `/api/papers/[id]/generate`, `/api/demo/paper-json`, `/api/demo/generate`

## Citation enforcement

- [x] Every generated statement has at least one evidence span (section_id, chunk_id, start_char, end_char)
- [x] Weak support labeled as Low confidence
- [x] No invented numeric values, tools, or claims — generator uses only extracted text
- [x] Source Panel resolves spans to actual paper text

## Nice-to-have (later)

- [ ] Multi-paper compare
- [ ] Auto graphical abstract
- [ ] Collaboration share link
- [ ] DOI/title lookup with open-access full-text fetch (currently: upload PDF or use demo)
- [ ] Image extraction from PDF for figures (currently placeholder/caption-only)
- [ ] Framer Motion for section transitions

## Running the app

- **Without DB (demo only):** Open home → "Try demo paper" → full story and presentation work.
- **With DB (upload):** `docker compose up -d`, then `pnpm dev`. Upload PDF from workspace, then "View as Webflow story".

## Where to add API keys

- No external API keys required for MVP. For future DOI/open-access fetch, add `OPEN_ACCESS_API_KEY` or similar in `.env.local` and document in README.
