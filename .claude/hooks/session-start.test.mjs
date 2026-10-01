#!/usr/bin/env node
import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HOOK = path.join(path.dirname(fileURLToPath(import.meta.url)), "session-start.mjs");

function repo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "session-start-"));
  execFileSync("git", ["init", "-q", "-b", "main"], { cwd: dir });
  return dir;
}

const run = (cwd) => spawnSync(process.execPath, [HOOK], { input: JSON.stringify({ cwd }), encoding: "utf8" });
const hooksPath = (cwd) => spawnSync("git", ["config", "--get", "core.hooksPath"], { cwd, encoding: "utf8" }).stdout.trim();

test("switches the pre-push guard on in a clone that lacks it", () => {
  const dir = repo();
  const result = run(dir);
  assert.equal(result.status, 0);
  assert.equal(hooksPath(dir), ".githooks");
  assert.match(result.stdout, /now \.githooks/);
});

test("leaves a hooks path the owner chose, and says so", () => {
  const dir = repo();
  execFileSync("git", ["config", "core.hooksPath", "custom"], { cwd: dir });
  const result = run(dir);
  assert.equal(hooksPath(dir), "custom");
  assert.match(result.stdout, /does not run here/);
});

test("reports branch, checkout kind and uncommitted paths", () => {
  const dir = repo();
  fs.writeFileSync(path.join(dir, "a.txt"), "x\n");
  assert.match(run(dir).stdout, /Session start: main, the main checkout, 1 uncommitted path/);
});

test("stays silent outside a repository", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nogit-"));
  const result = run(dir);
  assert.equal(result.status, 0);
  assert.equal(result.stdout, "");
});
