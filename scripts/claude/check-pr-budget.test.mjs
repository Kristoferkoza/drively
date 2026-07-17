#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const script = path.join(path.dirname(fileURLToPath(import.meta.url)), "check-pr-budget.mjs");
const repo = fs.mkdtempSync(path.join(os.tmpdir(), "drively-pr-budget-"));
const run = (command, args, options = {}) => spawnSync(command, args, { cwd: repo, encoding: "utf8", ...options });
let failed = 0;

function check(name, condition, detail) {
  console.log(`${condition ? "PASS" : "FAIL"} ${name}${condition ? "" : `: ${detail}`}`);
  if (!condition) failed += 1;
}

try {
  run("git", ["init", "-q", "-b", "main"]);
  run("git", ["config", "user.name", "Budget Test"]);
  run("git", ["config", "user.email", "budget@example.invalid"]);
  fs.mkdirSync(path.join(repo, ".claude"));
  fs.mkdirSync(path.join(repo, "generated"));
  fs.writeFileSync(path.join(repo, ".claude/pr-budget.json"), JSON.stringify({ limit: 400, renameOnlyLimit: 800, generatedPaths: ["generated/**"] }));
  fs.writeFileSync(path.join(repo, "source.txt"), "one\n");
  run("git", ["add", "."]);
  run("git", ["commit", "-qm", "base"]);
  run("git", ["switch", "-qc", "claude/test"]);
  fs.writeFileSync(path.join(repo, "source.txt"), "one\ntwo\nthree\n");
  fs.writeFileSync(path.join(repo, "generated/output.txt"), "a\nb\nc\nd\n");
  run("git", ["add", "."]);
  run("git", ["commit", "-qm", "change"]);

  const pass = run(process.execPath, [script, "--base", "main", "--json"]);
  const report = JSON.parse(pass.stdout);
  check("uses configured 400-line limit", pass.status === 0 && report.limit === 400, pass.stderr || pass.stdout);
  check("counts source changes", pass.status === 0 && report.changedLines === 2, pass.stderr || pass.stdout);
  check("ignores configured generated path", report.ignoredGeneratedLines === 4, pass.stdout);

  const over = run(process.execPath, [script, "--base", "main", "--limit", "1"]);
  check("fails above limit", over.status === 2, over.stderr || over.stdout);

  // --rename-only buys a higher ceiling only for a net-zero diff. This branch grows
  // source.txt by two lines, so the flag must be refused rather than silently applied.
  const growing = run(process.execPath, [script, "--base", "main", "--rename-only"]);
  check(
    "refuses --rename-only for a diff that adds lines",
    growing.status === 2 && growing.stderr.includes("net-zero"),
    growing.stderr || growing.stdout,
  );

  run("git", ["switch", "-q", "main"]);
  run("git", ["switch", "-qc", "claude/rename"]);
  fs.writeFileSync(path.join(repo, "source.txt"), "uno\n");
  run("git", ["add", "."]);
  run("git", ["commit", "-qm", "rename"]);

  const renamed = run(process.execPath, [script, "--base", "main", "--rename-only", "--json"]);
  const renameReport = JSON.parse(renamed.stdout);
  check("raises the limit for a net-zero rename", renamed.status === 0 && renameReport.limit === 800, renamed.stderr || renamed.stdout);
  check("reports a net-zero diff as net 0", renameReport.netLines === 0, renamed.stdout);
  check("keeps the standard limit without the flag", JSON.parse(run(process.execPath, [script, "--base", "main", "--json"]).stdout).limit === 400, "flagless run must stay at 400");

  const renameOverCeiling = run(process.execPath, [script, "--base", "main", "--rename-only", "--limit", "1"]);
  check("still fails a net-zero rename above its ceiling", renameOverCeiling.status === 2, renameOverCeiling.stderr || renameOverCeiling.stdout);

  fs.appendFileSync(path.join(repo, "source.txt"), "dirty\n");
  const dirty = run(process.execPath, [script, "--base", "main"]);
  check("refuses dirty worktree", dirty.status === 1 && dirty.stderr.includes("Working tree is dirty"), dirty.stderr || dirty.stdout);
} finally {
  fs.rmSync(repo, { recursive: true, force: true });
}

if (failed) process.exit(1);
