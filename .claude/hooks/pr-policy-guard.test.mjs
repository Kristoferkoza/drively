#!/usr/bin/env node
import assert from "node:assert/strict";
import test from "node:test";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { classify, flagValue, inspect, tokenize } from "./pr-policy-guard.mjs";

const HOOK = path.join(path.dirname(fileURLToPath(import.meta.url)), "pr-policy-guard.mjs");
const noValidator = () => null;

function check(command, { files = {}, validate = noValidator } = {}) {
  return inspect({
    command,
    cwd: "/repo",
    readFile: (_cwd, file) => files[file] ?? "",
    validate,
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
