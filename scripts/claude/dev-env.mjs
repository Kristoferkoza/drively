#!/usr/bin/env node
// Deterministic local environment for browser QA: detects running services,
// starts only what is missing, waits for readiness, records the PIDs it owns
// and stops only those. Never resets data, never reads .env contents.
//
// Commands: start [--backend-only] | status | health | stop | cleanup | diagnose
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { sanitizeText } from "./sanitize-secrets.mjs";

export const WEB_PORT = 3001;
const BACKEND_PORT = 8000;
const DB_PORT = 5432;
const WEB_URL = `http://127.0.0.1:${WEB_PORT}/`;
// "Something answers on 3001" is not the same claim as "our app is on 3001".
// Any other Next.js dev server on the machine answers too, and its redirect is
// an HTTP status below 500, so the plain reachability probe called it healthy.
// The web manifest is the cheapest response only this app produces.
const WEB_IDENTITY_URL = `http://127.0.0.1:${WEB_PORT}/manifest.json`;
const WEB_IDENTITY_NAME = "Drively";
const BACKEND_URL = `http://127.0.0.1:${BACKEND_PORT}/api/schema/`;
const COMPOSE_ARGS = ["compose", "--project-directory", "apps/backend", "-f", "apps/backend/docker-compose.yml"];
export const RUNTIME_DIR = path.join(".claude", "runtime", "dev-env");
const STATE_FILE = path.join(RUNTIME_DIR, "state.json");
const WEB_READY_TIMEOUT_MS = 180000;
const BACKEND_READY_TIMEOUT_MS = 120000;
const LOG_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;

export function checkPort(port, host = "127.0.0.1", timeoutMs = 1500, connectOptions = {}) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host, ...connectOptions });
    const done = (open) => { socket.destroy(); resolve(open); };
    // TCP simultaneous open: with sequential ephemeral port allocation a Windows
    // connect can connect to itself on a port with no listener (local == remote).
    // Such a port is closed, not open.
    socket.on("connect", () => done(!(socket.localPort === socket.remotePort && socket.localAddress === socket.remoteAddress)));
    socket.on("error", () => done(false));
    socket.setTimeout(timeoutMs, () => done(false));
  });
}

async function checkHttp(url, timeoutMs = 5000) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), redirect: "manual" });
    return { reachable: true, status: response.status, ok: response.status < 500 };
  } catch (error) {
    return { reachable: false, status: null, ok: false, detail: error?.cause?.code ?? error?.name ?? String(error) };
  }
}

export function readState(root = process.cwd()) {
  try {
    return JSON.parse(fs.readFileSync(path.join(root, STATE_FILE), "utf8"));
  } catch {
    return { ownedWebPid: null, ownedBackendCompose: false, startedAt: null };
  }
}

export function writeState(state, root = process.cwd()) {
  const target = path.join(root, STATE_FILE);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const temporary = `${target}.tmp`;
  fs.writeFileSync(temporary, JSON.stringify(state, null, 2));
  fs.renameSync(temporary, target);
}

