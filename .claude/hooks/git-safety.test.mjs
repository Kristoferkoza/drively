#!/usr/bin/env node
import assert from "node:assert/strict";
import test from "node:test";
import { checkCommandSafety, checkReadOnlyAgent, commandWords, parseGit, splitCommands } from "./git-safety.mjs";

function context({ branch = "claude/x", heads = {} } = {}) {
  return { currentBranch: () => branch, prHead: (target) => heads[target] ?? "claude/x" };
}

function problems(command, options = {}) {
  return checkCommandSafety(command, context(options), { powershell: options.powershell });
}

function blocked(command, options) {
  assert.notDeepEqual(problems(command, options), [], `expected a block: ${command}`);
}

function allowed(command, options) {
  assert.deepEqual(problems(command, options), [], `expected no block: ${command}`);
}

test("splits compound commands but keeps a redirection whole", () => {
  const segments = splitCommands('cd x && git push -q -u origin claude/a 2>&1 | tail -3; echo "a;b"');
  assert.deepEqual(segments.map((segment) => commandWords(segment.tokens)[0]), ["cd", "git", "tail", "echo"]);
  assert.deepEqual(commandWords(segments[1].tokens), ["git", "push", "-q", "-u", "origin", "claude/a"]);
});

test("reads command substitutions, continuations and heredocs", () => {
  assert.equal(splitCommands('echo "$(git push origin main)"').some((segment) => segment.tokens[0] === "git"), true);
  const continued = splitCommands("gh pr merge 5 --squash \\\n  --subject 'x (#5)'");
  assert.equal(continued.length, 1);
  const heredoc = splitCommands("git commit -F - <<'EOF'\nfeat: x\nEOF\ngit status");
  assert.equal(heredoc.length, 2);
  assert.equal(heredoc[0].heredocs[0].body, "feat: x");
});

test("parses git global options", () => {
  assert.deepEqual(parseGit(["git", "-C", "dir", "-c", "a=b", "--no-pager", "push", "origin"]), {
    configs: ["a=b"],
    directory: "dir",
    subcommand: "push",
    args: ["origin"],
  });
});

test("allows every push form the delivery loop uses", () => {
  for (const command of [
    "git push -q -u origin claude/debt-29-x 2>&1 | tail -3",
    "git push -u origin claude/x",
    "git push origin --delete claude/x",
    "git push -q origin --delete claude/x 2>/dev/null || true",
    "git push",
    "git push -q",
    "git push -q -u origin HEAD",
    'git -C "$R" push 2>&1',
    "git push --dry-run origin main",
  ]) allowed(command);
});

test("blocks pushes that land outside claude/*", () => {
  blocked("git push origin main");
  blocked("git push origin HEAD:main");
  blocked("git push origin claude/x:main");
  blocked("git push origin claude/x:refs/heads/master");
  blocked("git push origin --delete main");
  blocked("git push origin :main");
  blocked("git push origin v1.0.0:refs/tags/v1.0.0");
  blocked("git push https://example.com/other.git claude/x");
  blocked("git push", { branch: "main" });
  blocked("git push -u origin HEAD", { branch: "main" });
});

test("blocks forced and guard-skipping pushes in every spelling", () => {
  blocked("git push --force origin claude/x");
  blocked("git push origin claude/x --force");
  blocked("git push -uf origin claude/x");
  blocked("git push --force-with-lease origin claude/x");
  blocked("git push origin +claude/x");
  blocked("git push --no-verify origin claude/x");
  blocked("git push --mirror origin");
  blocked("git -C . push -f origin claude/x");
  blocked("cd repo && timeout 30 git push origin main");
  blocked("FOO=1 git push origin main");
});

test("sees pushes and merges hidden behind a shell or an interpreter", () => {
  blocked("bash -c 'git push origin main'");
  blocked("sh -c \"git push --force origin claude/x\"");
  blocked("eval git push origin main");
  blocked(`node -e "require('child_process').execSync('gh pr merge 5 --admin')"`);
  // Editing a file that merely mentions the command is not running it.
  allowed(`node -e "fs.writeFileSync('a.md', 'run gh pr merge 5 --squash')"`);
  allowed('grep -n "git push origin main" .claude/skills/x.md');
});

