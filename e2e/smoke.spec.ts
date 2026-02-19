import { test, expect } from "@playwright/test";

test.describe("FigureGround E2E smoke", () => {
  test("home page does not show server error", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Server Error")).not.toBeVisible();
  });

  test("home page loads and has Library link in nav", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: /FigureGround|Library/i }).first()).toBeVisible();
    const libraryLink = page.getByRole("link", { name: /Library/i });
    await expect(libraryLink).toBeVisible();
    await expect(libraryLink).toHaveAttribute("href", "/workspace");
  });

  test("workspace page loads without crash", async ({ page }) => {
    await page.goto("/workspace");
    await expect(page.getByRole("link", { name: /Home|Library/i }).first()).toBeVisible();
    await expect(
      page.getByText(/Upload a paper|Database unavailable|Choose how to view/i)
    ).toBeVisible();
  });

  test("click Library goes to workspace", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /Library/i }).click();
    await expect(page).toHaveURL(/\/workspace/);
    await expect(page.getByText(/Upload a paper|Upload PDF/i)).toBeVisible();
  });

  test("click Home from workspace goes to home", async ({ page }) => {
    await page.goto("/workspace");
    await page.getByRole("link", { name: /Home/i }).click();
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("link", { name: /Library/i })).toBeVisible();
  });

  test("upload form has submit button disabled when no file", async ({ page }) => {
    await page.goto("/workspace");
    const submit = page.getByRole("button", { name: /Upload and open/i });
    await expect(submit).toBeVisible();
    await expect(submit).toBeDisabled();
  });
});
