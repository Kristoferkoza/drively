#!/usr/bin/env node
// Test titles are English (`docs/development/language-convention.md`), the same
// as identifiers and commit messages. The three language guards read only
// interface copy, so twenty-two Polish e2e titles sat beside English ones with
// nothing to notice. This reads every `test(`, `describe(` and `it(` title under
// `e2e/**` and `apps/*/tests/**` with the word list of
// `apps/backend/tests/test_copy_language.py` turned round: a Polish diacritic
// settles it, otherwise more Polish function words than English ones. A title
// built from a variable is out of reach, the same way it is there.
//
// Usage:
//   node scripts/claude/validate-test-title-language.mjs [--json]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOTS = ["e2e", ...["web", "mobile", "backend"].map((app) => `apps/${app}/tests`)];
const SOURCE = /\.(ts|tsx|js|jsx|mjs)$/;

// The two lists of `test_copy_language.py`. `to`, `a`, `on`, `by` and `no` are
// missing from the English one on purpose: each is also a Polish word.
const ENGLISH = new RegExp(
  "\\b(the|and|of|for|with|from|your|you|this|that|are|not|next|previous|choose|go" +
    "|week|month|day|year|preview|selected|today|close|open|save|cancel|delete|search" +
    "|loading|error|page|zoom|in|out|controls|expand|collapse|show|hide|toggle|edit|add" +
    "|remove|view|back|is|was|has|have|been|cannot|must|already|invalid|valid|required" +
    "|missing|please|only|an|it|when|after|before|does|could|should|would|because" +
    "|again|another|enter|provide|value|field|allowed|exceeds|least|maximum|minimum" +
    "|found|exists|expected|unable|failed|denied|forbidden|unknown|too|empty|blank)\\b",
  "gi",
);
const POLISH_LETTERS = /[ąćęłńóśźż]/i;
const POLISH_WORDS = new RegExp(
  "\\b(i|w|z|na|do|jest|nie|się|lub|albo|oraz|dla|od|po|przez|tylko|bez|brak|ten|ta" +
    "|jak|masz|twoj\\w*|dni|rok|tygodnie|zamkniete|zrobione)\\b",
  "gi",
);

// An English title quoting a Polish label (`hides "Umów jazdę" for a suspended
// course`) is correct, so quoted spans are not the title's own words.
const QUOTED = /"[^"\n]*"|'[^'\n]*'|„[^”\n]*”|`[^`\n]*`/g;

/** A Polish letter settles it; otherwise more Polish function words than English ones. */
export function readsAsPolish(title) {
  const own = title.replace(QUOTED, " ");
  if (POLISH_LETTERS.test(own)) return true;
  const polish = own.match(POLISH_WORDS)?.length ?? 0;
  const english = own.match(ENGLISH)?.length ?? 0;
  return polish > english;
}

// `test.describe(`, `it.each(`, `test.skip(` and the bare forms; the title is the
// first argument when it is a literal, with template holes blanked to a space.
const TITLE = /\b(?:test|describe|it)(?:\.(?:describe|only|skip|fixme|step|each|serial|parallel))*\s*\(\s*(['"`])((?:\\.|(?!\1)[^\\\n])*)\1/g;

/** Every literal title in a source file, with the 1-based line it starts on. */
export function* titlesIn(text) {
  for (const match of text.matchAll(TITLE)) {
    const title = match[2].replace(/\$\{[^}]*\}/g, " ");
    const line = text.slice(0, match.index).split("\n").length;
    yield { title, line };
  }
}

function* sourceFiles(root, relative) {
  const full = path.join(root, relative);
  let entries;
  try {
    entries = fs.readdirSync(full, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const child = path.posix.join(relative, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "node_modules") yield* sourceFiles(root, child);
    } else if (SOURCE.test(entry.name)) {
      yield child;
    }
  }
}

export function validateTestTitles({ root = process.cwd(), files, read } = {}) {
  const load = read ?? ((relative) => fs.readFileSync(path.join(root, relative), "utf8"));
  const scanned = files ?? ROOTS.flatMap((entry) => [...sourceFiles(root, entry)]);
  const offenders = [];
  let titles = 0;
  for (const file of scanned) {
    for (const { title, line } of titlesIn(load(file))) {
      titles += 1;
      if (readsAsPolish(title)) offenders.push({ file, line, title });
    }
  }
  return { offenders, files: scanned.length, titles };
}

function main() {
  const result = validateTestTitles();
  if (process.argv.includes("--json")) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    for (const { file, line, title } of result.offenders) {
      console.error(`ERROR: Polish test title: ${file}:${line}  "${title}"`);
    }
    console.log(`TEST_TITLE_LANGUAGE files=${result.files} titles=${result.titles} errors=${result.offenders.length}`);
  }
  if (result.offenders.length) process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
