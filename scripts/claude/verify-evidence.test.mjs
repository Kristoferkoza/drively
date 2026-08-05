#!/usr/bin/env node
import { collectEvidence, verifyEvidence } from "./verify-evidence.mjs";

let failed = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed += 1;
}

const HEADER = [
  "| ID | P | Stan | Slice | N3 | Wynik i kryterium akceptacji | Depends-on | Spec | Cap | Dowód |",
  "|---|---|---|---|---|---|---|---|---|---|",
];
const row = (id, stan, proof) =>
  `| ${id} | P0 | ${stan} | — | tak | Wynik | none | — | — | ${proof} |`;
const queue = (...rows) => ["## 4. Faza 0 — baseline", ...HEADER, ...rows].join("\n");
const archive = (...entries) => entries.join("\n");
const entry = (id, proof) => [`## ${id}`, "", "**Dowód:** " + proof, ""].join("\n");

const MAIN_COMMIT = "a".repeat(40);
const STACK_COMMIT = "b".repeat(40);
const graph = (overrides = {}) => ({
  pullRequests: new Map([
    [10, { state: "MERGED", mergeCommit: MAIN_COMMIT, base: "main", head: "claude/bottom" }],
    [11, { state: "MERGED", mergeCommit: STACK_COMMIT, base: "claude/bottom", head: "claude/top" }],
    [12, { state: "CLOSED", mergeCommit: "", base: "main", head: "claude/abandoned" }],
    [13, { state: "MERGED", mergeCommit: STACK_COMMIT, base: "main", head: "claude/rewritten" }],
    [14, { state: "MERGED", mergeCommit: STACK_COMMIT, base: "claude/gone", head: "claude/orphan" }],
    [15, { state: "MERGED", mergeCommit: STACK_COMMIT, base: "claude/rewritten", head: "claude/stacked-on-sand" }],
    [16, { state: "OPEN", mergeCommit: "", base: "main", head: "claude/in-flight" }],
    ...(overrides.pullRequests ?? []),
  ]),
  mainCommits: new Set([MAIN_COMMIT]),
  ...overrides.graph,
});

// Reading the archive only, or the queue cell only, each misses half the rows:
// archived tasks keep their proof under the heading, live ones keep it inline.
const both = collectEvidence(
  queue(row("L26-ONE-01", "✅", "Zrealizowane — [archiwum](zrealizowane-2026.md#l26-one-01)"), row("L26-TWO-01", "✅", "Slice 1/1 (#10)")),
  archive(entry("L26-ONE-01", "Dostarczone w #10.")),
);
check("evidence is read from the archive entry", both[0].refs.join() === "10");
check("evidence is read from the queue cell", both[1].refs.join() === "10");
check("a row without an archive entry is still collected", both[1].archived === false);

const open = collectEvidence(queue(row("L26-ONE-01", "🟡", "Slice 1/2 (#10)")), "");
check("rows that are not closed are out of scope", open.length === 0);

// L26-STD-06 is the row whose subject is pull request numbers, so its criterion
// has to name the dead one it replaced. A criterion is not evidence: reading it
// as evidence failed the audit on a number the entry was written to disown.
const quoting = collectEvidence(
  queue(row("L26-ONE-01", "✅", "Zrealizowane — [archiwum](zrealizowane-2026.md#l26-one-01)")),
  ["## L26-ONE-01", "", "**Wynik:** `#12` ustąpiło `#10`", "", "**Dowód:** Slice 1/1 (#10)", ""].join("\n"),
);
check("a pull request quoted in the criterion is not read as evidence", quoting[0].refs.join() === "10");

const headless = collectEvidence(
  queue(row("L26-ONE-01", "✅", "Zrealizowane — [archiwum](zrealizowane-2026.md#l26-one-01)")),
  ["## L26-ONE-01", "", "Dostarczone w #10.", ""].join("\n"),
);
check("an entry without the proof heading is still read whole", headless[0].refs.join() === "10");

const verdict = (proof) => verifyEvidence(collectEvidence(queue(row("L26-ONE-01", "✅", proof)), ""), graph());

check("a closed row with no number is rejected", verdict("Zrealizowane").errors.some((e) => e.includes("cites no pull request")));
check("a merged pull request on main passes", verdict("Slice 1/1 (#10)").errors.length === 0);
check("a closed pull request is rejected", verdict("Slice 1/1 (#12)").errors.some((e) => e.includes("is CLOSED, not MERGED")));
check("a merge commit missing from main is rejected", verdict("Slice 1/1 (#13)").errors.some((e) => e.includes("not an ancestor of main")));
check("an unknown number is rejected", verdict("Slice 1/1 (#99)").errors.some((e) => e.includes("not a pull request")));

// The stack is the reason this is a graph walk and not one ancestry test: nine
// slices of L26-STD-02 merged into each other, and only the bottom touched main.
check("a stacked pull request passes through its base", verdict("Slice 2/2 (#11)").errors.length === 0);
const orphan = verdict("Slice 1/1 (#14)").errors;
check("a stack merged into a branch with no pull request is rejected", orphan.some((e) => e.includes("#14 merged into claude/gone, a branch with no pull request of its own")));
// The reason the base failed travels up, so the report says which slice of the
// stack is the one that never reached main.
check("a stack whose base never landed names both ends", verdict("Slice 1/1 (#15)").errors.some((e) => e.includes("#15 is stacked on #13 merged as")));

const cyclic = verifyEvidence(collectEvidence(queue(row("L26-ONE-01", "✅", "Slice 1/1 (#20)")), ""), {
  pullRequests: new Map([
    [20, { state: "MERGED", mergeCommit: STACK_COMMIT, base: "claude/b", head: "claude/a" }],
    [21, { state: "MERGED", mergeCommit: STACK_COMMIT, base: "claude/a", head: "claude/b" }],
  ]),
  mainCommits: new Set([MAIN_COMMIT]),
});
check("a cycle of stacked pull requests terminates", cyclic.errors.some((e) => e.includes("closes a cycle")));

// A slice writes its own pull request number into the row it closes, so on that
// branch the number is still open and the check must not read that as a lie.
const inFlight = (branch) =>
  verifyEvidence(collectEvidence(queue(row("L26-ONE-01", "✅", "Slice 1/1 (#16)")), ""), graph({ graph: { pendingBranch: branch } }));
check("an open pull request is rejected from another branch", inFlight("claude/elsewhere").errors.some((e) => e.includes("#16 is OPEN, not MERGED")));
check("the pull request being written passes on its own branch", inFlight("claude/in-flight").errors.length === 0);
check("the open number is reported, not swallowed", inFlight("claude/in-flight").pending.join() === "16");

const counted = verifyEvidence(
  collectEvidence(queue(row("L26-ONE-01", "✅", "Slice 1/1 (#10)"), row("L26-TWO-01", "✅", "Slice 1/1 (#10) i #11")), ""),
  graph(),
);
check("every closed row is counted once", counted.rows === 2);
check("a number cited twice is counted once", counted.cited === 2);

console.log(failed === 0 ? "verify-evidence: all checks passed" : `verify-evidence: ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