function composePs(root) {
  const running = spawnSync("podman", [...COMPOSE_ARGS, "ps", "--quiet"], { cwd: root, encoding: "utf8" });
  if (running.status !== 0) return { available: false, containers: [], allContainers: [] };
  const all = spawnSync("podman", [...COMPOSE_ARGS, "ps", "--all", "--quiet"], { cwd: root, encoding: "utf8" });
  const parse = (result) => (result.stdout ?? "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  return { available: true, containers: parse(running), allContainers: all.status === 0 ? parse(all) : [] };
}

async function checkWebIdentity() {
  try {
    const response = await fetch(WEB_IDENTITY_URL, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) return false;
    const manifest = await response.json();
    return manifest?.name === WEB_IDENTITY_NAME;
  } catch {
    return false;
  }
}

async function probeAll(root = process.cwd()) {
  const [webPort, backendPort, dbPort] = await Promise.all([checkPort(WEB_PORT), checkPort(BACKEND_PORT), checkPort(DB_PORT)]);
  const [webHttp, backendHttp] = await Promise.all([
    webPort ? checkHttp(WEB_URL) : { reachable: false, ok: false },
    backendPort ? checkHttp(BACKEND_URL) : { reachable: false, ok: false },
  ]);
  // `null` when nothing answers, so a closed port is never reported as foreign.
  const webIsDrively = webPort ? await checkWebIdentity() : null;
  const compose = composePs(root);
  return { webPort, backendPort, dbPort, webHttp, webIsDrively, backendHttp, compose };
}

// Pure decision: what still needs to be started and which risks exist.
//
// `backendOnly` is for the exploratory QA session, which serves the production
// bundle on 3001 itself (`web-e2e.mjs --serve-only`) because the dev server on
// the reference machine renders without hydrating. The web branch is skipped
// whole: a busy 3001 must not block the backend from starting, since whatever
// holds that port is the next command's problem, not this one's.
export function planStart(probe, { backendOnly = false } = {}) {
  const plan = { startBackend: false, startWeb: false, blockers: [], warnings: [] };
  if (probe.backendHttp.ok) {
    if (!probe.compose.containers.length) {
      plan.warnings.push(`port ${BACKEND_PORT} answers, but compose 'drively-backend' has no containers, probably a foreign process (e.g. an old container from before the monorepo). Not adopting it and not stopping it.`);
    }
  } else if (probe.backendPort && !(probe.compose.allContainers ?? []).length) {
    plan.blockers.push(`port ${BACKEND_PORT} is taken, but the backend does not answer correctly at ${BACKEND_URL}; a port conflict to resolve by hand (dev-env diagnose).`);
  } else if (!probe.compose.available) {
    plan.blockers.push("podman compose is unavailable, the backend cannot start.");
  } else {
    plan.startBackend = true;
  }
  // A foreign Next.js dev server answers with a redirect, which is a status
  // below 500, so the reachability probe alone reported the port as healthy and
  // start silently skipped the web server. Identity has to decide, not liveness.
  if (backendOnly) return plan;
  if (probe.webIsDrively === false) {
    plan.blockers.push(`port ${WEB_PORT} answers, but ${WEB_IDENTITY_URL} does not return the "${WEB_IDENTITY_NAME}" app: a foreign server holds the port. Not adopting it and not stopping it.`);
  } else if (!probe.webHttp.ok) {
    if (probe.webPort) plan.blockers.push(`port ${WEB_PORT} is taken by a process that does not answer over HTTP: port conflict.`);
    else plan.startWeb = true;
  }
  return plan;
}

function logPath(name, root) {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const dir = path.join(root, RUNTIME_DIR, "logs");
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, `${name}-${stamp}.log`);
}

async function waitFor(label, predicate, timeoutMs, log) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (await predicate()) return true;
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  log(`TIMEOUT: ${label} did not become ready within ${timeoutMs} ms`);
  return false;
}

async function startBackend(root, log) {
  if (!fs.existsSync(path.join(root, "apps", "backend", ".env"))) {
    log("BLOCKER: apps/backend/.env does not exist (compose needs env_file); create it from apps/backend/.env.example. This script does not read the file's contents.");
    return false;
  }
  const backendLog = logPath("backend-compose", root);
  log(`Starting the backend through podman compose (log: ${backendLog})`);
  const result = spawnSync("podman", [...COMPOSE_ARGS, "up", "-d"], { cwd: root, encoding: "utf8" });
  // Compose echoes the env it resolved; redact before anything lands on disk.
  fs.writeFileSync(backendLog, sanitizeText(`${result.stdout ?? ""}\n${result.stderr ?? ""}`));
  if (result.status !== 0) {
    log(`BLOCKER: podman compose up exited with code ${result.status}; details in ${backendLog}`);
    return false;
  }
  return waitFor("backend", async () => (await checkHttp(BACKEND_URL)).ok, BACKEND_READY_TIMEOUT_MS, log);
}

