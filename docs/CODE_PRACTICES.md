# FigureGround — Code practices

These rules are mandatory so we avoid dead code, unnecessary refactors, and scope creep. Agents, sub-agents, and contributors must follow them.

---

## 1. No dead code

- **Do not add** exports (functions, components, constants) that are not used anywhere in the app or tests.
- Before merging: remove or inline any helper that has zero call sites.
- If you introduce a shared util “for later,” either wire it in now or document the ticket that will use it; otherwise delete it.

## 2. No unused features

- Every user-facing feature must map to a defined user story or acceptance criterion (PRD / TODOS.md).
- If we build something “nice to have” with no current use case, it stays out of the main codebase until there is a committed use case.
- Prefer small, shippable increments over large speculative modules.

## 3. Test before you claim it works

- **Unit tests**: Pure logic (parsers, explanation generator, PaperJSON builders) must have tests. Run `pnpm test` before merging.
- **Smoke**: Before declaring “upload/backend working,” run `pnpm test:smoke` against a running app (with DB up). If smoke fails, fix or document the prerequisite (e.g. “Start Postgres first”).
- Do not mark a task “done” if the related tests are red or smoke fails without a documented reason.

## 4. Backend and errors

- API routes must return **actionable errors** when dependencies fail (e.g. DB down → 503 with message “Database unavailable. Start Postgres (e.g. docker compose up -d).”).
- Frontend must **show** those messages (no silent failures). Disable upload when backend is degraded and show a clear banner.

## 5. Single source of truth

- **TODOS.md** is the master list for product/engineering work. Keep it updated when completing or adding tasks.
- **PaperJSON** and **DB schema** are the canonical data shapes. Document any divergence (e.g. “optional field only in v2”) in code comments or ADRs.

## 6. Security and dependencies

- No known-vulnerable packages: `pnpm audit` must not report high/critical for production deps. Fix or document exceptions.
- No secrets in repo or client. Use env or a secret manager.
- Input validation and output encoding on every external input (file type/size, DOI format, API params).

## 7. Refactor only when needed

- Prefer small, targeted changes. Large refactors require a short rationale (e.g. “split parser for testability”).
- Do not refactor “for style” without a concrete maintainability or performance benefit.

---

*Last updated: product evolution pass. Update this doc when adding new practices.*
