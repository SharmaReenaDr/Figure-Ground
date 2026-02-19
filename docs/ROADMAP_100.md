# FigureGround platform roadmap — 100 todos

Future-looking list to wire visual presets and agentic features across the whole platform and beyond.

---

## Visual preset & figure wiring (1–20)

- [x] 1. DB: add `visual_preset_id` to papers table + migration
- [x] 2. API: GET/PATCH paper preferences (visual preset) on `/api/papers/[id]`
- [x] 3. Story: load preset from API on mount; persist on dropdown change
- [x] 4. Story: default visual presets when "Understand figures" not yet called
- [x] 5. Presentation: fetch paper meta; apply preset to figure slides (minimal/key_result layout)
- [x] 6. PPTX export: pass `visualPresetId` from paper to `generatePptx`; style figure slides by preset
- [x] 7. Workspace: visual preset dropdown; fetch and PATCH on change
- [ ] 8. Export PPTX route: invalidate or regenerate export when preset changes (optional cache bust)
- [ ] 9. Video export: pass preset into slide rendering / narration style
- [ ] 10. Chat / explain-figure: optional "use visual preset context" in system prompt
- [ ] 11. Summary page: show current preset; allow change and persist
- [ ] 12. Draft page: preset selector when inserting figures into draft
- [ ] 13. Shared types: single `VISUAL_PRESET_IDS` and labels used by Story, Workspace, Presentation, API
- [ ] 14. Preset descriptions: load from understand-figures when available; fallback to default copy
- [ ] 15. URL/query: support `?preset=minimal` on Story/Presentation for sharing
- [ ] 16. Analytics/telemetry: log preset usage (optional, privacy-safe)
- [ ] 17. A/B or experiments: feature flag for "paper-specific presets from AI" vs defaults only
- [ ] 18. Accessibility: ensure preset selector is keyboard and screen-reader friendly
- [ ] 19. i18n: preset labels/descriptions for multiple locales
- [ ] 20. Admin/settings: default preset for new papers (org or user level)

---

## Figure extraction & understanding (21–40)

- [x] 21. Figure extraction: content-band crop (sharp) when no vision
- [x] 22. Figure extraction: optional vision bbox crop when OPENAI_API_KEY set
- [x] 23. Understand-figures API: per-figure summary, topic, suggested_presentation; presets from LLM
- [x] 24. Story Figures: "Understand figures" button; show summaries and preset dropdown
- [ ] 25. Parser: optional page number per figure (from PDF structure or heuristic) for better figure→page mapping
- [ ] 26. Figure extraction: support multi-panel figures (fig1a, fig1b on same page) via vision or layout
- [ ] 27. Store figure bbox or crop params in paper JSON for replay without re-running vision
- [ ] 28. Understand-figures: cache response in DB or storage (TTL) to avoid repeated LLM calls
- [ ] 29. Explain-figure: incorporate "suggested_presentation" and preset into explanation tone
- [ ] 30. Presentation: use figure understanding "topic_or_section" to group or order slides
- [ ] 31. PPTX: add "key message" text from understand-figures on key_result preset slides
- [ ] 32. Figure list component: show topic badge from understanding when loaded
- [ ] 33. Re-parse: option "extract figures only" (skip full parse) for faster figure refresh
- [ ] 34. Bulk papers: batch figure extraction job queue for many papers
- [ ] 35. Quality: validation that extracted image is not blank/corrupt (min size, basic checks)
- [ ] 36. Thumbnails: generate smaller thumb for list/cards; keep full res for Story/Presentation
- [ ] 37. Alt text: generate accessibility alt text from caption + understanding
- [ ] 38. Figure search: index figure captions and summaries for workspace search
- [ ] 39. Export markdown: include figure images and preset-style captions
- [ ] 40. API versioning: v2 paper JSON with optional figure_extras (understanding, bbox)

---

## Presentation & export (41–60)

