#!/usr/bin/env node
import { mkdtempSync, rmSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { appendEvent, createRun, finishRun, listRuns, newRunId, pruneRuns, runDir, writeRunFile } from "./night-runs.mjs";

let failed = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed += 1;
}

const root = mkdtempSync(path.join(tmpdir(), "drively-night-runs-"));
try {
  const runId = newRunId(() => new Date("2026-07-15T22:00:00Z"));
  check("run id format", /^run-2026-07-15T22-00-00-000Z-\d+$/.test(runId), runId);
  check("invalid run id rejected", (() => { try { runDir(root, "../../etc"); return false; } catch { return true; } })());

  createRun({ root, runId, meta: { target: 20, apiToken: "ghp_AbCdEf0123456789AbCdEf0123456789AbCd" } });
  const manifest = JSON.parse(readFileSync(path.join(runDir(root, runId), "manifest.json"), "utf8"));
  check("manifest created with status running", manifest.status === "running" && manifest.target === 20);
  check("manifest is sanitized", !JSON.stringify(manifest).includes("ghp_AbCdEf"));

  appendEvent({ root, runId, type: "session-start", payload: { capacity: 5, secretNote: "Authorization: Bearer tajny-token-xyz" } });
  appendEvent({ root, runId, type: "session-result", payload: { status: "complete" } });
  const events = readFileSync(path.join(runDir(root, runId), "events.jsonl"), "utf8").trim().split("\n");
  check("two events appended", events.length === 2);
  check("events are sanitized", !events[0].includes("tajny-token-xyz") && events[0].includes("[REDACTED]"));

  const written = writeRunFile({ root, runId, name: "stdout.txt", content: "ok line\npassword=sekret123\n" });
  check("run file sanitized", readFileSync(written, "utf8").includes("password=[REDACTED]"));
  check("run file name validated", (() => { try { writeRunFile({ root, runId, name: "../x", content: "" }); return false; } catch { return true; } })());

  finishRun({ root, runId, status: "completed", summary: { prsCreated: 3, exitCode: 0 } });
  const finished = JSON.parse(readFileSync(path.join(runDir(root, runId), "manifest.json"), "utf8"));
  check("finish preserves start and adds summary", finished.startedAt && finished.status === "completed" && finished.prsCreated === 3);

  // retention: create old runs and prune
  for (let index = 0; index < 3; index += 1) {
    const oldId = `run-2026-01-0${index + 1}T00-00-00-000Z-1`;
    createRun({ root, runId: oldId, clock: () => new Date(`2026-01-0${index + 1}T00:00:00Z`) });
    finishRun({ root, runId: oldId, status: "completed", clock: () => new Date(`2026-01-0${index + 1}T01:00:00Z`) });
  }
  const runningId = "run-2026-01-04T00-00-00-000Z-1";
  createRun({ root, runId: runningId, clock: () => new Date("2026-01-04T00:00:00Z") });

  const removed = pruneRuns(root, { keep: 1, maxAgeMs: 30 * 24 * 60 * 60 * 1000, now: Date.parse("2026-07-15T00:00:00Z") });
  check("old completed runs pruned", removed.length === 3, JSON.stringify(removed));
  check("running run is never pruned", existsSync(runDir(root, runningId)));
  check("fresh run survives keep window", existsSync(runDir(root, runId)));

  const list = listRuns(root);
  check("listRuns returns remaining runs", list.length === 2);
} finally {
  rmSync(root, { recursive: true, force: true });
}

if (failed) {
  console.error(`${failed} night-runs test(s) failed`);
  process.exit(1);
}
console.log("All night-runs tests passed");
