import { test, expect } from "@playwright/test";
import path from "path";
import fs from "fs";

const SCREENSHOT_DIR = "e2e/screenshots";

test.beforeAll(() => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
});

test.describe("Flow and screenshots (real papers only)", () => {
  test("home: no Server Error, has sidebar and main input", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Server Error")).not.toBeVisible();
    await expect(page.getByPlaceholder(/What do you want to explore|Paste DOI/i)).toBeVisible();
    await expect(page.getByRole("link", { name: /Home/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Library/i })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "01-home.png"), fullPage: true });
  });

  test("workspace: loads, no Server Error", async ({ page }) => {
    await page.goto("/workspace");
    await expect(page.getByText("Server Error")).not.toBeVisible();
    await expect(
      page.getByText(/Upload a paper|Database unavailable|Choose how to view|Library/i)
    ).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "02-workspace.png"), fullPage: true });
  });

  test("home has output labels (Story, Summary, Presentation)", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(/Story|Summary|Presentation/i).first()).toBeVisible();
  });

  test("navigate Home → Library → Home", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /Library/i }).click();
    await expect(page).toHaveURL(/\/workspace/);
    await page.getByRole("link", { name: /Home/i }).click();
    await expect(page).toHaveURL("/");
  });
});
