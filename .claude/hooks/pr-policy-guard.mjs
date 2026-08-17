#!/usr/bin/env node
// Publication guard for `git commit` and `gh pr create|edit`.
//
// Two policies converge on the same moment - the command that pushes text out
// of this machine - and neither had a mechanism:
//
//   1. No AI attribution anywhere, and no em dash in externally visible prose.
//      `check-pr-content.mjs` already rejects a Co-Authored-By trailer, but only
//      when someone remembers to run it, and it never sees a commit message.
//   2. `check-pr-content.mjs` itself. It is the gate for the PR body contract
//      and the launch-2026 row, and a documented incident had its exit code
//      swallowed by a pipe, putting a broken queue row on main.
//
// So the hook runs the existing validator instead of restating it, and adds the
// checks no validator could make from a file alone. Unlike the language guard
// this one blocks: a commit or a PR is published state, and the cost of undoing
// one is a rewrite of history the repository forbids.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const VALIDATOR = "scripts/claude/check-pr-content.mjs";
// This hook runs before every shell command, so a hang here is a hang of the
// whole session. The harness has its own timeout and it is not enough: one run
// in the recorded window sat for 21 minutes against a 20 s limit, blocking the
// loop that long before the guarded command even started. Both unbounded waits
// this file had (the stdin read and the child validator) now carry their own
// deadline, and a deadline that fires lets the command through: the file's
// stance since it was written is that a guard which cannot answer must not
// become a wall.
const STDIN_DEADLINE_MS = 5_000;
const VALIDATOR_DEADLINE_MS = 10_000;
const POLISH_LETTER = /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/;
const ATTRIBUTION = [
  [/co-authored-by\s*:/i, "Co-Authored-By trailer"],
  [/claude\.ai\/code/i, "claude.ai/code link"],
  [/generated with \[?claude/i, "'Generated with Claude Code' footer"],
  [/\bclaude-session\s*:/i, "Claude-Session metadata"],
  [/🤖/u, "AI attribution emoji"],
];
const EM_DASH = /[—–]/;

// Minimal shell tokenizer: quotes group, whitespace separates. Enough to read
// the value of a flag, which is all this hook asks of the command line.
export function tokenize(command) {
  const tokens = [];
  let current = "";
  let quote = null;
  let started = false;
  for (const character of String(command ?? "")) {
    if (quote) {
      if (character === quote) quote = null;
      else current += character;
      continue;
    }
    if (character === '"' || character === "'") {
      quote = character;
      started = true;
      continue;
    }
    if (/\s/.test(character)) {
      if (started || current) tokens.push(current);
      current = "";
      started = false;
      continue;
    }
    current += character;
  }
  if (started || current) tokens.push(current);
  return tokens;
}

export function flagValue(tokens, ...names) {
  for (const [index, token] of tokens.entries()) {
    for (const name of names) {
      if (token === name) return tokens[index + 1];
      if (token.startsWith(`${name}=`)) return token.slice(name.length + 1);
    }
  }
  return undefined;
}

function readIfPresent(cwd, file) {
  if (!file) return "";
  try {
    return fs.readFileSync(path.resolve(cwd, file), "utf8");
  } catch {
    return "";
  }
}

export function classify(command) {
  if (/\bgh\s+pr\s+create\b/.test(command)) return "pr-create";
  if (/\bgh\s+pr\s+edit\b/.test(command)) return "pr-edit";
  if (/\bgit\s+commit\b/.test(command)) return "commit";
  return null;
}

function runValidator({ cwd, body, base }) {
  const validatorPath = path.resolve(cwd, VALIDATOR);
  if (!fs.existsSync(validatorPath)) return null;

  const temporary = path.join(os.tmpdir(), `pr-body-${process.pid}.md`);
  fs.writeFileSync(temporary, body, "utf8");
  try {
    const result = spawnSync(process.execPath, [validatorPath, "--base", base, "--body-file", temporary], {
      cwd,
      encoding: "utf8",
      // spawnSync blocks the event loop, so no timer of ours could interrupt it:
      // the deadline has to be the child's own or there is none at all.
      timeout: VALIDATOR_DEADLINE_MS,
      killSignal: "SIGKILL",
    });
    // A validator that ran out of time answered nothing, so it blocks nothing.
    if (result.error?.code === "ETIMEDOUT" || result.signal) {
      process.stderr.write(`pr-policy-guard: ${VALIDATOR} exceeded ${VALIDATOR_DEADLINE_MS} ms, skipped\n`);
      return null;
    }
    if (result.status === 0) return null;
    return (result.stderr || result.stdout || `${VALIDATOR} exited ${result.status}`).trim();
  } finally {
    fs.rmSync(temporary, { force: true });
  }
}

export function inspect({ command, cwd = process.cwd(), readFile = readIfPresent, validate = runValidator }) {
  const kind = classify(command);
  if (!kind) return [];

  const tokens = tokenize(command);
  const problems = [];

  // The whole command line, so a heredoc or a PowerShell here-string is covered
  // as well as `-m`; plus any file the command points at for its text.
  const messageFile = kind === "commit" ? flagValue(tokens, "-F", "--file") : flagValue(tokens, "--body-file", "-F");
  const fileText = readFile(cwd, messageFile);
  const haystack = `${command}\n${fileText}`;

  for (const [pattern, label] of ATTRIBUTION) {
    if (pattern.test(haystack)) problems.push(`${label} is forbidden in commits and pull requests`);
  }
  if (EM_DASH.test(haystack)) {
    problems.push("em dash (—) in published prose; use a comma, a colon, parentheses or a new sentence");
  }

  if (kind === "commit") {
    const inline = flagValue(tokens, "-m", "--message") ?? "";
    const message = `${inline}\n${fileText}`;
    if (POLISH_LETTER.test(message)) {
      problems.push("Polish text in a commit message; git log is English and the PR description is Polish");
    }
  } else {
    const body = flagValue(tokens, "--body") ?? fileText;
    if (body.trim()) {
      const failure = validate({ cwd, body, base: flagValue(tokens, "--base") ?? "main" });
      if (failure) problems.push(`${VALIDATOR}: ${failure}`);
    }
  }
  return problems;
}

// `for await (… of process.stdin)` never settles if nobody closes the stream,
// and this hook has no work to do until it does. The race turns "wait forever"
// into "give up and let the command through".
async function readStdin() {
  const collect = (async () => {
    let data = "";
    for await (const chunk of process.stdin) data += chunk;
    return data;
  })();

  let timer;
  const deadline = new Promise((resolve) => {
    timer = setTimeout(() => resolve(null), STDIN_DEADLINE_MS);
  });

  try {
    const data = await Promise.race([collect, deadline]);
    if (data === null) {
      process.stderr.write(`pr-policy-guard: no input within ${STDIN_DEADLINE_MS} ms, skipped\n`);
      return null;
    }
    return JSON.parse(data);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  const input = await readStdin();
  if (!["Bash", "PowerShell"].includes(String(input?.tool_name ?? ""))) return 0;

  const command = String(input?.tool_input?.command ?? "");
  const cwd = typeof input?.cwd === "string" && input.cwd.trim() ? input.cwd : process.cwd();

  let problems;
  try {
    problems = inspect({ command, cwd });
  } catch (error) {
    // A guard that crashes must not become a wall in front of every commit.
    process.stderr.write(`pr-policy-guard skipped: ${error.message}\n`);
    return 0;
  }
  if (!problems.length) return 0;

  process.stderr.write(`Blocked by PR/commit policy:\n${problems.map((line) => `  - ${line}`).join("\n")}\n`);
  return 2;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(await main());