async function startWeb(root, log) {
  const webLog = logPath("web-dev", root);
  log(`Starting the web dev server (log: ${webLog})`);
  // ponytail: the dev server writes straight to the descriptor, so its log does
  // not pass through sanitizeText the way the backend log does. Next dev prints
  // no secrets, but if it starts to, a pipe + transform goes here.
  const out = fs.openSync(webLog, "a");
  const child = spawn("pnpm", ["nx", "serve", "web"], {
    cwd: root,
    detached: true,
    shell: process.platform === "win32",
    stdio: ["ignore", out, out],
  });
  child.unref();
  const state = readState(root);
  writeState({ ...state, ownedWebPid: child.pid, ownedWebLog: webLog, startedAt: new Date().toISOString() }, root);
  return waitFor("web", async () => (await checkHttp(WEB_URL)).ok, WEB_READY_TIMEOUT_MS, log);
}

export function stopOwnedWeb(root, log) {
  const state = readState(root);
  if (!state.ownedWebPid) {
    log("Web: this run did not start the dev server, stopping nothing.");
    return true;
  }
  // ponytail: PID-reuse window between the read and the kill; the PID comes from
  // our own state.json and dev-server processes live long, so the risk is negligible.
  log(`Stopping our own web dev server (PID ${state.ownedWebPid})`);
  const result = process.platform === "win32"
    ? spawnSync("taskkill", ["/PID", String(state.ownedWebPid), "/T", "/F"], { encoding: "utf8" })
    : spawnSync("kill", ["--", String(-state.ownedWebPid)], { encoding: "utf8" });
  if (result.status !== 0) log(`WARN: could not stop PID ${state.ownedWebPid}: ${(result.stderr || result.stdout || "").trim()}`);
  writeState({ ...state, ownedWebPid: null, ownedWebLog: null }, root);
  return true;
}

function stopOwnedBackend(root, log) {
  const state = readState(root);
  if (!state.ownedBackendCompose) {
    log("Backend: compose was not started by dev-env, stopping nothing.");
    return true;
  }
  log("Stopping the compose containers started by dev-env (podman compose stop, volumes kept).");
  const result = spawnSync("podman", [...COMPOSE_ARGS, "stop"], { cwd: root, encoding: "utf8" });
  if (result.status !== 0) log(`WARN: podman compose stop exited with code ${result.status}`);
  writeState({ ...state, ownedBackendCompose: false }, root);
  return true;
}

export function cleanupOldLogs(root = process.cwd(), now = Date.now()) {
  const dir = path.join(root, RUNTIME_DIR, "logs");
  if (!fs.existsSync(dir)) return 0;
  let removed = 0;
  for (const file of fs.readdirSync(dir)) {
    const target = path.join(dir, file);
    try {
      if (now - fs.statSync(target).mtimeMs > LOG_RETENTION_MS) {
        fs.rmSync(target);
        removed += 1;
      }
    } catch { /* file vanished */ }
  }
  return removed;
}

function formatStatus(probe, state) {
  return [
    `web:      port ${WEB_PORT} ${probe.webPort ? "OPEN" : "closed"}; HTTP ${probe.webHttp.status ?? "-"} ${probe.webHttp.ok ? "OK" : "not ready"}${probe.webIsDrively === false ? " (FOREIGN APP, not Drively)" : ""}${state.ownedWebPid ? ` (own PID ${state.ownedWebPid})` : ""}`,
    `backend:  port ${BACKEND_PORT} ${probe.backendPort ? "OPEN" : "closed"}; HTTP ${probe.backendHttp.status ?? "-"} ${probe.backendHttp.ok ? "OK" : "not ready"}`,
    `postgres: port ${DB_PORT} ${probe.dbPort ? "OPEN" : "closed"}`,
    `compose:  ${probe.compose.available ? `${probe.compose.containers.length} container(s)` : "podman unavailable"}`,
  ].join("\n");
}

