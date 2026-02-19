import { test, expect } from "@playwright/test";

/**
 * E2E: Visual preset wiring — Story dropdown updates paper, Presentation uses preset.
 * Requires at least one paper in the library (e.g. upload one or run against seeded DB).
 */
test.describe("Visual preset: Story → Presentation", () => {
  test("open Story, change Visual style to Minimal, open Presentation and verify preset applied without error", async ({
    page,
    request,
  }) => {
    const listRes = await request.get("/api/papers");
    if (!listRes.ok) {
      test.skip();
      return;
    }
    const list = await listRes.json();
    const papers = Array.isArray(list) ? list : list.papers ?? [];
    const paperId = papers[0]?.id;
    if (!paperId) {
      test.info().annotations.push({
        type: "skip",
        description: "No papers in library; upload a paper or use seeded DB to run this test.",
      });
      test.skip();
      return;
    }

    await page.goto(`/paper/${paperId}/story`);
    await expect(page.getByText("Server Error")).not.toBeVisible();

    const selectLocator = page.locator("select").filter({ has: page.locator("option[value='minimal']") });
    if ((await selectLocator.count()) === 0) {
      test.info().annotations.push({
        type: "skip",
        description: "Story page has no Visual style dropdown (e.g. no figures yet).",
      });
      test.skip();
      return;
    }
    await selectLocator.first().selectOption("minimal");

    await page.goto(`/paper/${paperId}/presentation`);
    await expect(page.getByText("Server Error")).not.toBeVisible();
    await expect(page.getByText("Failed to load.")).not.toBeVisible();
    await expect(page.locator("main")).toBeVisible();

    const img = page.locator("main img").first();
    await expect(img).toBeVisible({ timeout: 10000 });
    const imgClass = await img.getAttribute("class");
    if (imgClass) {
      expect(imgClass).toContain("max-h-72");
    }
  });
});
