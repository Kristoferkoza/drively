#!/usr/bin/env node
import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HOOK = path.join(path.dirname(fileURLToPath(import.meta.url)), "checkpoint-work.mjs");

function repo(branch) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "checkpoint-"));
  const git = (...args) => execFileSync("git", args, { cwd: dir, stdio: "ignore" });
  git("init", "-q", "-b", "main");
  git("config", "user.email", "test@example.com");
  git("config", "user.name", "Test");
  fs.writeFileSync(path.join(dir, "seed.txt"), "seed\n");
  git("add", "-A");
  git("commit", "-q", "-m", "seed");
  if (branch !== "main") git("checkout", "-q", "-b", branch);
  return dir;
}

function edit(dir, name, content, toolName = "Edit") {
  const file = path.join(dir, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return runHook(dir, toolName, { file_path: file });
}

function runHook(dir, toolName, toolInput) {
  return spawnSync(process.execPath, [HOOK], {
    input: JSON.stringify({ tool_name: toolName, cwd: dir, tool_input: toolInput }),
    encoding: "utf8",
  });
}

const read = (dir, ...args) => execFileSync("git", args, { cwd: dir, encoding: "utf8" }).trim();
const commitCount = (dir) => Number(read(dir, "rev-list", "--count", "HEAD"));

test("commits the edited file on a claude/* branch", () => {
  const dir = repo("claude/l26-life-01/02-transitions");
  const result = edit(dir, "migrations/0056_audit.py", "x = 1\n");
  assert.equal(result.status, 0);
  assert.equal(commitCount(dir), 2);
  assert.ok(read(dir, "ls-files").includes("migrations/0056_audit.py"), "a new, untracked file is committed too");
  assert.match(result.stdout, /Auto-checkpoint/);
});

test("never commits outside a claude/* branch", () => {
  const dir = repo("main");
  edit(dir, "human.py", "a person's own work\n");
  assert.equal(commitCount(dir), 1);
  assert.ok(read(dir, "status", "--porcelain"));
});

test("ignores tools that do not edit, and edits without a path", () => {
  const dir = repo("claude/x/01-y");
  fs.writeFileSync(path.join(dir, "new.py"), "x = 1\n");
  runHook(dir, "Bash", { command: "echo" });
  runHook(dir, "Edit", {});
  assert.equal(commitCount(dir), 1);
});

test("does not fail outside a git repository", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nogit-"));
  assert.equal(edit(dir, "a.txt", "x\n").status, 0);
});

test("an edit that changed nothing does not create a commit", () => {
  const dir = repo("claude/x/01-y");
  runHook(dir, "Edit", { file_path: path.join(dir, "seed.txt") });
  assert.equal(commitCount(dir), 1);
});

test("folds consecutive edits into one checkpoint", () => {
  const dir = repo("claude/x/01-y");
  for (const name of ["a.py", "b.py", "c.py"]) edit(dir, name, `${name}\n`);
  assert.equal(commitCount(dir), 2, "three edits are still one checkpoint commit");
  const tracked = read(dir, "ls-files");
  for (const name of ["a.py", "b.py", "c.py"]) assert.ok(tracked.includes(name), `${name} belongs in the checkpoint`);
});

test("leaves out whatever else sits in the index", () => {
  // The recorded failure: a parallel session's staged work was swept into this one's commit.
  const dir = repo("claude/x/01-y");
  fs.writeFileSync(path.join(dir, "theirs.py"), "staged by someone else\n");
  execFileSync("git", ["add", "theirs.py"], { cwd: dir });
  fs.writeFileSync(path.join(dir, "artifact.png"), "untracked\n");

  edit(dir, "mine.py", "x = 1\n");

  assert.deepEqual(read(dir, "show", "--name-only", "--format=", "HEAD").split("\n"), ["mine.py"]);
  assert.match(read(dir, "status", "--porcelain"), /^A {2}theirs\.py/m, "the foreign file stays staged, uncommitted");
});

test("commits a notebook edited through NotebookEdit", () => {
  const dir = repo("claude/x/01-y");
  const notebook = path.join(dir, "n.ipynb");
  fs.writeFileSync(notebook, "{}\n");
  fs.writeFileSync(path.join(dir, "other.py"), "x\n");
  runHook(dir, "NotebookEdit", { notebook_path: notebook });
  assert.deepEqual(read(dir, "show", "--name-only", "--format=", "HEAD").split("\n"), ["n.ipynb"]);
});

test("never amends a checkpoint the remote already holds, with or without an upstream", () => {
  for (const pushArgs of [["-u", "origin", "claude/x/01-y"], ["origin", "claude/x/01-y"]]) {
    const origin = fs.mkdtempSync(path.join(os.tmpdir(), "origin-"));
    execFileSync("git", ["init", "-q", "--bare", origin], { stdio: "ignore" });
    const dir = repo("claude/x/01-y");
    edit(dir, "a.py", "a = 1\n");
    execFileSync("git", ["remote", "add", "origin", origin], { cwd: dir });
    execFileSync("git", ["push", "-q", ...pushArgs], { cwd: dir, stdio: "ignore" });
    const pushed = read(dir, "rev-parse", "HEAD");

    edit(dir, "b.py", "b = 2\n");

    assert.equal(commitCount(dir), 3, `push ${pushArgs.join(" ")}: the next edit is a new commit, not an amend`);
    assert.equal(read(dir, "rev-parse", "HEAD~1"), pushed);
  }
});

test("reads the branch inside a worktree, where .git is a file", () => {
  const dir = repo("main");
  const linked = path.join(dir, "..", `${path.basename(dir)}-wt`);
  execFileSync("git", ["worktree", "add", "-q", "-b", "claude/wt/01", linked], { cwd: dir, stdio: "ignore" });
  edit(linked, "wt.py", "x = 1\n");
  assert.equal(commitCount(linked), 2, "a worktree is where the parallel sessions run");
});
