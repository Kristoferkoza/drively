#!/usr/bin/env node
// Auto-checkpoint after every edit on a claude/* branch, since asking the model to commit
// never happened; the branch condition keeps a person's own work out. It commits only the file
// the tool wrote (`commit -- <path>`), so whatever else sits in the index stays out of it.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const input = await readStdin();
const toolName = String(input?.tool_name ?? "");
const cwd = typeof input?.cwd === "string" && input.cwd.trim() ? input.cwd : process.cwd();
const toolInput = input?.tool_input ?? {};
const filePath = [toolInput.file_path, toolInput.notebook_path].find((value) => typeof value === "string" && value);

if (!["Edit", "Write", "NotebookEdit"].includes(toolName) || !filePath) process.exit(0);

// A diagnostic hook on the path of an already-running session: it never
// interrupts the worker, whatever happens to git.
function git(args) {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
}

// Exit code rather than exception, for commands whose non-zero IS the answer
// (`diff --cached --quiet` is how the index says "something is staged").
function gitSucceeds(args) {
  try {
    git(args);
    return true;
  } catch {
    return false;
  }
}

const CHECKPOINT_MESSAGE = "wip: auto-checkpoint";

/**
 * The current branch from `.git/HEAD`, which costs nothing where a git process costs ~100 ms;
 * a worktree's `.git` file is followed, and anything unexpected falls back to git.
 */
function currentBranch() {
  try {
    const dotGit = path.join(cwd, ".git");
    const stat = fs.statSync(dotGit);
    const gitDir = stat.isDirectory()
      ? dotGit
      : path.resolve(cwd, fs.readFileSync(dotGit, "utf8").replace(/^gitdir:\s*/, "").trim());
    const head = fs.readFileSync(path.join(gitDir, "HEAD"), "utf8").trim();
    const match = head.match(/^ref:\s*refs\/heads\/(.+)$/);
    if (match) return match[1];
  } catch {
    // fall through to git
  }
  return git(["symbolic-ref", "--quiet", "--short", "HEAD"]);
}

try {
  const branch = currentBranch();
  if (!/^claude\/[a-z0-9][a-z0-9._/-]*$/i.test(branch)) process.exit(0);

  git(["add", "--", filePath]);
  // An edit that left the file as it was is the common case; leave before paying for a commit.
  if (gitSucceeds(["diff", "--cached", "--quiet", "--", filePath])) process.exit(0);

  // One checkpoint per burst of edits: amend only our own checkpoint, and only while no
  // remote-tracking branch holds it. A missing upstream does not mean unpublished, because
  // `git push origin claude/x` without -u publishes and sets none.
  const subject = git(["log", "-1", "--format=%s"]);
  const published = subject === CHECKPOINT_MESSAGE && git(["branch", "-r", "--contains", "HEAD"]) !== "";
  if (subject === CHECKPOINT_MESSAGE && !published) git(["commit", "--amend", "--no-edit", "-q", "--", filePath]);
  else git(["commit", "-q", "-m", CHECKPOINT_MESSAGE, "--", filePath]);

  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PostToolUse",
      additionalContext: "Auto-checkpoint: the edited file is committed as wip on this claude/* branch; no manual commit is needed before verification.",
    },
  }));
} catch {
  // No git, a path outside the repository, an index conflict: the checkpoint is a safety net,
  // not a gate.
}
process.exit(0);

async function readStdin() {
  let data = "";
  for await (const chunk of process.stdin) data += chunk;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}
