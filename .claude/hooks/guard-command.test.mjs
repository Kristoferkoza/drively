#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const hook = path.join(here, "guard-command.mjs");
const cases = [
  ["deny env", "Get-Content apps/web/.env.local", "claude/test", "deny"],
  ["allow example env", "Get-Content apps/web/.env.example", "claude/test", "neutral"],
  ["deny force", "git push --force-with-lease", "claude/test", "deny"],
  ["deny force refspec", "git push origin +HEAD:claude/test", "claude/test", "deny"],
  ["deny delete refspec", "git push origin :claude/test", "claude/test", "deny"],
  ["deny main", "git push origin HEAD:main", "claude/test", "deny"],
  ["allow push", "git push -u origin claude/test", "claude/test", "allow"],
  ["deny push wrong branch", "git push", "feat/test", "deny"],
  ["allow branch create", "git switch -c claude/new-feature", "main", "allow"],
  ["allow commit", "git commit -m test", "claude/test", "allow"],
  ["deny branch delete", "git branch -D claude/old", "claude/test", "deny"],
  ["deny force add", "git add -f apps/web/.env.local", "claude/test", "deny"],
  ["deny amend", "git commit --amend --no-edit", "claude/test", "deny"],
  ["allow merge-base", "git merge-base HEAD origin/main", "main", "neutral"],
  ["deny merge", "gh pr merge 42 --squash", "claude/test", "deny"],
  ["deny gh api", "gh api repos/acme/repo/pulls/42 -X PATCH -f title=x", "claude/test", "deny"],
  ["deny deploy", "eas update --branch production", "claude/test", "deny"],
  ["deny volume delete", "podman compose down -v", "claude/test", "deny"],
  ["deny seed reset shell", "rm -rf tmp/cache", "claude/test", "deny"],
  ["neutral read only", "git status --short", "main", "neutral"],
  ["allow PR create", "gh pr create --base main --title test", "claude/test", "allow"],
];
let failed = 0;
for (const [name, command, branch, expected] of cases) {
  const result = spawnSync(process.execPath, [hook], {
    input: JSON.stringify({ tool_name: "Bash", tool_input: { command } }),
    encoding: "utf8",
    env: { ...process.env, DRIVELY_GUARD_CURRENT_BRANCH: branch }
  });
  let actual = "neutral";
  if (result.stdout.trim()) {
    try { actual = JSON.parse(result.stdout).hookSpecificOutput.permissionDecision; }
    catch { actual = "invalid"; }
  }
  const ok = actual === expected;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: expected=${expected} actual=${actual}`);
  if (!ok) failed += 1;
}
if (failed) process.exit(1);
