#!/usr/bin/env node
/**
 * Run drizzle-kit migrate with env from .env.local (or .env).
 * Usage: node scripts/run-migrate.mjs   or  pnpm db:migrate
 */
import { readFileSync, existsSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import { spawnSync } from "child_process";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const envLocal = resolve(root, ".env.local");
const env = resolve(root, ".env");

for (const f of [envLocal, env]) {
  if (existsSync(f)) {
    const content = readFileSync(f, "utf-8");
    for (const line of content.split("\n")) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
      if (m && !m[1].startsWith("#")) {
        const key = m[1];
        const val = m[2].replace(/^["']|["']$/g, "").trim();
        process.env[key] = val;
      }
    }
    break;
  }
}

const r = spawnSync("pnpm", ["exec", "drizzle-kit", "migrate"], {
  cwd: root,
  stdio: "inherit",
  env: { ...process.env },
});
process.exit(r.status ?? 1);
