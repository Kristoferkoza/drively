#!/usr/bin/env node
// Auto-checkpoint after every edit on a claude/* branch, since asking the model to commit
// never happened; the branch condition keeps a person's own work out. It blocks the loop, so
// it stages only the written file (else `-A`) and asks the index, not a tree walk.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const input = await readStdin();
const toolName = String(input?.tool_name ?? "");
const cwd = typeof input?.cwd === "string" && input.cwd.trim() ? input.cwd : process.cwd();
const filePath = typeof input?.tool_input?.file_path === "string" ? input.tool_input.file_path : null;

if (!["Edit", "Write", "NotebookEdit"].includes(toolName)) process.exit(0);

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

  if (filePath) git(["add", "--", filePath]);
  else git(["add", "-A"]);

  // An empty index is the common case for an edit that changed nothing; leave
  // before paying for a commit.
  if (gitSucceeds(["diff", "--cached", "--quiet"])) process.exit(0);

  // One checkpoint per burst of edits: amend only our own checkpoint,
  // and only while it is unpushed.
  const [subject = "", head = ""] = git(["log", "-1", "--format=%s%n%H"]).split("\n");
  const isOurCheckpoint = subject === CHECKPOINT_MESSAGE;
  // No upstream means nothing was published, so amending is safe.
  let upstream = null;
  if (isOurCheckpoint) {
    try {
      upstream = git(["rev-parse", "@{u}"]);
    } catch {
      upstream = null;
    }
  }

  if (isOurCheckpoint && head !== upstream) git(["commit", "--amend", "--no-edit", "-q"]);
  else git(["commit", "-q", "-m", CHECKPOINT_MESSAGE]);

  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PostToolUse",
      additionalContext: "Auto-checkpoint: praca zacommitowana na gałęzi pakietu. Nie musisz commitować ręcznie przed weryfikacją; przed PR-em złóż normalny commit opisowy.",
    },
  }));
} catch {
  // No git, an index conflict, whatever: the checkpoint is a safety net, not a
  // gate. The runner rescues a dirty worktree before cleanup anyway.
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
