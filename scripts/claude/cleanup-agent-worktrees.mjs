#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { withGithubRetry } from "./github-retry.mjs";

const args = process.argv.slice(2);
const has = (name) => args.includes(name);
const value = (name) => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
};
const dryRun = has("--dry-run");
const jsonOutput = has("--json");
const strict = has("--strict");
const targetBranch = value("--branch");
const cleanAll = has("--all");

function run(command, commandArgs, cwd, required = true) {
  const result = spawnSync(command, commandArgs, { cwd, encoding: "utf8" });
  if (required && result.status !== 0) {
    const detail = (result.stderr || result.stdout || "command failed").trim();
    throw new Error(`${command} ${commandArgs.join(" ")}: ${detail}`);
  }
  return result;
}

function git(root, commandArgs, required = true) {
  return run("git", commandArgs, root, required);
}

function github(root, commandArgs, required = true) {
  const command = process.env.DRIVELY_GH_EXECUTABLE || "gh";
  let prefixArgs = [];
  const encodedPrefixArgs = process.env.DRIVELY_GH_PREFIX_ARGS_JSON;

  if (encodedPrefixArgs) {
    let parsed;
    try {
      parsed = JSON.parse(encodedPrefixArgs);
    } catch {
      throw new Error("DRIVELY_GH_PREFIX_ARGS_JSON must be valid JSON.");
    }
    if (!Array.isArray(parsed) || parsed.some((item) => typeof item !== "string")) {
      throw new Error("DRIVELY_GH_PREFIX_ARGS_JSON must be a JSON array of strings.");
    }
    prefixArgs = parsed;
  }

  const result = withGithubRetry(
    () => run(command, [...prefixArgs, ...commandArgs], root, false),
    {
      onRetry: ({ attempt, attempts, delay }) => {
        console.error(`WARN: GitHub niedostępny; ponawiam cleanup (${attempt + 1}/${attempts}) za ${delay} ms.`);
      },
    },
  );
  if (required && result.status !== 0) {
    const detail = (result.stderr || result.stdout || "command failed").trim();
    throw new Error(`${command} ${[...prefixArgs, ...commandArgs].join(" ")}: ${detail}`);
  }
  return result;
}

function normalize(candidate) {
  const resolved = path.resolve(candidate);
  return process.platform === "win32" ? resolved.toLowerCase() : resolved;
}

function parseWorktrees(output) {
  const records = [];
  let current = null;
  for (const line of output.split(/\r?\n/)) {
    if (line.startsWith("worktree ")) {
      if (current) records.push(current);
      current = { path: line.slice(9), head: null, branch: null, bare: false, locked: false };
    } else if (current && line.startsWith("HEAD ")) current.head = line.slice(5);
    else if (current && line.startsWith("branch refs/heads/")) current.branch = line.slice(18);
    else if (current && line === "bare") current.bare = true;
    else if (current && line.startsWith("locked")) current.locked = true;
  }
  if (current) records.push(current);
  return records;
}

function localBranches(root) {
  const output = git(root, ["for-each-ref", "--format=%(refname:short)", "refs/heads"]).stdout;
  return output.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

function refExists(root, ref) {
  return git(root, ["show-ref", "--verify", "--quiet", ref], false).status === 0;
}

function isAncestor(root, ancestor, descendant) {
  return git(root, ["merge-base", "--is-ancestor", ancestor, descendant], false).status === 0;
}

function commitExists(root, commit) {
  return /^[0-9a-f]{40}$/i.test(commit || "")
    && git(root, ["cat-file", "-e", `${commit}^{commit}`], false).status === 0;
}

function pullRequests(root, branch) {
  const result = github(root, ["pr", "list", "--state", "all", "--head", branch, "--limit", "20", "--json", "number,state,mergedAt,headRefOid,commits"], false);
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || result.error?.message || "unknown error").trim();
    return { ok: false, reason: `GitHub PR lookup failed: ${detail}` };
  }
  try {
    const parsed = JSON.parse(result.stdout || "[]");
    if (!Array.isArray(parsed)) return { ok: false, reason: "GitHub PR lookup returned invalid JSON" };
    return parsed.length ? { ok: true, prs: parsed } : { ok: false, reason: "no PR found for branch" };
  } catch {
    return { ok: false, reason: "GitHub PR lookup returned invalid JSON" };
  }
}

function claudeBranchSafe(root, branch) {
  const local = `refs/heads/${branch}`;
  if (!refExists(root, local)) return { ok: false, reason: "local branch is missing" };

  const remoteHead = "refs/remotes/origin/HEAD";
  if (refExists(root, remoteHead) && isAncestor(root, local, remoteHead)) {
    return { ok: true, reason: "contained in origin/HEAD" };
  }

  const pr = pullRequests(root, branch);
  if (!pr.ok) return pr;

  const localOid = git(root, ["rev-parse", local]).stdout.trim();
  const merged = pr.prs.find((item) =>
    String(item.state || "").toUpperCase() === "MERGED"
    && item.mergedAt
    && (
      item.headRefOid === localOid
      || (Array.isArray(item.commits) && item.commits.some((commit) => commit?.oid === localOid))
      || (commitExists(root, item.headRefOid) && isAncestor(root, local, item.headRefOid))
    )
  );
  if (merged) return { ok: true, reason: `matches merged PR #${merged.number} head` };

  const remote = `refs/remotes/origin/${branch}`;
  if (refExists(root, remote) && isAncestor(root, local, remote)) return { ok: true, reason: "published to origin" };

  return { ok: false, reason: "branch has commits not present on origin or origin/HEAD" };
}

