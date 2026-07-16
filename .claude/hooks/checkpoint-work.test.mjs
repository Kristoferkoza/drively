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

function runHook(dir, toolName = "Edit") {
  return spawnSync(process.execPath, [HOOK], {
    input: JSON.stringify({ tool_name: toolName, cwd: dir }),
    encoding: "utf8",
  });
}

function commitCount(dir) {
  return Number(execFileSync("git", ["rev-list", "--count", "HEAD"], { cwd: dir, encoding: "utf8" }).trim());
}

test("commituje brudną pracę na gałęzi claude/*", () => {
  const dir = repo("claude/l26-life-01/02-transitions");
  fs.writeFileSync(path.join(dir, "new.py"), "x = 1\n");
  const result = runHook(dir);
  assert.equal(result.status, 0);
  assert.equal(commitCount(dir), 2);
  assert.equal(execFileSync("git", ["status", "--porcelain"], { cwd: dir, encoding: "utf8" }).trim(), "");
});

test("obejmuje pliki nieśledzone - migracja i serwis z awarii L26-LIFE-01", () => {
  const dir = repo("claude/l26-life-01/02-transitions");
  fs.mkdirSync(path.join(dir, "migrations"), { recursive: true });
  fs.writeFileSync(path.join(dir, "migrations", "0056_audit.py"), "# migracja\n");
  runHook(dir);
  const tracked = execFileSync("git", ["ls-files"], { cwd: dir, encoding: "utf8" });
  assert.ok(tracked.includes("migrations/0056_audit.py"));
});

test("nigdy nie commituje poza gałęzią claude/*", () => {
  const dir = repo("main");
  fs.writeFileSync(path.join(dir, "human.py"), "praca człowieka\n");
  const result = runHook(dir);
  assert.equal(result.status, 0);
  assert.equal(commitCount(dir), 1);
  assert.ok(execFileSync("git", ["status", "--porcelain"], { cwd: dir, encoding: "utf8" }).trim());
});

test("ignoruje narzędzia inne niż edytujące", () => {
  const dir = repo("claude/x/01-y");
  fs.writeFileSync(path.join(dir, "new.py"), "x = 1\n");
  runHook(dir, "Bash");
  assert.equal(commitCount(dir), 1);
});

test("czysty worktree nie tworzy pustego commita", () => {
  const dir = repo("claude/x/01-y");
  runHook(dir);
  assert.equal(commitCount(dir), 1);
});

test("nie wywraca się poza repozytorium gita", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nogit-"));
  assert.equal(runHook(dir).status, 0);
});
