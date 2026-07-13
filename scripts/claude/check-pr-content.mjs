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

const candidates = base.startsWith("origin/") ? [base] : [base, `origin/${base}`];
const resolvedBase = candidates.find(resolves);
if (!resolvedBase) fail(`Cannot resolve PR base: ${base}`);

const body = fs.readFileSync(bodyFile, "utf8");
const commits = git(["log", `${resolvedBase}..HEAD`, "--format=%B%x00"]);
const errors = [];

if (/co-authored-by\s*:/i.test(commits)) errors.push("commit contains Co-Authored-By");
if (/co-authored-by\s*:/i.test(body)) errors.push("PR body contains Co-Authored-By");

for (const heading of ["Cel", "Zakres zmian", "Testy", "Dowody weryfikacji", "Ryzyka i ograniczenia"]) {
  if (!new RegExp(`^##\\s+${heading}\\s*$`, "mi").test(body)) {
    errors.push(`missing Polish heading: ## ${heading}`);
  }
}
for (const key of ["Stack-ID", "Base-branch", "Depends-on", "Backlog-status", "Next-slice", "Verification", "Changed-lines", "Recovery-attempt", "Subagents-used"]) {
  if (!new RegExp(`^${key}:\\s*\\S`, "m").test(body)) errors.push(`missing metadata: ${key}`);
}
const slice = body.match(/^Slice:\s*(\d+)\/(\d+)\s*$/m);
if (!slice) errors.push("Slice must use an exact numeric n/total value");
else if (Number(slice[1]) < 1 || Number(slice[1]) > Number(slice[2])) {
  errors.push("Slice number must be between 1 and the exact total");
}

if (errors.length) fail(errors.join("; "), 2);
console.log("PR content policy OK");
