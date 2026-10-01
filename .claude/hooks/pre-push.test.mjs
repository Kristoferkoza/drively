#!/usr/bin/env node
import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HOOKS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", ".githooks");

function git(cwd, ...args) {
  return spawnSync("git", args, { cwd, encoding: "utf8" });
}

function setup() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "pre-push-"));
  const remote = path.join(root, "remote.git");
  const clone = path.join(root, "clone");
  git(root, "init", "-q", "--bare", "-b", "main", remote);
  git(root, "init", "-q", "-b", "main", clone);
  for (const [key, value] of [["user.email", "t@example.com"], ["user.name", "t"], ["core.hooksPath", HOOKS]]) {
    git(clone, "config", key, value);
  }
  git(clone, "remote", "add", "origin", remote);
  git(clone, "commit", "-q", "--allow-empty", "-m", "base");
  git(clone, "push", "-q", "--no-verify", "origin", "main");
  return { root, clone };
}

test("lets a claude/* branch be created, advanced and deleted", () => {
  const { root, clone } = setup();
  git(clone, "switch", "-q", "-c", "claude/a");
  git(clone, "commit", "-q", "--allow-empty", "-m", "one");
  assert.equal(git(clone, "push", "-q", "-u", "origin", "claude/a").status, 0);
  git(clone, "commit", "-q", "--allow-empty", "-m", "two");
  assert.equal(git(clone, "push", "-q").status, 0);
  assert.equal(git(clone, "push", "-q", "origin", "--delete", "claude/a").status, 0);
  fs.rmSync(root, { recursive: true, force: true });
});

test("refuses every destination outside claude/*", () => {
  const { root, clone } = setup();
  git(clone, "switch", "-q", "-c", "claude/a");
  git(clone, "commit", "-q", "--allow-empty", "-m", "one");
  for (const refspec of ["claude/a:main", "HEAD:refs/heads/master", ":main"]) {
    const result = git(clone, "push", "origin", refspec);
    assert.notEqual(result.status, 0, `push ${refspec} must fail`);
    assert.match(result.stderr, /outside refs\/heads\/claude/);
  }
  git(clone, "switch", "-q", "main");
  git(clone, "commit", "-q", "--allow-empty", "-m", "direct");
  assert.notEqual(git(clone, "push", "origin", "main").status, 0, "a direct push to main must fail");
  git(clone, "tag", "v1");
  assert.notEqual(git(clone, "push", "origin", "v1").status, 0);
  assert.notEqual(git(clone, "push", "origin", "--tags").status, 0);
  assert.notEqual(git(clone, "push", "origin", "HEAD:refs/notes/x").status, 0);
  // One refused ref fails the whole push, so the claude/* ref beside it lands nowhere either.
  assert.notEqual(git(clone, "push", "--atomic", "origin", "claude/a", "main").status, 0);
  assert.equal(git(clone, "ls-remote", "origin", "refs/heads/claude/a").stdout, "");
  fs.rmSync(root, { recursive: true, force: true });
});

test("refuses a push that rewrites a published claude/* branch", () => {
  const { root, clone } = setup();
  git(clone, "switch", "-q", "-c", "claude/a");
  git(clone, "commit", "-q", "--allow-empty", "-m", "one");
  git(clone, "push", "-q", "-u", "origin", "claude/a");
  git(clone, "reset", "-q", "--hard", "HEAD~1");
  git(clone, "commit", "-q", "--allow-empty", "-m", "replacement");
  const result = git(clone, "push", "--force", "origin", "claude/a");
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /would not fast-forward/);
  fs.rmSync(root, { recursive: true, force: true });
});

test("leaves the owner a deliberate bypass", () => {
  const { root, clone } = setup();
  git(clone, "commit", "-q", "--allow-empty", "-m", "hotfix");
  assert.equal(git(clone, "push", "-q", "--no-verify", "origin", "main").status, 0);
  fs.rmSync(root, { recursive: true, force: true });
});
