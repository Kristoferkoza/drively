#!/usr/bin/env node
import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HOOK = path.join(path.dirname(fileURLToPath(import.meta.url)), "branch-guard.mjs");

function repo(branch) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "branch-guard-"));
  const git = (...args) => execFileSync("git", args, { cwd: dir, stdio: "ignore" });
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  fs.writeFileSync(path.join(dir, ".gitignore"), ".claude/runtime/\n");
  git("add", "-A");
  git("commit", "-q", "-m", "seed");
  if (branch !== "main") git("switch", "-q", "-c", branch);
  return dir;
}

const run = (cwd, filePath, toolName = "Edit") =>
  spawnSync(process.execPath, [HOOK], { input: JSON.stringify({ tool_name: toolName, cwd, tool_input: { file_path: filePath } }), encoding: "utf8" });

test("refuses an edit to a tracked path on main, with the branch step as the fix", () => {
  const dir = repo("main");
  const result = run(dir, path.join(dir, "docs", "new", "page.md"));
  assert.equal(result.status, 2);
  assert.match(result.stderr, /git switch -c claude/);
});

test("lets the same edit through on a claude/* branch", () => {
  const dir = repo("claude/x");
  assert.equal(run(dir, path.join(dir, "CLAUDE.md")).status, 0);
});

test("lets ignored scratch and files outside the repository through on main", () => {
  const dir = repo("main");
  assert.equal(run(dir, path.join(dir, ".claude", "runtime", "notes.md")).status, 0);
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), "outside-"));
  assert.equal(run(dir, path.join(outside, "memory.md")).status, 0);
});

test("refuses any edit from a read-only agent, on any branch", () => {
  const dir = repo("claude/x");
  const input = { tool_name: "Edit", cwd: dir, agent_type: "pr-review-toolkit:code-simplifier", tool_input: { file_path: path.join(dir, "CLAUDE.md") } };
  const result = spawnSync(process.execPath, [HOOK], { input: JSON.stringify(input), encoding: "utf8" });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /read-only agent/);
});