test("keeps the pre-push hook switched on", () => {
  blocked("git config core.hooksPath /dev/null");
  blocked("git config --unset core.hooksPath");
  blocked("git -c core.hooksPath=/tmp/empty push origin claude/x");
  blocked("git -c alias.x=!rm commit");
  allowed("git config --get core.hooksPath");
  allowed("git config core.hooksPath");
  allowed(`node -e "const rules = JSON.parse(s); console.log(rules.filter((r) => r.includes('git push')))"`);
  blocked(`node -e "require('child_process').execFileSync('git', ['push', 'origin', 'main'])"`);
  allowed("git -c core.autocrlf=false status");
  allowed('git -c user.name=K commit -m "chore: x"');
});

test("guards merges into main", () => {
  allowed('gh pr merge 1766 --squash --subject "fix(payments): x (#1766)"');
  allowed('gh pr merge 5 --squash --subject "docs: x (#5)" --body-file body.md 2>&1 | tail -5');
  allowed("gh pr merge 5 --repo Kristoferkoza/drively --squash --subject 'a (#5)'");
  blocked("gh pr merge 5 --squash");
  blocked('gh pr merge 5 --merge --subject "x"');
  blocked('gh pr merge 5 --rebase --subject "x"');
  blocked('gh pr merge 5 --squash --admin --subject "x"');
  blocked('gh pr merge 5 --squash --delete-branch --subject "x"');
  allowed('gh pr merge 5 --squash --subject "x (#5)" --delete-branch=false');
  blocked('gh pr merge 5 --squash --subject "x" --repo other/repo');
  blocked('gh pr merge 7 --squash --subject "x (#7)"', { heads: { 7: "feature/someone-else" } });
});

test("folds history only on claude/* and merges into main only fast-forward", () => {
  allowed("git reset --soft main");
  allowed('git reset --soft "$(git merge-base HEAD origin/main)"');
  blocked("git reset --soft HEAD~3", { branch: "main" });
  allowed("git merge -q --no-edit origin/main 2>&1");
  allowed("git merge --ff-only origin/main", { branch: "main" });
  blocked("git merge claude/x", { branch: "main" });
  blocked("git filter-branch --tree-filter x HEAD");
});

test("blocks gh commands that hand out the credential or change the repository", () => {
  blocked("gh auth token");
  blocked("gh repo delete Kristoferkoza/drively --yes");
  blocked("gh secret list");
  blocked("gh release create v1");
  allowed("gh pr view 5 --json headRefName");
  allowed("gh repo view");
});

test("keeps a read-only subagent to reads", () => {
  for (const command of [
    "git log --oneline -20 -- apps/web",
    "git diff origin/main...HEAD --stat 2>&1 | head -50",
    "gh pr diff 1559",
    'rg -n "has_school_permission" apps/backend | head',
    "cd apps/web && grep -rn 'readMutation' src | wc -l",
    "git branch --show-current",
    "node scripts/claude/validate-backlog.mjs --next --autonomiczne --json",
    "sed -n '1,80p' CLAUDE.md",
    "find apps -name '*.py' -path '*permissions*'",
    "ls -la .claude/agents > /dev/null",
  ]) assert.deepEqual(checkReadOnlyAgent(command), [], command);
  for (const command of [
    "gh pr diff 1559 > pr1559.diff",
    "git checkout -b claude/x",
    "git commit -m x",
    "git branch -D claude/x",
    "sed -i 's/a/b/' x.md",
    "find . -name '*.pyc' -delete",
    "node -e \"require('fs').writeFileSync('a','b')\"",
    "node scripts/claude/validate-file-length.mjs --write-baseline",
    "pnpm nx test web",
    "tee notes.md",
    "rm -rf .claude/runtime",
    "gh pr merge 5 --squash --subject x",
    "git diff --no-index /etc/hosts x",
  ]) assert.notDeepEqual(checkReadOnlyAgent(command), [], command);
  assert.deepEqual(checkReadOnlyAgent("Get-ChildItem apps | Select-Object Name", { powershell: true }), []);
  assert.notDeepEqual(checkReadOnlyAgent("Set-Content a.txt x", { powershell: true }), []);
});

test("reads PowerShell commands, where a backtick escapes", () => {
  blocked("git push origin main; Write-Output done", { powershell: true });
  allowed("git push -u origin claude/x | Out-Null", { powershell: true });
  allowed('Write-Output "a`nb"; git status', { powershell: true });
});
