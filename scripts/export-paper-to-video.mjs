#!/usr/bin/env node
/**
 * Records the presentation page for a paper to a video file (WebM).
 * Usage: node scripts/export-paper-to-video.mjs <paperId> [baseUrl] [outputPath]
 * Requires: server running at baseUrl (default http://localhost:3000).
 * Output: WebM file at outputPath (default ./exports/<paperId>.webm).
 */

import { chromium } from "playwright";
import { mkdir, readFile } from "fs/promises";
import { join } from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(__dirname, "..");

const paperId = process.argv[2];
const baseUrl = process.argv[3] || "http://localhost:3000";
const outputPathArg = process.argv[4];

if (!paperId) {
  console.error("Usage: node scripts/export-paper-to-video.mjs <paperId> [baseUrl] [outputPath]");
  process.exit(1);
}

const exportsDir = join(projectRoot, "exports", "videos");
const outputPath = outputPathArg || join(exportsDir, `${paperId}.webm`);

const VIEWPORT = { width: 1920, height: 1080 };
const SLIDE_DURATION_MS = 4500;
const FINAL_WAIT_MS = 2000;

async function main() {
  await mkdir(dirname(outputPath), { recursive: true });
  const videoDir = join(exportsDir, "tmp", paperId);
  await mkdir(videoDir, { recursive: true });

  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const context = await browser.newContext({
    viewport: VIEWPORT,
    recordVideo: { dir: videoDir, size: VIEWPORT },
    ignoreHTTPSErrors: true,
  });

  const page = await context.newPage();
  const url = `${baseUrl.replace(/\/$/, "")}/paper/${paperId}/presentation`;
  await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });

  await page.waitForSelector('text=/\\d+ \\/ \\d+/', { timeout: 15000 }).catch(() => null);
  await page.waitForTimeout(2000);

  const slideCount = await page.evaluate(() => {
    const el = document.querySelector(".tabular-nums");
    if (!el || !el.textContent) return 8;
    const m = el.textContent.trim().match(/(\d+)\s*\/\s*(\d+)/);
    return m ? Math.max(1, parseInt(m[2], 10)) : 8;
  });

  for (let i = 0; i < slideCount; i++) {
    await page.waitForTimeout(SLIDE_DURATION_MS);
    if (i < slideCount - 1) {
      await page.keyboard.press("ArrowRight");
      await page.waitForTimeout(300);
    }
  }
  await page.waitForTimeout(FINAL_WAIT_MS);

  const video = page.video();
  await context.close();
  await browser.close();
  if (!video) {
    console.error("No video was recorded.");
    process.exit(2);
  }
  await video.saveAs(outputPath);

  const completeUrl = process.env.MP4_COMPLETE_URL;
  const jobId = process.env.MP4_JOB_ID;
  if (completeUrl && jobId) {
    const formData = new FormData();
    formData.set("jobId", jobId);
    const videoBuf = await readFile(outputPath);
    formData.append("file", new Blob([videoBuf], { type: "video/webm" }), "video.webm");
    const res = await fetch(completeUrl, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) {
      const t = await res.text();
      console.error("Complete callback failed:", res.status, t);
      process.exit(4);
    }
  }
  console.log(outputPath);
}

main().catch((err) => {
  console.error(err);
  process.exit(3);
});