function generatedAgentFile(file) {
  return file === ".git-commit-msg.txt"
    || /^(?:\.claude-pr-body-|\.night-pr-body-|\.pr-body-|pr-body-)[a-z0-9._-]+\.md$/i.test(file);
}

function generatedAgentFiles(statusOutput) {
  const lines = statusOutput.split(/\r?\n/).filter(Boolean);
  if (!lines.length) return [];
  const files = [];
  for (const line of lines) {
    const match = line.match(/^\?\? ([^/\\]+)$/);
    if (!match || !generatedAgentFile(match[1])) return null;
    files.push(match[1]);
  }
  return files;
}

function temporaryBranchSafe(root, branch) {
  const local = `refs/heads/${branch}`;
  if (!refExists(root, local)) return { ok: false, reason: "local branch is missing" };
  const result = git(root, ["for-each-ref", "--format=%(refname)", "--contains", local, "refs/remotes/origin"], false);
  if (result.status === 0 && result.stdout.trim()) return { ok: true, reason: "temporary tip is contained by a remote ref" };
  return { ok: false, reason: "temporary branch contains unpublished commits" };
}

const CLAUDE_BRANCH = /^claude\/[a-z0-9][a-z0-9._\/-]*$/i;
const TEMPORARY_BRANCH = /^worktree-agent-[a-z0-9]+$/i;

// Ownership follows the branch namespace, never the directory. A worktree that a
// human parked under .claude/worktrees on a foreign branch stays untouched.
export function managedBranch(branch) {
  return Boolean(branch) && (CLAUDE_BRANCH.test(branch) || TEMPORARY_BRANCH.test(branch));
}

function branchSafety(root, branch) {
  if (CLAUDE_BRANCH.test(branch)) return claudeBranchSafe(root, branch);
  if (TEMPORARY_BRANCH.test(branch)) return temporaryBranchSafe(root, branch);
  return { ok: false, reason: "branch is outside managed agent namespaces" };
}

function recommendation(reason) {
  if (/dirty/.test(reason)) return "Sprawdź worktree ręcznie: zacommituj lub odrzuć zmiany, potem uruchom cleanup ponownie.";
  if (/bare or locked/.test(reason)) return "Odblokuj worktree ręcznie (git worktree unlock) po potwierdzeniu, że nie jest używany.";
  return "Wypchnij branch lub potwierdź jego PR; cleanup nigdy nie usuwa nieopublikowanej pracy.";
}

function selected(branch) {
  if (targetBranch) return branch === targetBranch;
  return cleanAll;
}

