#!/usr/bin/env node
// Auto-checkpoint after every edit on a claude/* branch.
//
// "Commit a checkpoint before you verify" lived in five places across four
// prompt files and was never once carried out: the worker on L26-LIFE-01 slice
// 2/3 wrote 102 lines, a migration, a service and tests, then was interrupted
// with its branch still standing on main's SHA. Asking the model is not a
// durability mechanism; this hook is.
//
// The claude/* branch condition is the whole safety catch: the main checkout
// sits on main, so a person's own work never lands here by accident.
//
// This hook blocks the loop, so every git call here is paid for on every edit.
// Two decisions follow from measurement (513 runs, 1534 ms average, of which
// ~1230 ms was git process spawns):
//
//  1. Stage THE FILE THAT WAS JUST WRITTEN, not the whole tree. `git add -A`
//     walked the entire monorepo on every edit, and swept QA artefacts and a
//     parallel session's files into the checkpoint on the way, which once ended
//     in overwriting somebody else's work. The path arrives in `tool_input`;
//     without it we fall back to `-A`, because a wide checkpoint beats none.
//  2. No `status --untracked-files=all`. Once the file is known, "is there
//     anything to commit" is a question for the index after staging, and that
//     one does not walk the tree.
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
 * The current branch, read from `.git/HEAD` rather than asked of git.
 *
 * Every invocation pays this, including the majority that end one line later
 * because the branch is not ours, and a git process costs ~100 ms on Windows
 * while this file read costs nothing. In a worktree `.git` is a file pointing at
 * the real git dir, which is how the parallel sessions in this repo run, so both
 * shapes are handled. Anything unexpected falls back to asking git.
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

  // One checkpoint per burst of edits, not one per edit. Without this an hour of
  // work leaves dozens of "wip" commits that have to be squashed before the PR
  // anyway. Amend only our own checkpoint, and only while it has not been
  // pushed, or we would rewrite history somebody has already seen.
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
