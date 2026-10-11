#!/usr/bin/env node
// Tests for the proposals append gate. A plain Node script, non-zero exit on failure.
import assert from "node:assert/strict";

import { EM_DASH } from "./validate-no-em-dash.mjs";
import { PROPOSALS, checkProposalsAppend, openSectionRange, readPatch } from "./validate-proposals-append.mjs";

let failures = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`PASS ${name}`);
  } catch (err) {
    failures++;
    console.error(`FAIL ${name}: ${err.message}`);
  }
}

const HEADER = [
  "# Propozycje z analiz",
  "",
  "## Do decyzji",
  "",
  "| Nr | Rodzaj | Znalezisko i proponowane kryterium | Dowód | Prefiks | Data |",
  "|---|---|---|---|---|---|",
];
const ROW_A = "| P-20260925-1 | duplikat | **Dwie kopie X.** Jeden pomocnik. | `a.py:1` | WZOR | 2026-09-25 |";
const ROW_B = "| P-20260925-2 | usterka | **Brak zakresu Y.** Filtr szkoły. | `b.py:9` | QA | 2026-09-25 |";
const TAIL = ["", "## Odrzucone", "", "- Stary objaw: powód."];

const fileWith = (...rows) => [...HEADER, ...rows, ...TAIL].join("\n");
const appendPatch = (line, ...rows) =>
  [`--- a/${PROPOSALS}`, `+++ b/${PROPOSALS}`, `@@ -${line - 1},0 +${line},${rows.length} @@`, ...rows.map((row) => `+${row}`)].join(
    "\n",
  );

test("accepts rows appended to the open section", () => {
  const errors = checkProposalsAppend({
    changedFiles: [PROPOSALS],
    patch: appendPatch(7, ROW_A, ROW_B),
    text: fileWith(ROW_A, ROW_B),
  });
  assert.deepEqual(errors, []);
});

test("accepts a dependency finding, whose evidence is an advisory", () => {
  const row = "| P-20260929-1 | zależność | **Podatność w X.** Podnieść do 1.2.3. | `GHSA-aaaa-bbbb-cccc` | NARZ | 2026-09-29 |";
  const errors = checkProposalsAppend({
    changedFiles: [PROPOSALS],
    patch: appendPatch(7, row),
    text: fileWith(row),
  });
  assert.deepEqual(errors, []);
});

test("rejects a change to any other file", () => {
  const errors = checkProposalsAppend({
    changedFiles: [PROPOSALS, "docs/backlog/zadania.md"],
    patch: appendPatch(7, ROW_A),
    text: fileWith(ROW_A),
  });
  assert.match(errors.join("\n"), /zadania\.md/);
});

test("rejects an edited or removed line", () => {
  const patch = [`--- a/${PROPOSALS}`, `+++ b/${PROPOSALS}`, "@@ -7 +7 @@", `-${ROW_A}`, `+${ROW_B}`].join("\n");
  const errors = checkProposalsAppend({ changedFiles: [PROPOSALS], patch, text: fileWith(ROW_B) });
  assert.match(errors.join("\n"), /removed or edited/);
});

test("rejects a row appended outside the open section", () => {
  const text = [...HEADER, ...TAIL, ROW_A].join("\n");
  const errors = checkProposalsAppend({ changedFiles: [PROPOSALS], patch: appendPatch(11, ROW_A), text });
  assert.match(errors.join("\n"), /outside "## Do decyzji"/);
});

test("rejects a malformed row and an unknown kind", () => {
  const bad = "| P-20260925-1 | pomysł | coś | `a.py:1` | WZOR | 2026-09-25 |";
  const errors = checkProposalsAppend({ changedFiles: [PROPOSALS], patch: appendPatch(7, bad), text: fileWith(bad) });
  assert.match(errors.join("\n"), /not a proposal row/);
});

test("rejects a long dash in an appended row", () => {
  const dashed = ROW_A.replace("Jeden pomocnik.", `Jeden pomocnik ${EM_DASH} wspólny.`);
  const errors = checkProposalsAppend({ changedFiles: [PROPOSALS], patch: appendPatch(7, dashed), text: fileWith(dashed) });
  assert.deepEqual(errors, ["line 7 has a long dash; use a comma, a colon or a full stop"]);
});

test("checks an added line that starts with ++ instead of skipping it as a header", () => {
  const errors = checkProposalsAppend({
    changedFiles: [PROPOSALS],
    patch: appendPatch(7, ROW_A, "++tekst"),
    text: fileWith(ROW_A, "++tekst"),
  });
  assert.match(errors.join("\n"), /line 8 is not a proposal row: \+\+tekst/);
});

test("counts a removed line that starts with -- instead of skipping it as a header", () => {
  const patch = [`--- a/${PROPOSALS}`, `+++ b/${PROPOSALS}`, "@@ -7 +7 @@", "---tekst", `+${ROW_A}`].join("\n");
  const errors = checkProposalsAppend({ changedFiles: [PROPOSALS], patch, text: fileWith(ROW_A) });
  assert.match(errors.join("\n"), /1 existing line\(s\) removed or edited/);
});

test("rejects a Nr used twice", () => {
  const twin = ROW_B.replace("P-20260925-2", "P-20260925-1");
  const errors = checkProposalsAppend({
    changedFiles: [PROPOSALS],
    patch: appendPatch(8, twin),
    text: fileWith(ROW_A, twin),
  });
  assert.match(errors.join("\n"), /duplicate Nr: P-20260925-1/);
});

test("rejects a Nr that Odrzucone still names", () => {
  const text = [...HEADER, ROW_A, "", "## Odrzucone", "", "- `P-20260925-1`: powód."].join("\n");
  const errors = checkProposalsAppend({ changedFiles: [PROPOSALS], patch: appendPatch(7, ROW_A), text });
  assert.deepEqual(errors, ["duplicate Nr: P-20260925-1"]);
});

test("does not read P-20260925-10 as a second P-20260925-1", () => {
  const ten = ROW_B.replace("P-20260925-2", "P-20260925-10");
  const errors = checkProposalsAppend({ changedFiles: [PROPOSALS], patch: appendPatch(8, ROW_A), text: fileWith(ten, ROW_A) });
  assert.deepEqual(errors, []);
});

test("rejects a row in the section that does not continue the table", () => {
  const text = [...HEADER, "", ROW_A, ...TAIL].join("\n");
  const errors = checkProposalsAppend({ changedFiles: [PROPOSALS], patch: appendPatch(8, ROW_A), text });
  assert.deepEqual(errors, ["line 8 does not continue the table"]);
});

test("rejects an empty branch", () => {
  const errors = checkProposalsAppend({ changedFiles: [], patch: "", text: fileWith() });
  assert.match(errors.join("\n"), /no row added/);
});

test("reads added line numbers from the hunk header", () => {
  const { added, removed } = readPatch(appendPatch(9, ROW_A, ROW_B));
  assert.deepEqual(
    added.map((line) => line.number),
    [9, 10],
  );
  assert.equal(removed, 0);
});

test("the open section ends before the next heading", () => {
  assert.deepEqual(openSectionRange(fileWith(ROW_A)), { first: 4, last: 8 });
});

if (failures) {
  console.error(`${failures} test(s) failed`);
  process.exit(1);
}
