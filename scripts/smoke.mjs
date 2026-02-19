#!/usr/bin/env node
/**
 * Smoke test: verifies backend is reachable and DB is connected.
 * Run after: pnpm dev (and optionally docker compose up -d).
 * Usage: node scripts/smoke.mjs [baseUrl]
 * Exit 0 if health OK and db connected; 1 otherwise.
 */

const baseUrl = process.argv[2] || "http://localhost:3000";

async function main() {
  try {
    const res = await fetch(`${baseUrl}/api/health`);
    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      console.error("FAIL Backend returned non-JSON (wrong port or not Next app?). Try baseUrl:", baseUrl);
      process.exit(1);
    }
    if (res.ok && data.db === "connected") {
      console.log("OK Backend and DB connected");
      process.exit(0);
    }
    console.error("DEGRADED Backend responded but DB not connected:", data);
    process.exit(1);
  } catch (e) {
    console.error("FAIL Backend unreachable:", e.message);
    process.exit(1);
  }
}

main();
