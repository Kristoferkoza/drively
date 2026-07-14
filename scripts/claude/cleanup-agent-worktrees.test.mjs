#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const script = path.join(path.dirname(fileURLToPath(import.meta.url)), "cleanup-agent-worktrees.mjs");
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "drively-worktree-cleanup-"));
const remote = path.join(temp, "remote.git");
const repo = path.join(temp, "repo");
let failed = 0;

function run(command, args, cwd = repo, env = process.env) {
  return spawnSync(command, args, { cwd, encoding: "utf8", env });
}
function git(args, cwd = repo) {
  const result = run("git", args, cwd);
  if (result.status !== 0) throw new Error(result.stderr || result.stdout);
  return result.stdout.trim();
}
function check(name, condition, detail = "") {
  console.log(`${condition ? "PASS" : "FAIL"} ${name}${condition ? "" : `: ${detail}`}`);
  if (!condition) failed += 1;
}
function createBranch(branch, file, content, push = true) {
  git(["switch", "-qc", branch, "main"]);
  fs.writeFileSync(path.join(repo, file), content);
  git(["add", file]);
  git(["commit", "-qm", branch]);
  if (push) git(["push", "-u", "origin", branch]);
  git(["switch", "main"]);
}
function addWorktree(name, branch) {
  const worktree = path.join(repo, ".claude", "worktrees", name);
  fs.mkdirSync(path.dirname(worktree), { recursive: true });
  git(["worktree", "add", "-q", worktree, branch]);
  return worktree;
}
function refExists(ref) {
  return run("git", ["show-ref", "--verify", "--quiet", ref]).status === 0;
}

