# E2E tests (Playwright)

- **Smoke**: `e2e/smoke.spec.ts` — home, workspace, navigation.
- **Flow and screenshots**: `e2e/flow-and-screenshots.spec.ts` — real flows and screenshots.
- **Visual preset**: `e2e/visual-preset.spec.ts` — Story → Visual style dropdown → Presentation.

## Visual preset scenario (manual or E2E)

1. Open **Story** for a paper: `/paper/[id]/story`.
2. Change **Visual style** dropdown to **Minimal** (or Default).
3. Open **Presentation**: `/paper/[id]/presentation`.
4. Verify: no Server Error; figure slide layout differs for minimal (e.g. larger figure, smaller caption) vs default, or at least preset is applied without error.

The automated test in `visual-preset.spec.ts` does the same flow and asserts no errors and that the minimal preset layout (e.g. image with `max-h-72`) is present. It skips when there are no papers in the library or no Visual style dropdown on Story.

Run: `pnpm test:e2e` (starts dev server if not already running).
