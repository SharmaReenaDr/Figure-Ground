#!/usr/bin/env node
/**
 * Dev-time parallel logger: polls /api/health and logs status so you see
 * backend/DB state in real time without screenshots. Run in a separate terminal
 * while you run `pnpm dev`. Usage: pnpm dev:check [baseUrl]
 * Example: pnpm dev:check http://localhost:3001
 */
const baseUrl = process.argv[2] || "http://localhost:3000";
const intervalMs = 4000;

function log(msg, tag = "CHECK") {
  const ts = new Date().toISOString().split("T")[1].slice(0, 8);
  console.log(`[${ts}] [${tag}] ${msg}`);
}

async function poll() {
  try {
    const res = await fetch(`${baseUrl}/api/health`);
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.db === "connected") {
      log("OK — backend & Postgres connected", "OK");
      return;
    }
    if (res.ok && data.db === "disconnected") {
      log("DEGRADED — backend up, Postgres down. Run: docker compose up -d", "DEGRADED");
      return;
    }
    log(`HTTP ${res.status} — ${JSON.stringify(data)}`, "WARN");
  } catch (e) {
    log(`Backend unreachable: ${e.message}. Is \`pnpm dev\` running?`, "FAIL");
  }
}

log(`Polling ${baseUrl}/api/health every ${intervalMs / 1000}s`);
poll();
setInterval(poll, intervalMs);
