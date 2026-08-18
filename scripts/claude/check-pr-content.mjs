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

// The remote branch first, the local one only as a fallback. A local `main`
// that has not been pulled since the last merge puts commits into
// `main..HEAD` that the pull request does not introduce, and GitHub stamps
// every squash merge with a Co-authored-by trailer naming the human whose
// commits it squashed. Reading the local ref therefore rejected a clean
// branch for a trailer somebody else's merge carried, which is the opposite
// of what this check is for. Worktrees make the lag normal rather than rare:
// `main` is checked out somewhere else and does not move.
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

// A backlog-slice PR carries the metadata block (Backlog-status et al.) and must
// satisfy the full slice contract below. An infra / config / docs-tooling PR has
// no slice to record, so it only owes the universal no-AI-attribution rule,
// forcing it to invent a launch-2026 row and slice metadata would be noise. The
// `Backlog-status:` line is the discriminator: slice PRs always include it.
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
const slice = body.match(/^Slice:\s*(\d+)\/(\d+)\s*$/m);
if (!slice) errors.push("Slice must use an exact numeric n/total value");
else if (Number(slice[1]) < 1 || Number(slice[1]) > Number(slice[2])) {
  errors.push("Slice number must be between 1 and the exact total");
}

// The queue is the only carrier of progress that survives a merge: once a human
// merges the stack, its PRs leave `gh pr list --state open` and the train state
// goes empty. A slice that does not write its own status back to the queue is
// invisible to the next run, which then restarts it from slice 1.
const QUEUE = "docs/backlog/launch-2026.md";
if (!changed.includes(QUEUE)) {
  errors.push(`slice must record its status in ${QUEUE} (progress must survive the merge)`);
}

if (errors.length) fail(errors.join("; "), 2);
console.log("PR content policy OK");
