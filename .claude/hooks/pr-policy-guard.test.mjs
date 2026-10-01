#!/usr/bin/env node
import assert from "node:assert/strict";
import test from "node:test";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { classify, flagValue, inspect, tokenize } from "./pr-policy-guard.mjs";

const HOOK = path.join(path.dirname(fileURLToPath(import.meta.url)), "pr-policy-guard.mjs");
const noValidator = () => null;

const onClaudeBranch = { currentBranch: () => "claude/x", prHead: () => "claude/x" };

function check(command, { files = {}, validate = noValidator } = {}) {
  return inspect({
    command,
    cwd: "/repo",
    readFile: (_cwd, file) => files[file] ?? "",
    validate,
    context: onClaudeBranch,
  });
}

function runHook(command, tool_name = "Bash") {
  return spawnSync(process.execPath, [HOOK], {
    input: JSON.stringify({ tool_name, tool_input: { command }, cwd: process.cwd() }),
    encoding: "utf8",
  });
}

test("tokenizes quoted values", () => {
  assert.deepEqual(tokenize('git commit -m "two words" --amend'), ["git", "commit", "-m", "two words", "--amend"]);
  assert.equal(flagValue(tokenize("gh pr create --base main"), "--base"), "main");
  assert.equal(flagValue(tokenize("gh pr create --base=develop"), "--base"), "develop");
});

test("only guards publishing commands", () => {
  assert.equal(classify("git commit -m 'x'"), "commit");
  assert.equal(classify("gh pr create --fill"), "pr-create");
  assert.equal(classify("gh pr edit 12 --body-file body.md"), "pr-edit");
  assert.equal(classify("git status --porcelain"), null);
  assert.deepEqual(check("pnpm nx test web"), []);
});

test("blocks the AI co-author trailer in a commit", () => {
  const problems = check('git commit -m "feat: add lesson filter\n\nCo-Authored-By: Claude <noreply@anthropic.com>"');
  assert.equal(problems.length, 1);
  assert.match(problems[0], /Co-Authored-By/);
});

test("blocks attribution hidden in a message file", () => {
  const problems = check("git commit -F .git/COMMIT_MSG", {
    files: { ".git/COMMIT_MSG": "feat: x\n\n🤖 Generated with [Claude Code](https://claude.ai/code)\n" },
  });
  assert.ok(problems.length >= 1);
  assert.ok(problems.some((problem) => /claude\.ai\/code/.test(problem)));
});

test("blocks an em dash in a PR body", () => {
  const problems = check('gh pr create --title "x" --body "Zamyka wiersz — dowód w kolejce"');
  assert.equal(problems.length, 1);
  assert.match(problems[0], /em dash/);
});

test("allows an en dash, which marks a range", () => {
  assert.deepEqual(check('gh pr create --title "x" --body "Zajęcia w godzinach 08:00–20:00"'), []);
});

test("blocks Polish in a commit message", () => {
  const problems = check('git commit -m "feat: dodaje filtr lekcji z płatnością"');
  assert.equal(problems.length, 1);
  assert.match(problems[0], /Polish text in a commit message/);
});

test("accepts an English commit message", () => {
  assert.deepEqual(check('git commit -m "feat(lessons): filter the roster by payment state"'), []);
});

test("accepts a Polish PR body, which is the convention", () => {
  const problems = check('gh pr create --body "## Cel\nZamyka wiersz L26-DOC-05 (slice 2/2)."');
  assert.deepEqual(problems, []);
});

test("surfaces a check-pr-content failure as the reason", () => {
  const problems = check('gh pr create --body "## Cel\nx"', {
    validate: () => "ERROR: missing metadata: Slice",
  });
  assert.equal(problems.length, 1);
  assert.match(problems[0], /missing metadata: Slice/);
});

test("passes the PR body and base through to the validator", () => {
  const seen = [];
  check('gh pr create --base develop --body-file pr.md', {
    files: { "pr.md": "## Cel\nZamyka wiersz." },
    validate: (args) => {
      seen.push(args);
      return null;
    },
  });
  assert.equal(seen.length, 1);
  assert.equal(seen[0].base, "develop");
  assert.match(seen[0].body, /Zamyka wiersz/);
});

test("does not call the validator when there is no body to check", () => {
  let called = false;
  check("gh pr create --fill", { validate: () => { called = true; return null; } });
  assert.equal(called, false);
});

test("exits 2 with the reason on stderr, and 0 otherwise", () => {
  const blocked = runHook('git commit -m "feat: x" -m "Co-Authored-By: Claude <x@y>"');
  assert.equal(blocked.status, 2);
  assert.match(blocked.stderr, /Blocked by PR\/commit policy/);

  const allowed = runHook('git commit -m "feat(web): add the payment filter"');
  assert.equal(allowed.status, 0);
  assert.equal(allowed.stderr, "");
});