try {
  const fakeGhPath = path.join(temp, "fake-gh.mjs");
  const fakeGh = `import { spawnSync } from "node:child_process";\nconst args = process.argv.slice(2);\nconst head = args[args.indexOf("--head") + 1] || "";\nconst localOid = spawnSync("git", ["rev-parse", "refs/heads/" + head], { encoding: "utf8" }).stdout.trim();\nconst earlier = head.includes("merged-earlier");\nconst ahead = head.includes("merged-ahead");\nconst headRefOid = earlier ? "f".repeat(40) : ahead ? spawnSync("git", ["rev-parse", "refs/heads/" + head + "^"], { encoding: "utf8" }).stdout.trim() : localOid;\nconst merged = head.includes("merged");\nconst commits = [{ oid: earlier ? localOid : headRefOid }];\nconsole.log(head.includes("no-pr") ? "[]" : JSON.stringify([{ number: merged ? 55 : 1, state: merged ? "MERGED" : "OPEN", mergedAt: merged ? "2026-07-14T08:31:31Z" : null, headRefOid, commits }]));\n`;
  fs.writeFileSync(fakeGhPath, fakeGh);
  const env = {
    ...process.env,
    DRIVELY_GH_EXECUTABLE: process.execPath,
    DRIVELY_GH_PREFIX_ARGS_JSON: JSON.stringify([fakeGhPath]),
  };

  run("git", ["init", "--bare", "-q", remote], temp);
  run("git", ["clone", "-q", remote, repo], temp);
  git(["config", "user.name", "Cleanup Test"]);
  git(["config", "user.email", "cleanup@example.invalid"]);
  git(["switch", "-c", "main"]);
  fs.writeFileSync(path.join(repo, "base.txt"), "base\n");
  git(["add", "."]);
  git(["commit", "-qm", "base"]);
  git(["push", "-u", "origin", "main"]);
  git(["remote", "set-head", "origin", "main"]);

  createBranch("claude/test/01-clean", "clean.txt", "clean\n");
  const cleanWorktree = addWorktree("agent-clean", "claude/test/01-clean");
  for (const file of [
    ".claude-pr-body-test.md",
    ".night-pr-body-test.md",
    ".pr-body-test.md",
    "pr-body-test.md",
    ".git-commit-msg.txt",
  ]) {
    fs.writeFileSync(path.join(cleanWorktree, file), "generated agent file\n");
  }
  git(["branch", "worktree-agent-deadbeef", "main"]);

  const clean = run(process.execPath, [script, "--all", "--json"], repo, env);
  const cleanReport = JSON.parse(clean.stdout);
  check("removes clean published worktree", clean.status === 0 && !fs.existsSync(cleanWorktree), clean.stderr || clean.stdout);
  check("deletes published local claude branch", !refExists("refs/heads/claude/test/01-clean"), clean.stdout);
  check("deletes safe temporary branch", !refExists("refs/heads/worktree-agent-deadbeef"), clean.stdout);
  check("reports cleanup counts", cleanReport.cleanedWorktrees.length === 1 && cleanReport.deletedBranches.length === 2, clean.stdout);

  // Foreign worktrees parked inside .claude/worktrees are reported, never touched,
  // and never block strict mode. Regression: manual-pr-63 blocked night preflight.
  createBranch("repair/pr-63-verification", "manual.txt", "manual work\n", false);
  const manualWorktree = addWorktree("manual-pr-63", "repair/pr-63-verification");
  createBranch("feature/manual-dirty", "feature.txt", "feature work\n", false);
  const foreignDirtyWorktree = addWorktree("manual-feature", "feature/manual-dirty");
  fs.appendFileSync(path.join(foreignDirtyWorktree, "feature.txt"), "uncommitted\n");

  const foreign = run(process.execPath, [script, "--all", "--json"], repo, env);
  const foreignReport = JSON.parse(foreign.stdout);
  check("keeps foreign worktree inside the agent directory", foreign.status === 0 && fs.existsSync(manualWorktree), foreign.stderr || foreign.stdout);
  check("keeps dirty foreign worktree", fs.existsSync(foreignDirtyWorktree), foreign.stdout);
  check("keeps foreign branches", refExists("refs/heads/repair/pr-63-verification") && refExists("refs/heads/feature/manual-dirty"), foreign.stdout);
  check(
    "reports foreign worktrees as skipped, not preserved agent resources",
    foreignReport.foreign.length === 2
      && foreignReport.foreign.every((item) => item.reason.includes("outside managed agent namespaces"))
      && foreignReport.preserved.length === 0
      && foreignReport.cleanedWorktrees.length === 0
      && foreignReport.errors.length === 0,
    foreign.stdout,
  );

  const foreignStrict = run(process.execPath, [script, "--all", "--dry-run", "--strict", "--json"], repo, env);
  check("foreign worktrees do not block strict dry run", foreignStrict.status === 0, foreignStrict.stderr || foreignStrict.stdout);

  createBranch("claude/test/02-dirty", "dirty.txt", "committed\n");
  const dirtyWorktree = addWorktree("agent-dirty", "claude/test/02-dirty");
  fs.appendFileSync(path.join(dirtyWorktree, "dirty.txt"), "uncommitted\n");
  const dirty = run(process.execPath, [script, "--branch", "claude/test/02-dirty", "--json"], repo, env);
  const dirtyReport = JSON.parse(dirty.stdout);
  check("preserves dirty worktree", dirty.status === 0 && fs.existsSync(dirtyWorktree), dirty.stderr || dirty.stdout);
  check("preserves branch checked out by dirty worktree", refExists("refs/heads/claude/test/02-dirty"), dirty.stdout);
  check("reports dirty preservation", dirtyReport.preserved.some((item) => item.reason.includes("dirty")), dirty.stdout);

  createBranch("claude/test/03-unpublished", "unpublished.txt", "local only\n", false);
  const unpublishedWorktree = addWorktree("agent-unpublished", "claude/test/03-unpublished");
  const unpublished = run(process.execPath, [script, "--branch", "claude/test/03-unpublished", "--json"], repo, env);
  check("preserves unpublished worktree", unpublished.status === 0 && fs.existsSync(unpublishedWorktree), unpublished.stderr || unpublished.stdout);
  check("preserves unpublished branch", refExists("refs/heads/claude/test/03-unpublished"), unpublished.stdout);

  createBranch("claude/test/04-no-pr", "no-pr.txt", "published without PR\n");
  const noPrWorktree = addWorktree("agent-no-pr", "claude/test/04-no-pr");
  const noPr = run(process.execPath, [script, "--branch", "claude/test/04-no-pr", "--json"], repo, env);
  const noPrReport = JSON.parse(noPr.stdout);
  check("preserves branch without PR", noPr.status === 0 && fs.existsSync(noPrWorktree), noPr.stderr || noPr.stdout);
  check("reports missing PR", noPrReport.preserved.some((item) => item.reason.includes("no PR")), noPr.stdout);

  git(["branch", "claude/test/05-contained-no-pr", "main"]);
  const containedWorktree = addWorktree("agent-contained-no-pr", "claude/test/05-contained-no-pr");
  const contained = run(process.execPath, [script, "--all", "--json"], repo, env);
  check("removes no-PR branch already contained in origin/HEAD", contained.status === 0 && !fs.existsSync(containedWorktree), contained.stderr || contained.stdout);
  check("deletes contained local branch", !refExists("refs/heads/claude/test/05-contained-no-pr"), contained.stdout);

  createBranch("claude/test/06-merged", "merged.txt", "squash-merged PR tip\n");
  const mergedWorktree = addWorktree("agent-merged", "claude/test/06-merged");
  fs.writeFileSync(path.join(mergedWorktree, ".claude-pr-body-merged.md"), "generated agent file\n");
  git(["push", "origin", "--delete", "claude/test/06-merged"]);
  const merged = run(process.execPath, [script, "--branch", "claude/test/06-merged", "--json"], repo, env);
  const mergedReport = JSON.parse(merged.stdout);
  check("removes squash-merged branch when local tip matches PR head", merged.status === 0 && !fs.existsSync(mergedWorktree), merged.stderr || merged.stdout);
  check("reports merged PR proof", mergedReport.cleanedWorktrees.some((item) => item.reason.includes("merged PR #55")), merged.stdout);

  createBranch("claude/test/07-merged-ahead", "merged-ahead.txt", "merged PR tip\n");
  git(["switch", "claude/test/07-merged-ahead"]);
  fs.writeFileSync(path.join(repo, "after-merge.txt"), "unpublished follow-up\n");
  git(["add", "after-merge.txt"]);
  git(["commit", "-qm", "unpublished follow-up"]);
  git(["switch", "main"]);
  const mergedAheadWorktree = addWorktree("agent-merged-ahead", "claude/test/07-merged-ahead");
  const mergedAhead = run(process.execPath, [script, "--branch", "claude/test/07-merged-ahead", "--json"], repo, env);
  check("preserves commits added after merged PR head", mergedAhead.status === 0 && fs.existsSync(mergedAheadWorktree), mergedAhead.stderr || mergedAhead.stdout);

  createBranch("claude/test/08-merged-earlier", "merged-earlier.txt", "earlier commit from merged PR\n");
  const mergedEarlierWorktree = addWorktree("agent-merged-earlier", "claude/test/08-merged-earlier");
  const mergedEarlier = run(process.execPath, [script, "--branch", "claude/test/08-merged-earlier", "--json"], repo, env);
  check("removes older local tip recorded among merged PR commits", mergedEarlier.status === 0 && !fs.existsSync(mergedEarlierWorktree), mergedEarlier.stderr || mergedEarlier.stdout);

  const strict = run(process.execPath, [script, "--all", "--dry-run", "--strict", "--json"], repo, env);
  const strictReport = JSON.parse(strict.stdout);
  check("strict dry run rejects preserved work", strict.status === 2, strict.stderr || strict.stdout);
  check(
    "strict blocker is a managed resource with a recommendation",
    strictReport.preserved.length > 0
      && strictReport.preserved.every((item) => /^claude\/|^worktree-agent-/.test(item.branch) && item.recommendation),
    strict.stdout,
  );
  check("foreign worktrees stay reported next to the strict blockers", strictReport.foreign.length === 2, strict.stdout);

  const broken = run(process.execPath, [script, "--all", "--json"], temp, env);
  check("real operational failure exits non-zero", broken.status !== 0, broken.stdout);
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}

if (failed) process.exit(1);
