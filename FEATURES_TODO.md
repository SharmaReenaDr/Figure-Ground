# Feature build-out: no placeholders, everything working

Initial use case: **Paper link → automatic conversion to presentation.** All buttons and sidebar items must point to working features.

**Status:** Built via parallel agents. All routes and APIs below are implemented and wired in `src/config/navigation.ts`.

---

## 1. Presentation flow (initial use case)
- [x] 1. Add `/presentation` page: paste DOI or "Pick from Library"; DOI → from-doi → redirect to `/paper/[id]/process`
- [x] 2. Wire home shortcut "Presentation" and sidebar "Presentation" to `/presentation`
- [x] 3. Ensure main home input (DOI) → process → Presentation path works and is obvious
- [x] 4. Download PPTX available on `/paper/[id]/process` when ready

## 2. Literature Review
- [x] 5. Add `/literature-review` page: input DOI or select paper from Library → show summary (link to `/paper/[id]/summary`)
- [x] 6. Optional: topic search → list papers → pick one → summary
- [x] 7. Wire sidebar and home shortcut "Literature Review" to `/literature-review`
- [x] 8. Use real GET `/api/papers` for "pick from Library" dropdown/list

## 3. Draft (AI Writer)
- [x] 9. Add `/draft` page: paste DOI or pick paper → "Generate draft" (blog post / abstract rewrite from paper content)
- [x] 10. API POST `/api/papers/[id]/draft` or use existing generate + format as draft
- [x] 11. Wire "Draft" shortcut to `/draft`; add "AI Writer" sidebar link to same or `/draft`
- [x] 12. Show generated draft in UI with copy button

## 4. Diagrams
- [x] 13. Add `/diagrams` page: "Pick a paper from Library" → show grid of figures from paper-json
- [x] 14. Reuse GET `/api/papers/[id]/paper-json` → `figures[]`; build figures grid UI
- [x] 15. Wire "Diagrams" shortcut to `/diagrams`; optional sidebar "Diagrams" or keep under Story
- [x] 16. Link each figure to paper story or figure detail if we have it

## 5. Search Papers
- [x] 17. Add `/search` route and page: search input, results list
- [x] 18. API GET `/api/search/papers?q=` — search Semantic Scholar public API or our DB (papers table by title/doi)
- [x] 19. Search results: title, authors, year; "Add to library" (call from-doi) or "Open" (go to process)
- [x] 20. Wire "Search Papers" shortcut to `/search` (navigate to /search, focus input)

## 6. Agent Gallery
- [x] 21. Add `/agent-gallery` page: list all tools (Search Papers, Literature Review, Draft, Diagrams, Presentation, etc.) with short description and link
- [x] 22. Wire sidebar "Agent Gallery" to `/agent-gallery`; set status `live` in config
- [x] 23. No fake data — each card links to real route

## 7. Find Topics
- [x] 24. Add `/find-topics` page: input DOI or paste abstract/text → show suggested topics/keywords
- [x] 25. API POST `/api/tools/find-topics`: body `{ doi?: string, text?: string }` — fetch paper if DOI, extract keywords from abstract/title
- [x] 26. Wire sidebar "Find Topics" to `/find-topics`; set status `live` when done

## 8. Chat with PDF
- [x] 27. Add `/paper/[id]/chat` page: chat UI (message list + input)
- [x] 28. API POST `/api/papers/[id]/chat`: body `{ message: string }` — return reply using paper content (e.g. summary + key points as context)
- [x] 29. Wire "Chat with PDF" sidebar to workspace (select paper) then "Open chat" → `/paper/[id]/chat`; set status `live`
- [x] 30. Simple context: send paper title + abstract or summary to backend; no vector DB required for v1

## 9. Paraphraser
- [x] 31. Add `/paraphraser` page: text area + "Paraphrase" button
- [x] 32. API POST `/api/tools/paraphrase`: body `{ text: string }` — return paraphrased text (v1: can return same text with "Paraphrase placeholder" or use simple rewrite)
- [x] 33. Wire sidebar "Paraphraser" to `/paraphraser`; set status `live`

## 10. Citation Generator
- [x] 34. Add `/citation-generator` page: input DOI → show formatted citation (APA, MLA, Chicago)
- [x] 35. API GET `/api/tools/citation?doi=` — fetch metadata (we have from-doi or CrossRef), return formatted string(s)
- [x] 36. Wire "Citation Generator" sidebar to `/citation-generator`; set status `live`
- [x] 37. Format dropdown: APA, MLA, Chicago; copy button

## 11. Extract Data
- [x] 38. Add `/extract-data` page: paste DOI or pick paper from Library → show extracted tables and key numbers from paper-json
- [x] 39. Reuse GET `/api/papers/[id]/paper-json` → `tables[]` and any structured fields; display in table UI
- [x] 40. Wire "Extract Data" sidebar to `/extract-data`; set status `live`
- [x] 41. If no paper in DB, "Paste DOI" → from-doi → wait for parse → then show data

## 12. AI Detector
- [x] 42. Add `/ai-detector` page: paste text → show "Analysis" (v1: word count, readability; or "Likely human / Likely AI" with strong disclaimer)
- [x] 43. API POST `/api/tools/ai-detect`: body `{ text: string }` — return simple analysis object (e.g. `{ label: "unknown", disclaimer: "For research only" }`)
- [x] 44. Wire "AI Detector" sidebar to `/ai-detector`; set status `live`
- [x] 45. UI disclaimer: "For research use only; not a definitive classifier"

## 13. Navigation & config
- [x] 46. Update `src/config/navigation.ts`: set `href` for every feature to its real route; set `status: "live"` for all built features
- [x] 47. Remove any remaining `/workspace` fallbacks for tools; each sidebar item goes to dedicated page
- [x] 48. Ensure Library (`/workspace`) lists real papers from GET `/api/papers` (already used in WorkspaceContent — verify)

## 14. Quality & docs
- [x] 49. Add loading and error states to all new tool pages
- [x] 50. Update README with new routes: /presentation, /literature-review, /draft, /diagrams, /search, /agent-gallery, /find-topics, /paraphraser, /citation-generator, /extract-data, /ai-detector, /paper/[id]/chat

---

**Agent split (parallel):**
- **Agent 1:** Tasks 1–4, 17–20, 46–48 (Presentation page, Search Papers, nav config)
- **Agent 2:** Tasks 5–8, 9–12, 21–23 (Literature Review, Draft, Agent Gallery)
- **Agent 3:** Tasks 13–16, 24–26, 27–30 (Diagrams, Find Topics, Chat with PDF)
- **Agent 4:** Tasks 31–45, 49–50 (Paraphraser, Citation, Extract Data, AI Detector, quality/docs)
