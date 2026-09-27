#!/usr/bin/env node
import fs from "node:fs";
import { spawnSync } from "node:child_process";

const args = process.argv.slice(2);
const value = (name) => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
};
const base = value("--base");
const bodyFile = value("--body-file");

function fail(message, code = 1) {
  console.error(`ERROR: ${message}`);
  process.exit(code);
}
function git(args) {
  const result = spawnSync("git", args, { encoding: "utf8" });
  if (result.status !== 0) fail(result.stderr.trim() || `git ${args.join(" ")} failed`);
  return result.stdout;
}
function resolves(ref) {
  return spawnSync("git", ["rev-parse", "--verify", `${ref}^{commit}`], {
    encoding: "utf8",
  }).status === 0;
}

if (!base || !bodyFile) fail("Usage: check-pr-content.mjs --base <pr_base> --body-file <path>");
if (!fs.existsSync(bodyFile)) fail(`PR body file does not exist: ${bodyFile}`);

// The remote base first: a local `main` not pulled since the last merge drags another
// squash's Co-authored-by trailer into `main..HEAD`, and worktrees make that lag normal.
const candidates = base.startsWith("origin/") ? [base] : [`origin/${base}`, base];
const resolvedBase = candidates.find(resolves);
if (!resolvedBase) fail(`Cannot resolve PR base: ${base}`);

const body = fs.readFileSync(bodyFile, "utf8");
const commits = git(["log", `${resolvedBase}..HEAD`, "--format=%B%x00"]);
const changed = git(["diff", "--name-only", `${resolvedBase}...HEAD`])
  .split(/\r?\n/)
  .map((line) => line.trim().replace(/\\/g, "/"))
  .filter(Boolean);
const errors = [];

if (/co-authored-by\s*:/i.test(commits)) errors.push("commit contains Co-Authored-By");
if (/co-authored-by\s*:/i.test(body)) errors.push("PR body contains Co-Authored-By");

// A slice PR carries the metadata block and owes the full contract below; an infra or tooling
// PR owes only the no-attribution rule. The `Backlog-status:` line tells them apart.
const isSlicePr = /^Backlog-status:\s*\S/m.test(body);
if (!isSlicePr) {
  if (errors.length) fail(errors.join("; "), 2);
  console.log("PR content policy OK (infra PR, no Backlog-status metadata, slice checks skipped)");
  process.exit(0);
}

for (const heading of ["Cel", "Zakres zmian", "Testy", "Dowody weryfikacji", "Ryzyka i ograniczenia"]) {
  if (!new RegExp(`^##\\s+${heading}\\s*$`, "mi").test(body)) {
    errors.push(`missing Polish heading: ## ${heading}`);
  }
}
for (const key of ["Stack-ID", "Base-branch", "Depends-on", "Backlog-status", "Next-slice", "Verification", "Subagents-used"]) {
  if (!new RegExp(`^${key}:\\s*\\S`, "m").test(body)) errors.push(`missing metadata: ${key}`);
}
const metadataValue = (key) => body.match(new RegExp(`^${key}:\\s*(.+?)\\s*$`, "m"))?.[1];
const backlogStatus = metadataValue("Backlog-status");
const nextSlice = metadataValue("Next-slice");
const verification = metadataValue("Verification");
if (!["in-progress", "complete", "blocked"].includes(backlogStatus)) {
  errors.push("Backlog-status must be in-progress, complete, or blocked");
}
if (!["passed", "blocked", "failed"].includes(verification)) {
  errors.push("Verification must be passed, blocked, or failed");
}
if (backlogStatus === "complete"
    && (verification !== "passed" || String(nextSlice).toLowerCase() !== "none")) {
  errors.push("complete backlog requires Verification: passed and Next-slice: none");
}
if (backlogStatus === "in-progress"
    && (verification !== "passed" || String(nextSlice).toLowerCase() === "none")) {
  errors.push("in-progress backlog requires passed verification and a concrete next slice");
}
if (backlogStatus === "blocked"
    && (verification === "passed" || String(nextSlice).toLowerCase() === "none")) {
  errors.push("blocked backlog requires blocked/failed verification and a concrete next slice");
}
// No `Slice:` line: a row is delivered whole.

// The queue is the only progress record that survives a merge,
// so a slice PR must touch it.
const QUEUE = "docs/backlog/zadania.md";
if (!changed.includes(QUEUE)) {
  errors.push(`slice must record its status in ${QUEUE} (progress must survive the merge)`);
}

if (errors.length) fail(errors.join("; "), 2);
console.log("PR content policy OK");
