#!/usr/bin/env node
// Session start: keeps .githooks/pre-push switched on in this clone, and tells the session where it
// stands (branch, checkout, uncommitted paths) before it edits anything, since two sessions in one
// checkout is how work has been lost here.
import { execFileSync } from "node:child_process";

let data = "";
for await (const chunk of process.stdin) data += chunk;
let input = null;
try {
  input = JSON.parse(data);
} catch {
  // no input: describe the process directory
}
const cwd = typeof input?.cwd === "string" && input.cwd.trim() ? input.cwd : process.cwd();

function git(args) {
  try {
    return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 5_000 }).trim();
  } catch {
    return null;
  }
}

const lines = [];
if (git(["rev-parse", "--is-inside-work-tree"]) === "true") {
  const hooksPath = git(["config", "--get", "core.hooksPath"]);
  if (!hooksPath) {
    git(["config", "core.hooksPath", ".githooks"]);
    lines.push("core.hooksPath was unset and is now .githooks, so the pre-push guard runs in this clone.");
  } else if (hooksPath !== ".githooks") {
    lines.push(`core.hooksPath is "${hooksPath}", so .githooks/pre-push does not run here; only the owner changes it.`);
  }
  const branch = git(["branch", "--show-current"]) || "a detached HEAD";
  const linked = git(["rev-parse", "--git-dir"]) !== git(["rev-parse", "--git-common-dir"]);
  const dirty = (git(["status", "--porcelain"]) ?? "").split("\n").filter(Boolean).length;
  lines.push(`Session start: ${branch}, ${linked ? "a linked worktree" : "the main checkout"}, ${dirty} uncommitted path(s).`);
}
if (lines.length) process.stdout.write(`${lines.join("\n")}\n`);
process.exit(0);