function main() {
  if ((!cleanAll && !targetBranch) || (cleanAll && targetBranch)) {
    throw new Error("Pass exactly one of --all or --branch <claude/* branch>.");
  }
  if (targetBranch && !/^claude\/[a-z0-9][a-z0-9._\/-]*$/i.test(targetBranch)) {
    throw new Error("--branch must name a claude/* branch.");
  }

  const root = git(process.cwd(), ["rev-parse", "--show-toplevel"]).stdout.trim();
  const agentRoot = normalize(path.join(root, ".claude", "worktrees"));
  const report = { dryRun, cleanedWorktrees: [], deletedBranches: [], preserved: [], foreign: [], errors: [] };
  const worktrees = parseWorktrees(git(root, ["worktree", "list", "--porcelain"]).stdout);

  for (const worktree of worktrees) {
    const worktreePath = normalize(worktree.path);
    if (worktreePath === normalize(root) || !worktreePath.startsWith(`${agentRoot}${path.sep}`)) continue;
    if (!managedBranch(worktree.branch)) {
      report.foreign.push({
        kind: "worktree",
        path: worktree.path,
        branch: worktree.branch,
        reason: worktree.branch
          ? "branch is outside managed agent namespaces (claude/*, worktree-agent-*)"
          : "worktree has a detached HEAD",
        recommendation: "Cleanup nigdy nie dotyka obcych worktree. Przenieś go poza .claude/worktrees, jeśli ma być trwały.",
      });
      continue;
    }
    if (!selected(worktree.branch)) continue;
    if (worktree.bare || worktree.locked) {
      report.preserved.push({ kind: "worktree", path: worktree.path, branch: worktree.branch, reason: "bare or locked worktree", recommendation: recommendation("bare or locked") });
      continue;
    }
    const status = git(worktree.path, ["status", "--porcelain", "--untracked-files=all"], false);
    if (status.status !== 0) {
      report.preserved.push({ kind: "worktree", path: worktree.path, branch: worktree.branch, reason: "worktree is dirty or unreadable", recommendation: recommendation("dirty") });
      continue;
    }
    const generatedFiles = generatedAgentFiles(status.stdout);
    if (status.stdout.trim() && (!generatedFiles || !/^claude\//i.test(worktree.branch))) {
      report.preserved.push({ kind: "worktree", path: worktree.path, branch: worktree.branch, reason: "worktree is dirty or unreadable", recommendation: recommendation("dirty") });
      continue;
    }
    const safety = branchSafety(root, worktree.branch);
    if (!safety.ok) {
      report.preserved.push({ kind: "worktree", path: worktree.path, branch: worktree.branch, reason: safety.reason, recommendation: recommendation(safety.reason) });
      continue;
    }
    if (!dryRun) {
      let generatedCleanupFailed = false;
      for (const file of generatedFiles || []) {
        const generatedPath = path.join(worktree.path, file);
        try {
          if (!fs.lstatSync(generatedPath).isFile()) throw new Error("not a regular file");
          fs.rmSync(generatedPath);
        } catch (error) {
          report.errors.push({ kind: "worktree", path: worktree.path, branch: worktree.branch, reason: `could not remove generated agent file ${file}: ${error.message}` });
          generatedCleanupFailed = true;
          break;
        }
      }
      if (generatedCleanupFailed) continue;
      const cleanedStatus = git(worktree.path, ["status", "--porcelain", "--untracked-files=all"], false);
      if (cleanedStatus.status !== 0 || cleanedStatus.stdout.trim()) {
        report.errors.push({ kind: "worktree", path: worktree.path, branch: worktree.branch, reason: "worktree remained dirty after generated-file cleanup" });
        continue;
      }
      const removed = git(root, ["worktree", "remove", worktree.path], false);
      if (removed.status !== 0) {
        report.errors.push({ kind: "worktree", path: worktree.path, branch: worktree.branch, reason: (removed.stderr || removed.stdout).trim() });
        continue;
      }
    }
    report.cleanedWorktrees.push({ path: worktree.path, branch: worktree.branch, reason: safety.reason });
  }

  if (!dryRun) git(root, ["worktree", "prune"], false);
  const checkedOut = new Set(parseWorktrees(git(root, ["worktree", "list", "--porcelain"]).stdout).map((item) => item.branch).filter(Boolean));

  for (const branch of localBranches(root)) {
    if (!managedBranch(branch) || checkedOut.has(branch)) continue;
    if (targetBranch && branch !== targetBranch && !/^worktree-agent-/i.test(branch)) continue;
    if (!targetBranch && !cleanAll) continue;
    const safety = branchSafety(root, branch);
    if (!safety.ok) {
      report.preserved.push({ kind: "branch", branch, reason: safety.reason, recommendation: recommendation(safety.reason) });
      continue;
    }
    if (!dryRun) {
      const deleted = git(root, ["branch", "-D", branch], false);
      if (deleted.status !== 0) {
        report.errors.push({ kind: "branch", branch, reason: (deleted.stderr || deleted.stdout).trim() });
        continue;
      }
    }
    report.deletedBranches.push({ branch, reason: safety.reason });
  }

  if (jsonOutput) console.log(JSON.stringify(report, null, 2));
  else {
    // A dry run performs no deletion, so its output must never read like one:
    // an unqualified "DELETED local branch X" is indistinguishable from the
    // real thing and invites a panic hunt for work that was never removed.
    const cleaned = dryRun ? "WOULD CLEAN" : "CLEANED";
    const deleted = dryRun ? "WOULD DELETE" : "DELETED";
    for (const item of report.cleanedWorktrees) console.log(`${cleaned} worktree ${item.path} [${item.branch}]`);
    for (const item of report.deletedBranches) console.log(`${deleted} local branch ${item.branch}`);
    for (const item of report.foreign) console.log(`SKIPPED foreign worktree ${item.path} [${item.branch || "detached"}]: ${item.reason}`);
    for (const item of report.preserved) console.log(`PRESERVED ${item.kind} ${item.path || item.branch}: ${item.reason} -> ${item.recommendation}`);
    for (const item of report.errors) console.error(`ERROR ${item.kind} ${item.path || item.branch}: ${item.reason}`);
    const mode = dryRun ? "WORKTREE_CLEANUP_DRY_RUN" : "WORKTREE_CLEANUP";
    console.log(`${mode} cleaned=${report.cleanedWorktrees.length} branches_deleted=${report.deletedBranches.length} preserved=${report.preserved.length} foreign=${report.foreign.length} errors=${report.errors.length}`);
  }
  // Foreign worktrees are reported, never a blocker. Only real errors and managed
  // resources that could not be cleaned safely block strict mode.
  if (report.errors.length || (strict && report.preserved.length)) process.exitCode = 2;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exitCode = 1;
  }
}
