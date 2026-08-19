#!/usr/bin/env node
// Gates self-merge for audit-only PRs (drively-qa-next): a PR is safe to
// self-merge without a fresh human instruction only when it touches exactly
// one file under docs/qa/sesje/** (its own session file, never a shared
// registry file directly) plus, optionally, the single shared queue file.
// Since 2026-08-19 a session writes only to its own docs/qa/sesje/ file,
// never to pokrycie.md/znaleziska.md/rejestr-narracji.md/poza-zakresem.md
// directly (docs/qa/README.md, "Praca równoległa między domenami"): that is
// what lets N parallel sessions' PRs land in any order without conflict.
// Mirrors the narrow, path-scoped exception CLAUDE.md already grants
// drively-next-slice for code PRs: this exception is strictly smaller,
// docs-only, and now single-file-only.
//
// Usage: node scripts/claude/check-audit-pr-scope.mjs --base <ref>
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const QUEUE = "docs/backlog/launch-2026.md";
const SESJE_PREFIX = "docs/qa/sesje/";

export function checkScope(changedFiles) {
  if (!changedFiles.length) return { ok: false, offending: [], reason: "empty diff" };
  const offending = changedFiles.filter(
    (file) => !file.startsWith(SESJE_PREFIX) && file !== QUEUE,
  );
  if (offending.length > 0) return { ok: false, offending };
  const sesjeFiles = changedFiles.filter((file) => file.startsWith(SESJE_PREFIX));
  if (sesjeFiles.length !== 1) {
    return {
      ok: false,
      offending: sesjeFiles,
      reason: `expected exactly one docs/qa/sesje/ file, found ${sesjeFiles.length}`,
    };
  }
  return { ok: true, offending: [] };
}

// The remote branch first, the local one only as a fallback: fixed in
// scripts/claude/check-pr-content.mjs (commit 0ed0ffc8, "the PR guard reads
// the remote base, not a stale local one") for the exact scenario
// drively-qa-next runs in: a worktree where local `main` is checked out
// elsewhere and does not move, so resolving it first silently inspects a
// stale range. Mirrored here rather than reintroducing the same bug in a
// sibling script. `resolves` is injected so this is testable without a
// real git repo, matching audit-coverage.mjs's `latestCommitForPaths`.
export function resolveBase(base, resolves) {
  if (base.startsWith("origin/")) return resolves(base) ? base : null;
  const candidates = [`origin/${base}`, base];
  return candidates.find(resolves) ?? null;
}

function fail(message, code = 1) {
  console.error(`ERROR: ${message}`);
  process.exit(code);
}
function git(args) {
  const result = spawnSync("git", args, { encoding: "utf8" });
  if (result.status !== 0) fail(result.stderr.trim() || `git ${args.join(" ")} failed`);
  return result.stdout;
}
function resolves(ref) {
  return spawnSync("git", ["rev-parse", "--verify", `${ref}^{commit}`], {
    encoding: "utf8",
  }).status === 0;
}

function main() {
  const args = process.argv.slice(2);
  const baseIndex = args.indexOf("--base");
  const base = baseIndex >= 0 ? args[baseIndex + 1] : undefined;
  if (!base) fail("Usage: check-audit-pr-scope.mjs --base <ref>");

  const resolvedBase = resolveBase(base, resolves);
  if (!resolvedBase) fail(`Cannot resolve base: ${base}`);

  const changed = git(["diff", "--name-only", `${resolvedBase}...HEAD`])
    .split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const result = checkScope(changed);
  if (!result.ok) {
    fail(`PR touches paths outside the audit-only scope: ${result.offending.join(", ") || "(no files changed)"}`, 2);
  }
  console.log("PR scope OK (audit-only, safe to self-merge)");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { main(); } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exit(1);
  }
}
