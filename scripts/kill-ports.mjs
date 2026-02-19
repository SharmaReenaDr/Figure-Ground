#!/usr/bin/env node
/**
 * Kill any process listening on port 3000 or 3003 so dev server can bind.
 * Usage: node scripts/kill-ports.mjs [port1] [port2] ...
 * Default: 3000 3003
 */
import { execSync } from "child_process";

const ports = process.argv.slice(2).map(Number).filter(Boolean);
const toKill = ports.length ? ports : [3000, 3003];

function run(cmd) {
  return execSync(cmd, { encoding: "utf8" });
}

function killOnPort(port) {
  try {
    const out = run(`lsof -ti :${port} 2>/dev/null || true`);
    const pids = out.trim().split(/\s+/).filter(Boolean);
    if (pids.length === 0) {
      console.log(`Port ${port}: nothing to kill`);
      return;
    }
    run(`kill -9 ${pids.join(" ")} 2>/dev/null || true`);
    console.log(`Port ${port}: killed PID(s) ${pids.join(", ")}`);
  } catch (e) {
    console.log(`Port ${port}: ${e.message || "no process"}`);
  }
}

toKill.forEach(killOnPort);
