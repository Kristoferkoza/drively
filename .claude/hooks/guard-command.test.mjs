#!/usr/bin/env node
import { mkdtempSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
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
  ["allow branch create", "git switch -c claude/new-feature origin/HEAD", "main", "allow"],
  ["allow commit", "git commit -m test", "claude/test", "allow"],
  ["deny branch delete", "git branch -D claude/old", "claude/test", "deny"],
  ["deny force add", "git add -f apps/web/.env.local", "claude/test", "deny"],
  ["deny amend", "git commit --amend --no-edit", "claude/test", "deny"],
  ["allow merge-base", "git merge-base HEAD origin/main", "main", "neutral"],
  ["deny merge", "gh pr merge 42 --squash", "claude/test", "deny"],
  ["deny gh api", "gh api repos/acme/repo/pulls/42 -X PATCH -f title=x", "claude/test", "deny"],
  ["deny invalid PR base", "gh pr create --base release --title test", "claude/test", "deny"],
  ["allow stacked PR base", "gh pr create --base claude/doc-002/01-validator --title test", "claude/test", "allow"],
  ["deny deploy", "eas update --branch production", "claude/test", "deny"],
  ["deny volume delete", "podman compose down -v", "claude/test", "deny"],
  ["deny seed reset shell", "rm -rf tmp/cache", "claude/test", "deny"],
  ["neutral read only", "git status --short", "main", "neutral"],
  ["allow PR create", "gh pr create --base main --title test", "claude/test", "allow"],
  ["deny worktree remove", "git worktree remove .claude/worktrees/x", "claude/test", "deny"],
  ["deny worktree remove force", "git worktree remove --force ../wt", "claude/test", "deny"],
  ["deny reflog expire", "git reflog expire --expire=now --all", "claude/test", "deny"],
  ["deny gc prune", "git gc --prune=now", "claude/test", "deny"],
  ["deny podman machine stop", "podman machine stop", "claude/test", "deny"],
  ["deny wsl shutdown", "wsl --shutdown", "claude/test", "deny"],
  ["deny wsl unregister", "wsl.exe --unregister podman-machine-default", "claude/test", "deny"],
  ["deny portproxy delete", "netsh interface portproxy delete v4tov4 listenport=8000", "claude/test", "deny"],
  ["neutral portproxy show", "netsh interface portproxy show all", "claude/test", "neutral"],
  ["deny taskkill by image", "taskkill /IM node.exe /F", "claude/test", "deny"],
  ["neutral taskkill by pid", "taskkill /PID 4242 /T /F", "claude/test", "neutral"],
  ["deny stop-process by name", "Stop-Process -Name node -Force", "claude/test", "deny"],
  ["deny stop-service", "Stop-Service -Name iphlpsvc", "claude/test", "deny"],
  ["deny del recursive", "del /s /q build", "claude/test", "deny"],
  ["neutral playwright test", "pnpm exec playwright test e2e/public-smoke.spec.ts", "claude/test", "neutral"],
  ["neutral dev-env stop", "node scripts/claude/dev-env.mjs stop", "claude/test", "neutral"],
  ["neutral compose stop", "podman compose --project-directory apps/backend -f apps/backend/docker-compose.yml stop", "claude/test", "neutral"],

  // Regresja: bramka gałęzi stała pod `single`, więc forma złożona omijała ją
  // i lądowała w zwykłej ścieżce uprawnień. Prosty `git add` na main był
  // blokowany, a `git add ... && ...` przechodził — odwrotnie niż intencja.
  ["deny add on main", "git add scripts/claude/preflight.mjs", "main", "deny"],
  ["deny compound add on main", "git add -A && git status --short", "main", "deny"],
  ["deny compound commit on main", "git add -A && git commit -m wip", "main", "deny"],
  ["deny piped commit on main", "git status | head; git commit -m wip", "main", "deny"],
  ["deny heredoc commit on main", "git commit -q -F - <<'EOF'\nwiadomosc\nEOF", "main", "deny"],
  ["deny compound commit off claude", "git add -A && git commit -m wip", "feat/x", "deny"],
  ["deny compound PR create off claude", "gh pr create --title test && echo ok", "main", "deny"],
  // Forma złożona na claude/* nie dostaje skrótu allow, ale nie jest blokowana:
  // decyduje o niej zwykły system uprawnień.
  ["neutral compound add on claude", "git add -A && git status --short", "claude/test", "neutral"],
  ["neutral compound commit on claude", "git add -A && git commit -m wip", "claude/test", "neutral"],
  // Prosta forma na claude/* nadal dostaje szybkie allow.
  ["allow simple add on claude", "git add -A", "claude/test", "allow"],
];

function decisionFor(command, { branch, cwd } = {}) {
  const env = { ...process.env };
  if (branch) env.DRIVELY_GUARD_CURRENT_BRANCH = branch;
  else delete env.DRIVELY_GUARD_CURRENT_BRANCH;
  const result = spawnSync(process.execPath, [hook], {
    input: JSON.stringify({ tool_name: "Bash", cwd, tool_input: { command } }),
    encoding: "utf8",
    env,
  });
  if (!result.stdout.trim()) return "neutral";
  try {
    return JSON.parse(result.stdout).hookSpecificOutput.permissionDecision;
  } catch {
    return "invalid";
  }
}

let failed = 0;
for (const [name, command, branch, expected] of cases) {
  const actual = decisionFor(command, { branch });
  const ok = actual === expected;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: expected=${expected} actual=${actual}`);
  if (!ok) failed += 1;
}

const tempRepo = mkdtempSync(path.join(tmpdir(), "drively-guard-cwd-"));
try {
  spawnSync("git", ["init", "-q", "-b", "main"], { cwd: tempRepo });
  spawnSync("git", ["switch", "-q", "-c", "claude/cwd-test"], { cwd: tempRepo });
  const actual = decisionFor("git commit -m test", { cwd: tempRepo });
  const ok = actual === "allow";
  console.log(`${ok ? "PASS" : "FAIL"} hook uses input.cwd: expected=allow actual=${actual}`);
  if (!ok) failed += 1;
} finally {
  rmSync(tempRepo, { recursive: true, force: true });
}

if (failed) process.exit(1);
