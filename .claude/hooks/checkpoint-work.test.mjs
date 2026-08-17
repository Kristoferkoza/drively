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

function runHook(dir, toolName = "Edit", filePath = null) {
  const input = { tool_name: toolName, cwd: dir };
  if (filePath) input.tool_input = { file_path: filePath };
  return spawnSync(process.execPath, [HOOK], {
    input: JSON.stringify(input),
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

test("kolejne edycje składają się w jeden checkpoint", () => {
  const dir = repo("claude/x/01-y");
  fs.writeFileSync(path.join(dir, "a.py"), "a = 1\n");
  runHook(dir);
  assert.equal(commitCount(dir), 2);

  fs.writeFileSync(path.join(dir, "b.py"), "b = 2\n");
  runHook(dir);
  fs.writeFileSync(path.join(dir, "c.py"), "c = 3\n");
  runHook(dir);

  assert.equal(commitCount(dir), 2, "trzy edycje to nadal jeden commit checkpointu");
  const tracked = execFileSync("git", ["ls-files"], { cwd: dir, encoding: "utf8" });
  for (const file of ["a.py", "b.py", "c.py"]) assert.ok(tracked.includes(file), `${file} musi być w checkpoincie`);
});

test("nie przepisuje checkpointu, który jest już na zdalnym", () => {
  const origin = fs.mkdtempSync(path.join(os.tmpdir(), "origin-"));
  execFileSync("git", ["init", "-q", "--bare", origin], { stdio: "ignore" });
  const dir = repo("claude/x/01-y");
  const git = (...args) => execFileSync("git", args, { cwd: dir, stdio: "ignore" });

  fs.writeFileSync(path.join(dir, "a.py"), "a = 1\n");
  runHook(dir);
  git("remote", "add", "origin", origin);
  git("push", "-q", "-u", "origin", "claude/x/01-y");
  const pushed = execFileSync("git", ["rev-parse", "HEAD"], { cwd: dir, encoding: "utf8" }).trim();

  fs.writeFileSync(path.join(dir, "b.py"), "b = 2\n");
  runHook(dir);

  assert.equal(commitCount(dir), 3, "wypchnięty checkpoint dostaje następny commit, nie amend");
  assert.notEqual(execFileSync("git", ["rev-parse", "HEAD"], { cwd: dir, encoding: "utf8" }).trim(), pushed);
  assert.equal(execFileSync("git", ["rev-parse", "HEAD~1"], { cwd: dir, encoding: "utf8" }).trim(), pushed);
});

test("stages only the edited file, not everything the tree happens to hold", () => {
  const dir = repo("claude/x/01-y");
  fs.writeFileSync(path.join(dir, "mine.py"), "x = 1\n");
  fs.writeFileSync(path.join(dir, "qa-artifact.png"), "binary\n");

  runHook(dir, "Edit", path.join(dir, "mine.py"));

  const tracked = execFileSync("git", ["ls-files"], { cwd: dir, encoding: "utf8" });
  assert.ok(tracked.includes("mine.py"), "the edited file belongs in the checkpoint");
  assert.ok(
    !tracked.includes("qa-artifact.png"),
    "a file nobody edited must stay out: sweeping the tree once overwrote a parallel session",
  );
});

test("falls back to the whole tree when no path is supplied", () => {
  const dir = repo("claude/x/01-y");
  fs.writeFileSync(path.join(dir, "a.py"), "a = 1\n");

  runHook(dir);

  assert.equal(commitCount(dir), 2);
  assert.ok(execFileSync("git", ["ls-files"], { cwd: dir, encoding: "utf8" }).includes("a.py"));
});

test("an edit that changed nothing does not create a commit", () => {
  const dir = repo("claude/x/01-y");
  const seed = path.join(dir, "seed.txt");

  runHook(dir, "Edit", seed);

  assert.equal(commitCount(dir), 1);
});

test("reads the branch inside a worktree, where .git is a file", () => {
  const dir = repo("main");
  const linked = path.join(dir, "..", path.basename(dir) + "-wt");
  execFileSync("git", ["worktree", "add", "-q", "-b", "claude/wt/01", linked], {
    cwd: dir,
    stdio: "ignore",
  });

  fs.writeFileSync(path.join(linked, "wt.py"), "x = 1\n");
  runHook(linked, "Edit", path.join(linked, "wt.py"));

  assert.equal(commitCount(linked), 2, "a worktree is where the parallel sessions run");
});
