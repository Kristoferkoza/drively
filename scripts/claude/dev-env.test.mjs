#!/usr/bin/env node
import { mkdtempSync, rmSync, utimesSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import net from "node:net";
import path from "node:path";
import { checkPort, cleanupOldLogs, planStart, readState, writeState } from "./dev-env.mjs";

let failed = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed += 1;
}

const httpOk = { reachable: true, status: 200, ok: true };
const httpDown = { reachable: false, status: null, ok: false };
const composeUp = { available: true, containers: ["abc", "def"], allContainers: ["abc", "def"] };
const composeEmpty = { available: true, containers: [], allContainers: [] };
const composeStopped = { available: true, containers: [], allContainers: ["abc", "def"] };

// planStart decision table
let plan = planStart({ webPort: false, backendPort: false, dbPort: false, webHttp: httpDown, backendHttp: httpDown, compose: composeEmpty });
check("cold start plans both services", plan.startBackend && plan.startWeb && !plan.blockers.length);

plan = planStart({ webPort: true, backendPort: true, dbPort: true, webHttp: httpOk, backendHttp: httpOk, compose: composeUp });
check("running env starts nothing", !plan.startBackend && !plan.startWeb && !plan.blockers.length && !plan.warnings.length);

plan = planStart({ webPort: false, backendPort: true, dbPort: false, webHttp: httpDown, backendHttp: httpOk, compose: composeEmpty });
check("foreign backend on 8000 warns and is not adopted", !plan.startBackend && plan.warnings.some((w) => w.includes("obcy proces")));

plan = planStart({ webPort: false, backendPort: true, dbPort: false, webHttp: httpDown, backendHttp: httpDown, compose: composeEmpty });
check("occupied backend port without HTTP is a blocker", plan.blockers.some((b) => b.includes("8000")));

plan = planStart({ webPort: false, backendPort: true, dbPort: false, webHttp: httpDown, backendHttp: httpDown, compose: composeStopped });
check("stale forward of own stopped compose is reclaimed by start", plan.startBackend && !plan.blockers.length);

plan = planStart({ webPort: true, backendPort: false, dbPort: false, webHttp: httpDown, backendHttp: httpDown, compose: composeEmpty });
check("occupied web port without app is a blocker", plan.blockers.some((b) => b.includes("3001")) && !plan.startWeb);

plan = planStart({ webPort: false, backendPort: false, dbPort: false, webHttp: httpDown, backendHttp: httpDown, compose: { available: false, containers: [] } });
check("missing podman blocks backend but not web", plan.blockers.some((b) => b.includes("podman")) && plan.startWeb);

// A foreign Next.js dev server on 3001 answers with a redirect, which is a
// status below 500, so liveness alone called the port healthy and start skipped
// the web server without a word. Identity decides now.
plan = planStart({ webPort: true, backendPort: true, dbPort: true, webHttp: { reachable: true, status: 307, ok: true }, webIsDrively: false, backendHttp: httpOk, compose: composeUp });
check(
  "foreign app answering on 3001 is a blocker, not a healthy web server",
  !plan.startWeb && plan.blockers.some((b) => b.includes("obcy serwer")),
  JSON.stringify(plan),
);

plan = planStart({ webPort: true, backendPort: true, dbPort: true, webHttp: httpOk, webIsDrively: true, backendHttp: httpOk, compose: composeUp });
check("our own web server on 3001 is not reported as foreign", !plan.startWeb && !plan.blockers.length, JSON.stringify(plan));

// A closed port has no identity to check, so it must never read as foreign.
plan = planStart({ webPort: false, backendPort: false, dbPort: false, webHttp: httpDown, webIsDrively: null, backendHttp: httpDown, compose: composeEmpty });
check("closed web port still plans a start", plan.startWeb && !plan.blockers.some((b) => b.includes("obcy serwer")));

// --backend-only: the QA session serves the production bundle on 3001 itself,
// so the web branch is skipped whole rather than merely not started.
plan = planStart({ webPort: false, backendPort: false, dbPort: false, webHttp: httpDown, webIsDrively: null, backendHttp: httpDown, compose: composeEmpty }, { backendOnly: true });
check("backend-only starts the backend and never the web server", plan.startBackend && !plan.startWeb, JSON.stringify(plan));

// Whatever holds 3001 is the next command's problem; blocking here would stop
// the backend from starting for a reason that has nothing to do with it.
plan = planStart({ webPort: true, backendPort: false, dbPort: false, webHttp: { reachable: true, status: 307, ok: true }, webIsDrively: false, backendHttp: httpDown, compose: composeEmpty }, { backendOnly: true });
check("backend-only ignores a foreign app on 3001", plan.startBackend && !plan.blockers.length, JSON.stringify(plan));

// A real backend conflict must still stop the start, flag or no flag.
plan = planStart({ webPort: false, backendPort: true, dbPort: false, webHttp: httpDown, webIsDrively: null, backendHttp: httpDown, compose: composeEmpty }, { backendOnly: true });
check("backend-only still reports a backend port conflict", plan.blockers.some((b) => b.includes("8000")), JSON.stringify(plan));

// state round-trip with atomic write
const root = mkdtempSync(path.join(tmpdir(), "drively-dev-env-"));
try {
  check("default state when file missing", readState(root).ownedWebPid === null);
  writeState({ ownedWebPid: 4242, ownedBackendCompose: true, startedAt: "2026-07-15T00:00:00Z" }, root);
  const state = readState(root);
  check("state round-trip", state.ownedWebPid === 4242 && state.ownedBackendCompose === true);
  check("no tmp file left behind", !existsSync(path.join(root, ".claude", "runtime", "dev-env", "state.json.tmp")));

  // log retention
  const logsDir = path.join(root, ".claude", "runtime", "dev-env", "logs");
  mkdirSync(logsDir, { recursive: true });
  writeFileSync(path.join(logsDir, "old.log"), "old");
  writeFileSync(path.join(logsDir, "fresh.log"), "fresh");
  const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
  utimesSync(path.join(logsDir, "old.log"), tenDaysAgo, tenDaysAgo);
  const removed = cleanupOldLogs(root);
  check("cleanup removes only stale logs", removed === 1 && existsSync(path.join(logsDir, "fresh.log")) && !existsSync(path.join(logsDir, "old.log")));
} finally {
  rmSync(root, { recursive: true, force: true });
}

// checkPort against a real ephemeral listener
const server = net.createServer();
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const openPort = server.address().port;
check("checkPort detects open port", await checkPort(openPort));
await new Promise((resolve) => server.close(resolve));
check("checkPort detects closed port", !(await checkPort(openPort)));
// Wymuszony TCP self-connect (localPort == port docelowy, brak listenera)
// nawiązuje połączenie na Windows; checkPort ma go raportować jako zamknięty.
check("checkPort rejects self-connect as closed", !(await checkPort(openPort, "127.0.0.1", 1500, { localPort: openPort, localAddress: "127.0.0.1" })));

if (failed) {
  console.error(`${failed} dev-env test(s) failed`);
  process.exit(1);
}
console.log("All dev-env tests passed");
