#!/usr/bin/env node
/**
 * Parallel route check: hits critical URLs and fails if any return 404/5xx.
 * Run while dev server is up, or in CI after starting the app.
 * Usage: node scripts/route-check.mjs [baseUrl]
 * Example: node scripts/route-check.mjs http://localhost:3001
 */
const baseUrl = (process.argv[2] || "http://localhost:3000").replace(/\/$/, "");

const routes = [
  { path: "/", name: "Home" },
  { path: "/workspace", name: "Workspace" },
  { path: "/api/health", name: "API health" },
];

async function check(path) {
  const url = baseUrl + path;
  try {
    const res = await fetch(url);
    return { path, name: routes.find((r) => r.path === path)?.name ?? path, status: res.status, ok: res.ok };
  } catch (e) {
    return { path, name: routes.find((r) => r.path === path)?.name ?? path, status: 0, ok: false, error: e.message };
  }
}

async function main() {
  const results = await Promise.all(routes.map((r) => check(r.path)));
  const ts = new Date().toISOString().split("T")[1].slice(0, 8);
  let failed = false;
  for (const r of results) {
    const status = r.status || r.error || "ERR";
    const tag = r.ok ? "OK" : "FAIL";
    if (!r.ok) failed = true;
    console.log(`[${ts}] [${tag}] ${r.name} ${r.path} -> ${status}`);
  }
  if (failed) {
    console.error("\nSome routes returned 404/5xx. Fix routes or restart dev (rm -rf .next && pnpm dev).");
    process.exit(1);
  }
  console.log("\nAll routes OK.");
  process.exit(0);
}

main();
