#!/usr/bin/env node
// Refuses every edit from a read-only agent, and an edit to a tracked file on main or master: the
// branch step after `git pull` is the one skipped, eight times by count. Ignored paths
// (.claude/runtime, settings.local.json) and files outside the repository pass.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { isReadOnlyAgent } from "./git-safety.mjs";

let data = "";
for await (const chunk of process.stdin) data += chunk;
let input = null;
try {
  input = JSON.parse(data);
} catch {
  process.exit(0);
}
const toolInput = input?.tool_input ?? {};
const filePath = [toolInput.file_path, toolInput.notebook_path].find((value) => typeof value === "string" && value);
if (!filePath) process.exit(0);
if (isReadOnlyAgent(input?.agent_type)) {
  process.stderr.write(`Blocked: ${input.agent_type} is a read-only agent; report the change for the main session to make.\n`);
  process.exit(2);
}

function git(args, cwd) {
  try {
    return { ok: true, out: execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 5_000 }).trim() };
  } catch {
    return { ok: false, out: "" };
  }
}

// A new file may sit in a directory that does not exist yet; ask git from the nearest one that does.
let directory = path.dirname(path.resolve(input?.cwd ?? process.cwd(), filePath));
while (!fs.existsSync(directory) && path.dirname(directory) !== directory) directory = path.dirname(directory);
const branch = git(["branch", "--show-current"], directory);
if (!branch.ok || !/^(main|master)$/.test(branch.out)) process.exit(0);
// Exit code 0 means ignored; 1 means not ignored; anything else (outside a repository) passes.
const ignored = git(["check-ignore", "-q", "--", path.resolve(input?.cwd ?? process.cwd(), filePath)], directory);
if (ignored.ok) process.exit(0);
if (!git(["rev-parse", "--is-inside-work-tree"], directory).ok) process.exit(0);

process.stderr.write(
  `Blocked: the checkout is on ${branch.out}. Create the branch first (git switch -c claude/<slug>), then edit; ` +
    "work is never committed on main.\n",
);
process.exit(2);
