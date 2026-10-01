#!/usr/bin/env node
// Publication guard for every shell call: git-safety.mjs decides where a push lands and how a PR
// merges; this file adds the text rules (no AI attribution, no em dash, English in git log,
// check-pr-content.mjs on a PR body). It blocks, because undoing a publication rewrites history.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  checkCommandSafety,
  checkReadOnlyAgent,
  commandWords,
  isReadOnlyAgent,
  liveContext,
  parseGit,
  splitCommands,
} from "./git-safety.mjs";

const VALIDATOR = "scripts/claude/check-pr-content.mjs";
// This runs before every shell command, so both waits (stdin and the validator) carry their own
// deadline, and a deadline that fires lets the command through: a guard that cannot answer is no wall.
const STDIN_DEADLINE_MS = 5_000;
const VALIDATOR_DEADLINE_MS = 10_000;
const POLISH_LETTER = /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/;
const QUOTED_LABEL = /"[^"\n]*"|„[^”"\n]*[”"]|`[^`\n]*`/g;
const ATTRIBUTION = [
  [/co-authored-by\s*:/i, "Co-Authored-By trailer"],
  [/claude\.ai\/code/i, "claude.ai/code link"],
  [/generated with \[?claude/i, "'Generated with Claude Code' footer"],
  [/\bclaude-session\s*:/i, "Claude-Session metadata"],
  [/🤖/u, "AI attribution emoji"],
];
// The en dash stays allowed: language-convention.md keeps it for ranges such as 08:00–20:00.
const EM_DASH = /—/;
const GH_PR_KINDS = { create: "pr-create", edit: "pr-edit", merge: "pr-merge", comment: "pr-comment", review: "pr-review" };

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
  return flagValues(tokens, ...names)[0];
}

function flagValues(tokens, ...names) {
  const values = [];
  for (const [index, token] of tokens.entries()) {
    for (const name of names) {
      if (token === name && tokens[index + 1] !== undefined) values.push(tokens[index + 1]);
      else if (token.startsWith(`${name}=`)) values.push(token.slice(name.length + 1));
    }
  }
  return values;
}

// A message file named the way the shell names it: `$TEMP/x` and `~/x` expanded, and on Windows
// a POSIX path such as `/tmp/x` translated, because Git Bash's /tmp is not C:\tmp.
function readIfPresent(cwd, file) {
  if (!file) return "";
  let resolved = file
    .replace(/^~(?=\/)/, os.homedir())
    .replace(/\$\{?([A-Za-z_][A-Za-z0-9_]*)\}?/g, (whole, name) => process.env[name] ?? whole);
  if (process.platform === "win32" && resolved.startsWith("/")) {
    const translated = spawnSync("cygpath", ["-w", resolved], { encoding: "utf8", timeout: 2_000, windowsHide: true });
    if (translated.status === 0) resolved = translated.stdout.trim();
  }
  try {
    return fs.readFileSync(path.resolve(cwd, resolved), "utf8");
  } catch {
    return "";
  }
}

// The first simple command in the line that publishes text, with that command's segment.
function findPublication(command, options) {
  for (const segment of splitCommands(command, options)) {
    const words = commandWords(segment.tokens);
    const git = parseGit(words);
    if (git?.subcommand === "commit") return { kind: "commit", segment, args: git.args };
    if (git?.subcommand === "tag" && git.args.some((arg) => /^-[mFas]$|^--(message|file|annotate)/.test(arg))) {
      return { kind: "tag", segment, args: git.args };
    }
    if (/^gh(\.exe)?$/i.test(path.basename(words[0] ?? ""))) {
      if (words[1] === "pr" && GH_PR_KINDS[words[2]]) return { kind: GH_PR_KINDS[words[2]], segment, args: words.slice(3) };
      if (words[1] === "issue" && ["create", "comment", "edit"].includes(words[2])) return { kind: "issue", segment, args: words.slice(3) };
    }
  }
  return null;
}

export function classify(command) {
  return findPublication(command)?.kind ?? null;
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

export function inspect({
  command,
  cwd = process.cwd(),
  readFile = readIfPresent,
  validate = runValidator,
  context = liveContext(cwd),
  powershell = false,
  agentType = null,
}) {
  const problems = checkCommandSafety(command, context, { powershell });
  if (isReadOnlyAgent(agentType)) problems.push(...checkReadOnlyAgent(command, { powershell }));
  const publication = findPublication(command, { powershell });
  if (!publication) return problems;

  const { kind, segment, args } = publication;
  const allHeredocs = splitCommands(command, { powershell }).heredocs;
  const messageFlags = kind === "commit" || kind === "tag" ? ["-F", "--file"] : ["--body-file", "-F"];
  const messageFile = flagValue(args, ...messageFlags);
  // `-F -` reads the heredoc of this command; a file name may be written by a heredoc earlier in
  // the same line, which does not exist on disk yet when this hook runs.
  const fileText =
    messageFile === "-"
      ? segment.heredocs.map((heredoc) => heredoc.body).join("\n")
      : readFile(cwd, messageFile) ||
        allHeredocs.filter((heredoc) => messageFile && heredoc.target === messageFile).map((heredoc) => heredoc.body).join("\n");
  // The publishing command, every heredoc in the line, and the file it points at: not the rest of
  // the line, so a `grep` for a forbidden character beside a commit does not block the commit.
  const haystack = [segment.raw, ...allHeredocs.map((heredoc) => heredoc.body), fileText].join("\n");

  for (const [pattern, label] of ATTRIBUTION) {
    if (pattern.test(haystack)) problems.push(`${label} is forbidden in commits and pull requests`);
  }
  if (EM_DASH.test(haystack)) {
    problems.push("em dash (—) in published prose; use a comma, a colon, parentheses or a new sentence");
  }

  if (kind === "commit" || kind === "tag" || kind === "pr-merge") {
    const inline = kind === "pr-merge" ? flagValues(args, "--subject", "-t", "--body", "-b") : flagValues(args, "-m", "--message");
    // `-m "$(cat <<'EOF' … EOF)"` keeps the message in a heredoc the substitution reads.
    const heredocMessage = inline.some((value) => value.includes("<<")) ? allHeredocs.map((heredoc) => heredoc.body) : [];
    // An English message may quote a Polish label, as a comment may (language-convention.md).
    const message = [...inline, fileText, ...heredocMessage].join("\n").replace(QUOTED_LABEL, "");
    if (POLISH_LETTER.test(message)) {
      problems.push("Polish text in a commit message; git log is English and the PR description is Polish");
    }
  } else if (kind === "pr-create" || kind === "pr-edit") {
    // The title becomes the commit subject on main when the PR is squash-merged.
    const title = flagValues(args, "--title", "-t").join("\n").replace(QUOTED_LABEL, "");
    if (POLISH_LETTER.test(title)) problems.push("Polish text in a PR title; the title becomes the English commit subject on main");
    const body = flagValue(args, "--body") ?? fileText;
    if (body.trim()) {
      const failure = validate({ cwd, body, base: flagValue(args, "--base") ?? "main" });
      if (failure) problems.push(`${VALIDATOR}: ${failure}`);
    }
  }
  return [...new Set(problems)];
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
  const tool = String(input?.tool_name ?? "");
  if (!["Bash", "PowerShell"].includes(tool)) return 0;

  const command = String(input?.tool_input?.command ?? "");
  const cwd = typeof input?.cwd === "string" && input.cwd.trim() ? input.cwd : process.cwd();

  let problems;
  try {
    problems = inspect({ command, cwd, powershell: tool === "PowerShell", agentType: input?.agent_type ?? null });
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