test("ignores tools other than shells", () => {
  const result = runHook('git commit -m "Co-Authored-By: Claude"', "Read");
  assert.equal(result.status, 0);
});

test("checks only the publishing command, not a search beside it", () => {
  assert.deepEqual(check('grep -n "—" docs/x.md; git commit -m "docs: drop the long dash"'), []);
  assert.deepEqual(check('grep -rn "git commit" .claude/skills | head'), []);
  assert.equal(classify('grep -rn "gh pr create" .claude'), null);
});

test("sees a commit behind git's global options", () => {
  const problems = check('git -C . -c core.autocrlf=false commit -m "feat: dodaje filtr płatności"');
  assert.match(problems.join("\n"), /Polish text in a commit message/);
});

test("reads a message written by a heredoc earlier in the same command", () => {
  const problems = check("cat > msg.txt <<'EOF'\nfeat: x\n\nCo-Authored-By: Claude <a@b>\nEOF\ngit commit -F msg.txt");
  assert.match(problems.join("\n"), /Co-Authored-By/);
});

test("reads a commit message passed through a heredoc substitution", () => {
  const problems = check(`git commit -m "$(cat <<'EOF'\nfix(mobile): centre the row\n\nDodaje wyśrodkowanie.\nEOF\n)"`);
  assert.match(problems.join("\n"), /Polish text in a commit message/);
});

test("lets an English message quote a Polish label", () => {
  assert.deepEqual(check("git commit -F - <<'MSG'\nfix(mobile): centre the row on the \"Więcej\" screen\nMSG"), []);
  assert.deepEqual(check('git commit -m "fix(web): the `Następna jazda` banner reads the next lesson"'), []);
});

test("holds a squash subject to the git log rules", () => {
  assert.match(check('gh pr merge 5 --squash --subject "feat: dodaję filtr (#5)"').join("\n"), /Polish text/);
  assert.match(check('gh pr merge 5 --squash --subject "feat: a — b (#5)"').join("\n"), /em dash/);
  assert.deepEqual(check('gh pr merge 5 --squash --subject "feat(web): add the filter (#5)"'), []);
});

test("holds a PR title to English, since it becomes the commit subject", () => {
  assert.match(check('gh pr create --title "fix: popraw wyświetlanie" --body "## Cel\nx"').join("\n"), /PR title/);
  assert.deepEqual(check('gh pr create --title "fix(web): show the lesson list" --body "## Cel\nPoprawia listę."'), []);
});

test("blocks attribution in PR comments and reviews", () => {
  assert.match(check('gh pr comment 5 --body "Wygląda dobrze 🤖 Generated with [Claude Code]"').join("\n"), /footer|emoji/);
  assert.match(check('gh pr review 5 --approve --body "ok\n\nCo-Authored-By: Claude <a@b>"').join("\n"), /Co-Authored-By/);
});

test("reports structural problems from git-safety", () => {
  assert.match(check("git push origin claude/x:main").join("\n"), /claude\/\* branch/);
});

test("gives up when nobody closes stdin, instead of blocking the session", async () => {
  // The recorded failure: one run sat for 21 minutes against a 20 s harness
  // timeout. A hook that cannot read its input must let the command through.
  const child = spawn(process.execPath, [HOOK], { stdio: ["pipe", "pipe", "pipe"] });
  const started = Date.now();

  const status = await new Promise((resolve) => child.on("exit", resolve));
  const elapsed = Date.now() - started;

  assert.equal(status, 0, "an unanswered guard allows the command");
  assert.ok(elapsed < 15_000, `gave up after ${elapsed} ms, which must stay well under the harness timeout`);
});

test("gives up on a validator that hangs, and says so", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "guard-"));
  fs.mkdirSync(path.join(dir, "scripts", "claude"), { recursive: true });
  // A validator that never returns is the shape of the failure; the guard has to
  // survive it without the harness having to kill anything.
  fs.writeFileSync(
    path.join(dir, "scripts", "claude", "check-pr-content.mjs"),
    "setInterval(() => {}, 1000);\n",
  );

  const started = Date.now();
  const result = spawnSync(process.execPath, [HOOK], {
    input: JSON.stringify({
      tool_name: "Bash",
      tool_input: { command: 'gh pr create --base main --body "treść"' },
      cwd: dir,
    }),
    encoding: "utf8",
  });
  const elapsed = Date.now() - started;

  fs.rmSync(dir, { recursive: true, force: true });

  assert.equal(result.status, 0, "a validator that answered nothing blocks nothing");
  assert.match(result.stderr, /exceeded/, "the skip is stated, not silent");
  assert.ok(elapsed < 20_000, `took ${elapsed} ms, which must stay under the harness timeout`);
});
