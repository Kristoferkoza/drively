#!/usr/bin/env node
// Lets an analysis turn merge its own PR only when it appends well-formed rows, with no long dash, to
// the "Do decyzji" table of the proposals file; anything else needs the owner.
// Usage: node scripts/claude/validate-proposals-append.mjs [--base <ref>]
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

import { EM_DASH } from "./validate-no-em-dash.mjs";

export const PROPOSALS = "docs/backlog/propozycje.md";
export const OPEN_SECTION = "## Do decyzji";
export const KINDS = ["duplikat", "usterka", "izolacja", "higiena", "zależność"];
const ROW = new RegExp(
  `^\\| (P-\\d{8}-\\d+) \\| (?:${KINDS.join("|")}) \\| [^|]+ \\| [^|]+ \\| [A-Z]+ \\| \\d{4}-\\d{2}-\\d{2} \\|$`,
);

/** Line numbers (1-based, in the new file) of every line the patch adds, and whether it removes any. */
export function readPatch(patch) {
  const added = [];
  let removed = 0;
  let next = null;
  for (const line of String(patch).split("\n")) {
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
    if (hunk) {
      next = Number(hunk[1]);
    } else if (next === null) {
      // File headers (`+++ b/...`, `--- a/...`) exist only before the first hunk; inside one, `+++x` is added text.
      continue;
    } else if (line.startsWith("+")) {
      added.push({ number: next, text: line.slice(1) });
      next += 1;
    } else if (line.startsWith("-")) {
      removed += 1;
    }
  }
  return { added, removed };
}

/** The 1-based line range of the "Do decyzji" section in `text`, heading excluded. */
export function openSectionRange(text) {
  const lines = String(text).split("\n");
  const start = lines.indexOf(OPEN_SECTION);
  if (start === -1) return null;
  const nextHeading = lines.findIndex((line, index) => index > start && line.startsWith("## "));
  return { first: start + 2, last: nextHeading === -1 ? lines.length : nextHeading };
}

export function checkProposalsAppend({ changedFiles, patch, text }) {
  const errors = [];
  const others = changedFiles.filter((file) => file !== PROPOSALS);
  if (others.length) errors.push(`only ${PROPOSALS} may change, also changed: ${others.join(", ")}`);

  const { added, removed } = readPatch(patch);
  if (removed) errors.push(`${removed} existing line(s) removed or edited; a turn only appends`);
  if (!added.length) errors.push("no row added");

  const range = openSectionRange(text);
  if (!range) errors.push(`section "${OPEN_SECTION}" is missing`);

  const lines = String(text).split("\n");
  const duplicates = new Set();
  for (const { number, text: line } of added) {
    const nr = ROW.exec(line)?.[1];
    if (!nr) {
      errors.push(`line ${number} is not a proposal row: ${line.slice(0, 80)}`);
    } else if (range && (number < range.first || number > range.last)) {
      errors.push(`line ${number} is outside "${OPEN_SECTION}"`);
    } else if (!lines[number - 2]?.startsWith("|")) {
      // A row not directly under the table renders as a stray paragraph.
      errors.push(`line ${number} does not continue the table`);
    }
    // Anywhere in the file, so a number "Odrzucone" still names is not reissued either.
    if (nr && String(text).match(new RegExp(`${nr}(?!\\d)`, "g")).length > 1) duplicates.add(nr);
    if (line.includes(EM_DASH)) errors.push(`line ${number} has a long dash; use a comma, a colon or a full stop`);
  }
  if (duplicates.size) errors.push(`duplicate Nr: ${[...duplicates].join(", ")}`);

  return errors;
}

function git(args) {
  const result = spawnSync("git", args, { encoding: "utf8" });
  if (result.status !== 0) throw new Error(`git ${args.join(" ")}: ${result.stderr.trim()}`);
  return result.stdout;
}

function main(argv) {
  const baseIndex = argv.indexOf("--base");
  const base = baseIndex >= 0 ? argv[baseIndex + 1] : "origin/main";
  const changedFiles = git(["diff", "--name-only", `${base}...HEAD`]).split("\n").filter(Boolean);
  const patch = git(["diff", "-U0", `${base}...HEAD`, "--", PROPOSALS]);
  // The committed file, which is what merges, not whatever the working tree holds.
  const text = git(["show", `HEAD:${PROPOSALS}`]).replace(/\r\n/g, "\n");

  const errors = checkProposalsAppend({ changedFiles, patch, text });
  for (const error of errors) console.error(`ERROR: ${error}`);
  console.log(`PROPOSALS_APPEND rows=${readPatch(patch).added.length} errors=${errors.length}`);
  if (errors.length) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