async function diagnose(root, log) {
  const probe = await probeAll(root);
  log(formatStatus(probe, readState(root)));
  const plan = planStart(probe);
  for (const warning of plan.warnings) log(`WARN: ${warning}`);
  for (const blocker of plan.blockers) log(`BLOCKER: ${blocker}`);
  if (probe.backendPort && !probe.compose.containers.length) {
    log("HINT: check the foreign process on port 8000: PowerShell → Get-NetTCPConnection -LocalPort 8000 | Select-Object OwningProcess; podman ps --all (old containers from before the monorepo).");
  }
  if (probe.webIsDrively === false) {
    log(`HINT: find what holds port ${WEB_PORT}: PowerShell → Get-CimInstance Win32_Process -Filter "ProcessId = (Get-NetTCPConnection -LocalPort ${WEB_PORT} -State Listen).OwningProcess" | Select-Object ProcessId,CommandLine. Usually the dev server of another project; stop it in its own terminal.`);
  }
  if (!fs.existsSync(path.join(root, "node_modules"))) log("BLOCKER: node_modules missing, run pnpm install (needs a human's approval).");
  if (!fs.existsSync(path.join(root, "apps", "backend", ".env"))) log("WARN: apps/backend/.env missing, the backend will not start; create it from .env.example (this script does not read the contents).");
  return plan.blockers.length === 0;
}

async function main() {
  const command = process.argv[2];
  const root = process.cwd();
  const log = (message) => console.log(message);

  switch (command) {
    case "status": {
      const probe = await probeAll(root);
      console.log(formatStatus(probe, readState(root)));
      return;
    }
    case "health": {
      const probe = await probeAll(root);
      console.log(formatStatus(probe, readState(root)));
      const healthy = probe.webHttp.ok && probe.backendHttp.ok;
      console.log(healthy ? "HEALTH: OK" : "HEALTH: NOT READY");
      if (!healthy) process.exitCode = 1;
      return;
    }
    case "diagnose": {
      if (!(await diagnose(root, log))) process.exitCode = 1;
      return;
    }
    case "start": {
      let ok = true;
      const backendOnly = process.argv.includes("--backend-only");
      try {
        const probe = await probeAll(root);
        const plan = planStart(probe, { backendOnly });
        for (const warning of plan.warnings) log(`WARN: ${warning}`);
        if (plan.blockers.length) {
          for (const blocker of plan.blockers) log(`BLOCKER: ${blocker}`);
          ok = false;
          return;
        }
        if (plan.startBackend) {
          const state = readState(root);
          writeState({ ...state, ownedBackendCompose: true }, root);
          ok = (await startBackend(root, log)) && ok;
        } else log("Backend already running, skipping start.");
        if (backendOnly) log(`Skipping web (--backend-only): port ${WEB_PORT} stays free for web-e2e.mjs --serve-only.`);
        else if (plan.startWeb) ok = (await startWeb(root, log)) && ok;
        else log("Web already running, skipping start.");
      } finally {
        const probe = await probeAll(root);
        log(formatStatus(probe, readState(root)));
        if (!ok) {
          log("Start failed, stopping only the processes dev-env started.");
          stopOwnedWeb(root, log);
          stopOwnedBackend(root, log);
          process.exitCode = 1;
        } else {
          log("DEV_ENV_READY");
        }
      }
      return;
    }
    case "stop": {
      stopOwnedWeb(root, log);
      stopOwnedBackend(root, log);
      return;
    }
    case "cleanup": {
      const removed = cleanupOldLogs(root);
      log(`Removed ${removed} old logs from ${path.join(RUNTIME_DIR, "logs")}.`);
      return;
    }
    default:
      console.log("Usage: node scripts/claude/dev-env.mjs <start [--backend-only]|status|health|stop|cleanup|diagnose>");
      process.exitCode = command ? 1 : 0;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
