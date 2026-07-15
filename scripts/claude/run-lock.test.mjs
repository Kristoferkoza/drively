#!/usr/bin/env node
import { mkdtempSync, rmSync, existsSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { acquireLock, classifyLock, heartbeat, lockPath, readLock, releaseLock, STALE_HEARTBEAT_MS } from "./run-lock.mjs";

let failed = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed += 1;
}

const alive = () => true;
const dead = () => false;
const now = Date.now();
const fresh = new Date(now - 1000).toISOString();
const old = new Date(now - STALE_HEARTBEAT_MS - 60000).toISOString();

check("live pid + fresh heartbeat = active", classifyLock({ pid: 123, heartbeatAt: fresh }, { now, pidAlive: alive }) === "active");
check("live pid + old heartbeat = suspicious", classifyLock({ pid: 123, heartbeatAt: old }, { now, pidAlive: alive }) === "suspicious-live");
check("dead pid + old heartbeat = stale", classifyLock({ pid: 123, heartbeatAt: old }, { now, pidAlive: dead }) === "stale");
check("dead pid + fresh heartbeat = recently-dead (PID-reuse race guard)", classifyLock({ pid: 123, heartbeatAt: fresh }, { now, pidAlive: dead }) === "recently-dead");
check("garbage lock = corrupt", classifyLock({ nonsense: true }, { now, pidAlive: alive }) === "corrupt");

function withRoot(fn) {
  const root = mkdtempSync(path.join(tmpdir(), "drively-run-lock-"));
  try { return fn(root); } finally { rmSync(root, { recursive: true, force: true }); }
}

withRoot((root) => {
  const first = acquireLock({ root, runId: "run-1", pid: process.pid });
  check("first process acquires the lock", first.ok === true && existsSync(lockPath(root)));

  const second = acquireLock({ root, runId: "run-2", pid: process.pid });
  check("second live process is refused", second.ok === false && second.reason === "active");

  check("heartbeat updates own lock", heartbeat({ root, runId: "run-1" }) === true);
  check("heartbeat refuses foreign runId", heartbeat({ root, runId: "run-2" }) === false);

  const foreignRelease = releaseLock({ root, runId: "run-2" });
  check("release refuses foreign lock", foreignRelease.released === false && existsSync(lockPath(root)));

  const release = releaseLock({ root, runId: "run-1" });
  check("release removes own lock", release.released === true && !existsSync(lockPath(root)));
});

withRoot((root) => {
  acquireLock({ root, runId: "run-crashed", pid: 99999999, now: () => now - STALE_HEARTBEAT_MS - 120000 });
  const takeover = acquireLock({ root, runId: "run-new", pid: process.pid, pidAlive: dead });
  check("stale lock is taken over", takeover.ok === true && takeover.tookOver === "stale");
  const preservedFiles = readdirSync(path.join(root, ".claude", "runtime")).filter((f) => f.includes("stale"));
  check("stale lock file is preserved for diagnostics", preservedFiles.length === 1);
  check("new lock belongs to new run", readLock(lockPath(root)).runId === "run-new");
});

withRoot((root) => {
  acquireLock({ root, runId: "run-hang", pid: process.pid, now: () => now - STALE_HEARTBEAT_MS - 120000 });
  const attempt = acquireLock({ root, runId: "run-new", pid: process.pid, pidAlive: alive });
  check("suspicious live lock is never stolen", attempt.ok === false && attempt.reason === "suspicious-live");
});

withRoot((root) => {
  acquireLock({ root, runId: "run-dead-fresh", pid: 99999999 });
  const attempt = acquireLock({ root, runId: "run-new", pidAlive: dead, now: () => now });
  // freshly written lock with dead pid -> recently-dead, not stolen
  check("recently-dead lock is not stolen", attempt.ok === false && attempt.reason === "recently-dead");
});

// Real race: two child processes attempt wx-create simultaneously; exactly one wins.
withRoot((root) => {
  const script = `
    import { acquireLock } from ${JSON.stringify(new URL("./run-lock.mjs", import.meta.url).href)};
    const result = acquireLock({ root: process.argv[1], runId: process.argv[2] });
    console.log(result.ok ? "WON" : "LOST");
  `;
  const run = (runId) => spawnSync(process.execPath, ["--input-type=module", "-e", script, "--", root, runId], { encoding: "utf8" });
  const results = [run("race-a"), run("race-b")];
  const winners = results.filter((r) => r.stdout.includes("WON")).length;
  check("exactly one racer wins", winners === 1, JSON.stringify(results.map((r) => `${r.stdout.trim()} ${r.stderr.trim()}`)));
});

if (failed) {
  console.error(`${failed} run-lock test(s) failed`);
  process.exit(1);
}
console.log("All run-lock tests passed");
