#!/usr/bin/env node
// Runtime journal for night-loop runs: .claude/runtime/runs/<run-id>/ holds
// manifest.json and events.jsonl (both sanitized, atomically written).
//
// CLI: node scripts/claude/night-runs.mjs list | show <run-id> | prune
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sanitizeText, sanitizeValue } from "./sanitize-secrets.mjs";

export const RUNS_DIR = path.join(".claude", "runtime", "runs");
const KEEP_RUNS = 20;
const MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;

export function newRunId(clock = () => new Date()) {
  return `run-${clock().toISOString().replace(/[:.]/g, "-")}-${process.pid}`;
}

export function runDir(root, runId) {
  if (!/^run-[A-Za-z0-9-]+$/.test(runId)) throw new Error(`invalid run id: ${runId}`);
  return path.join(root, RUNS_DIR, runId);
}

function writeAtomic(target, data) {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const temporary = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temporary, data);
  fs.renameSync(temporary, target);
}

export function createRun({ root, runId, meta = {}, clock = () => new Date() }) {
  const manifest = {
    runId,
    startedAt: clock().toISOString(),
    status: "running",
    ...sanitizeValue(meta),
  };
  writeAtomic(path.join(runDir(root, runId), "manifest.json"), JSON.stringify(manifest, null, 2));
  return manifest;
}

export function appendEvent({ root, runId, type, payload = {}, clock = () => new Date() }) {
  const line = JSON.stringify(sanitizeValue({ at: clock().toISOString(), type, ...payload }));
  const target = path.join(runDir(root, runId), "events.jsonl");
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.appendFileSync(target, `${line}\n`);
}

export function finishRun({ root, runId, status, summary = {}, clock = () => new Date() }) {
  const manifestPath = path.join(runDir(root, runId), "manifest.json");
  let manifest = {};
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  } catch { /* keep empty */ }
  const updated = {
    ...manifest,
    runId,
    status,
    finishedAt: clock().toISOString(),
    ...sanitizeValue(summary),
  };
  writeAtomic(manifestPath, JSON.stringify(updated, null, 2));
  return updated;
}

export function writeRunFile({ root, runId, name, content }) {
  if (!/^[A-Za-z0-9._-]+$/.test(name)) throw new Error(`invalid run file name: ${name}`);
  const target = path.join(runDir(root, runId), name);
  writeAtomic(target, sanitizeText(content));
  return target;
}

export function listRuns(root) {
  const base = path.join(root, RUNS_DIR);
  if (!fs.existsSync(base)) return [];
  return fs.readdirSync(base)
    .filter((entry) => entry.startsWith("run-"))
    .sort()
    .map((entry) => {
      let manifest = null;
      try {
        manifest = JSON.parse(fs.readFileSync(path.join(base, entry, "manifest.json"), "utf8"));
      } catch { /* corrupt or missing */ }
      return { runId: entry, manifest };
    });
}

export function pruneRuns(root, { keep = KEEP_RUNS, maxAgeMs = MAX_AGE_MS, now = Date.now() } = {}) {
  const runs = listRuns(root);
  const removed = [];
  const excess = runs.slice(0, Math.max(0, runs.length - keep));
  for (const { runId, manifest } of runs) {
    const startedAt = Date.parse(manifest?.startedAt ?? "");
    const tooOld = Number.isFinite(startedAt) && now - startedAt > maxAgeMs;
    const isExcess = excess.some((entry) => entry.runId === runId);
    const running = manifest?.status === "running";
    if ((tooOld || isExcess) && !running) {
      fs.rmSync(runDir(root, runId), { recursive: true });
      removed.push(runId);
    }
  }
  return removed;
}

function main() {
  const [command, argument] = process.argv.slice(2);
  const root = process.cwd();
  switch (command) {
    case "list": {
      const runs = listRuns(root);
      if (!runs.length) return console.log("Brak zapisanych runów.");
      for (const { runId, manifest } of runs.slice(-15)) {
        console.log(`${runId}  ${manifest?.status ?? "?"}  start=${manifest?.startedAt ?? "?"}  prs=${manifest?.prsCreated ?? "-"}  exit=${manifest?.exitCode ?? "-"}`);
      }
      return undefined;
    }
    case "show": {
      if (!argument) throw new Error("Usage: night-runs.mjs show <run-id>");
      const dir = runDir(root, argument);
      console.log(fs.readFileSync(path.join(dir, "manifest.json"), "utf8"));
      const events = path.join(dir, "events.jsonl");
      if (fs.existsSync(events)) console.log(fs.readFileSync(events, "utf8"));
      return undefined;
    }
    case "prune": {
      const removed = pruneRuns(root);
      console.log(`Usunięto ${removed.length} starych runów: ${removed.join(", ") || "brak"}`);
      return undefined;
    }
    default:
      console.log("Usage: node scripts/claude/night-runs.mjs <list|show <run-id>|prune>");
      process.exitCode = command ? 1 : 0;
      return undefined;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exitCode = 1;
  }
}