- [ ] 41. Presentation: full-screen figure slide mode (preset minimal = image only, tap for caption)
- [ ] 42. Presentation: speaker notes from figure understanding + caption
- [ ] 43. PPTX: master slide / theme selection by preset (e.g. minimal = clean, key_result = accent color)
- [ ] 44. PPTX: option to include "What you can conclude" / "Cannot conclude" on figure slides
- [ ] 45. Video export: use preset for slide composition and text overlay style
- [ ] 46. Video export: voice narration tone by preset (e.g. minimal = short, full_context = detailed)
- [ ] 47. Export queue: status per paper (pptx ready, video processing, failed)
- [ ] 48. Download naming: include preset or paper title in filename
- [ ] 49. Share link: public link for Presentation with preset baked in (read-only)
- [ ] 50. Embed: iframe or embed code for Story/Presentation with preset
- [ ] 51. Print: print-friendly CSS for Story with current preset layout
- [ ] 52. PDF export: export Story or Presentation as PDF (browser print or server-side)
- [ ] 53. Batch export: "Export all papers as PPTX" with same preset
- [ ] 54. Template system: user-upload or choose PPTX template; merge content
- [ ] 55. Custom branding: logo, colors per workspace or org
- [ ] 56. Presentation remote: phone as clicker (next/prev) for presentation view
- [ ] 57. Timer: optional speaker timer on Presentation
- [ ] 58. Slide numbers and progress: "Slide 3 of 12" on Presentation
- [ ] 59. Lazy load: load figure images on Presentation only when slide is visible
- [ ] 60. Offline: PWA or cache so Presentation works offline after first load

---

## Agentic & AI (61–75)

- [ ] 61. Chat: suggest preset based on conversation ("I need slides for a grant panel" → key_result)
- [ ] 62. Chat: "Change visual style to minimal" updates preset and reflects in UI
- [ ] 63. Literature review: include figure summaries in comparison table
- [ ] 64. Find topics: surface papers by "figure type" (e.g. scatterplot, workflow)
- [ ] 65. Paraphraser / citation tools: optional "for presentation" mode (shorter, preset-aware)
- [ ] 66. Agent gallery: preset as a "persona" (e.g. "Grant reviewer", "Methods-focused")
- [ ] 67. Explain-figure: multi-turn follow-up ("Explain panel B only")
- [ ] 68. Generate: optional "emphasis" from preset when building key_findings (e.g. key_result)
- [ ] 69. Refute/support: use figure understanding in claim evidence
- [ ] 70. Future: multi-paper Story (compare figures across papers)
- [ ] 71. Future: "Explain like I'm a clinician" vs "Explain for methods section"
- [ ] 72. Future: auto-suggest preset from paper title/abstract (classification)
- [ ] 73. Future: user feedback on "Was this figure crop correct?" to improve vision
- [ ] 74. Future: custom presets (user-defined name + description + layout rules)
- [ ] 75. Future: preset sharing (export/import preset config as JSON)

---

## Platform & DX (76–100)

- [ ] 76. Run migration: `pnpm db:migrate` (or push) so `visual_preset_id` exists in DB
- [ ] 77. E2E test: upload paper → set preset on Story → open Presentation → verify layout
- [ ] 78. E2E test: set preset in Workspace → download PPTX → verify figure slide style
- [ ] 79. Unit test: pptx-export with each preset (minimal, key_result, methods)
- [ ] 80. API test: PATCH preset, GET paper returns same preset
- [ ] 81. Docs: README section on visual presets and OPENAI_API_KEY for figure crop
- [ ] 82. Docs: CORE_FEATURES update with preset wiring and roadmap link
- [ ] 83. Error handling: graceful fallback when understand-figures or vision fails
- [ ] 84. Rate limit: understand-figures and vision extraction to avoid quota burn
- [ ] 85. Feature flags: `ENABLE_VISUAL_PRESETS`, `ENABLE_FIGURE_VISION` for gradual rollout
- [ ] 86. Logging: structured logs for preset change, figure extraction, understand-figures
- [ ] 87. Monitoring: dashboard for extraction success rate, understand-figures latency
- [ ] 88. Performance: lazy load understand-figures only when user opens Figures section
- [ ] 89. Performance: memoize preset list and figure understanding in client
- [ ] 90. Security: ensure PATCH paper is scoped to owner / auth when auth is added
- [ ] 91. Multi-tenant: preset per workspace or per user when multi-user is added
- [ ] 92. Audit: log who changed preset when audit trail is required
- [ ] 93. Backfill: script to set default preset for existing papers (null → "default")
- [ ] 94. Cleanup: remove dead code paths for old "full page only" figure extraction
- [ ] 95. Types: strict TypeScript for all preset ids (union type)
- [ ] 96. Story: animate preset change (e.g. transition figure card layout)
- [ ] 97. Presentation: keyboard shortcut to cycle preset during live present
- [ ] 98. Workspace: "Apply to all my papers" for preset (bulk PATCH)
- [ ] 99. Onboarding: tooltip or first-time hint for "Visual style affects Story, Presentation, and PPTX"
- [ ] 100. Changelog: maintain CHANGELOG.md with preset wiring and roadmap items as they ship

---

*Generated for platform-wide wiring and future work. Use subagents/parallel workers to tick off items.*
