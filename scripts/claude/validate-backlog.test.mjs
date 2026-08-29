#!/usr/bin/env node
import { references, selectNext, splitArchive, validateQueue } from "./validate-backlog.mjs";

let failed = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed += 1;
}

const HEADER = [
  "| ID | P | Stan | Slice | N3 | Wynik i kryterium akceptacji | Depends-on | Spec | Cap | Dowód |",
  "|---|---|---|---|---|---|---|---|---|---|",
];
const row = (overrides = {}) => {
  const cells = {
    id: "L26-LIFE-01", p: "P0", stan: "🟡", slice: "1/3", n3: "tak",
    outcome: "Membership status enum", depends: "none", spec: "refactor-life.md", cap: "—", proof: "d838e91f",
    ...overrides,
  };
  return `| ${cells.id} | ${cells.p} | ${cells.stan} | ${cells.slice} | ${cells.n3} | ${cells.outcome} | ${cells.depends} | ${cells.spec} | ${cells.cap} | ${cells.proof} |`;
};
// Every task row lives under an `##` section, and the section decides its place
// in the executive order, so the fixture carries one too.
const queue = (...rows) => ["## 4. Faza 0, baseline", ...HEADER, ...rows].join("\n");
const section = (heading, ...rows) => [`## ${heading}`, ...HEADER, ...rows].join("\n");
const allSpecs = { specExists: () => true };
const noSpecs = { specExists: () => false };
const run = (text, options = allSpecs) => validateQueue(text, options);
const hasError = (result, fragment) => result.errors.some((error) => error.includes(fragment));

let result = run(queue(row()));
check("accepts a well-formed row", result.errors.length === 0, JSON.stringify(result.errors));
check("counts the task", result.taskCount === 1);

result = run(queue(row({ stan: "🟠" })));
check("rejects a status outside the legend", hasError(result, "spoza"), JSON.stringify(result.errors));

for (const id of ["L26-MOB-L01", "L26-MOB-I03", "L26-THEORY-L02", "L26-SUPPORT-01"]) {
  result = run(queue(row({ id })));
  check(`accepts sub-family id ${id}`, !hasError(result, "wzorca"), JSON.stringify(result.errors));
}
for (const id of ["L26-life-01", "LIFE-01", "L26-LIFE-1", "L26-LIFE-01a"]) {
  result = run(queue(row({ id })));
  check(`rejects malformed id ${id}`, result.errors.length > 0, JSON.stringify(result.errors));
}

result = run(queue(row({ p: "P9" })));
check("rejects an unknown priority", hasError(result, "priorytet"));

// The queue said "slice 1/3, 2/3 i 3/4", the total drifted mid-flight.
result = run(queue(row({ slice: "1/?" })));
check("rejects an unknown slice total", hasError(result, "Slice"), JSON.stringify(result.errors));
result = run(queue(row({ slice: "4/3" })));
check("rejects a slice above its total", hasError(result, "poza zakresem"));
result = run(queue(row({ slice: "—" })));
check("accepts an em dash for single-slice work", result.errors.length === 0, JSON.stringify(result.errors));

// `n` counts slices merged to main, so it must agree with Stan. `⬜ | 4/4`
// claims "nothing is done" and "all four are done" in the same row.
result = run(queue(row({ stan: "⬜", slice: "4/4" })));
check("rejects an untouched task claiming merged slices", hasError(result, "musi być 0/4"), JSON.stringify(result.errors));
result = run(queue(row({ stan: "⬜", slice: "0/4" })));
check("accepts an untouched multi-slice task as 0/N", result.errors.length === 0, JSON.stringify(result.errors));
result = run(queue(row({ stan: "✅", slice: "1/3" })));
check("rejects a closed task with slices left", hasError(result, "musi mieć 3/3"), JSON.stringify(result.errors));
result = run(queue(row({ stan: "🟡", slice: "1/3" })));
check("accepts work in progress at 1/3", result.errors.length === 0, JSON.stringify(result.errors));

// `🟡` means started and unfinished, so both ends of the range contradict it and
// each lies in its own direction: `3/3` hides a finished row inside the queue,
// `0/3` calls an untouched row started.
result = run(queue(row({ stan: "🟡", slice: "3/3" })));
check("rejects work in progress with every slice merged", hasError(result, "every slice is merged"), JSON.stringify(result.errors));
result = run(queue(row({ stan: "🟡", slice: "0/3" })));
check("rejects work in progress with no slice merged", hasError(result, "no slice is merged"), JSON.stringify(result.errors));
result = run(queue(row({ stan: "🟡", slice: "2/3" })));
check("accepts work in progress between its ends", result.errors.length === 0, JSON.stringify(result.errors));

result = run(queue(row({ n3: "" })));
check("rejects a missing N3 gate", hasError(result, "N3"));

// Today's queue writes dependencies as prose, short ids and two-in-one tokens.
result = run(queue(row({ depends: "LIFE-01" })));
check("rejects a short dependency id", hasError(result, "pełnym ID"), JSON.stringify(result.errors));
result = run(queue(row({ depends: "Zależne od DATA-02" })));
check("rejects prose in Depends-on", hasError(result, "pełnym ID"));
result = run(queue(row({ depends: "L26-DOC-02/03" })));
check("rejects two ids in one token", hasError(result, "pełnym ID"));
result = run(queue(row({ depends: "L26-GHOST-01" })));
check("rejects a dependency with no row of its own", hasError(result, "nie ma własnego wiersza"));

result = run(queue(
  row({ id: "L26-LIFE-01", depends: "L26-LIFE-02" }),
  row({ id: "L26-LIFE-02", depends: "L26-LIFE-01" }),
));
check("detects a dependency cycle", hasError(result, "cykl"), JSON.stringify(result.errors));

result = run(queue(
  row({ id: "L26-LIFE-01", depends: "none" }),
  row({ id: "L26-LIFE-02", depends: "L26-LIFE-01" }),
));
check("accepts a resolvable dependency", result.errors.length === 0, JSON.stringify(result.errors));

// L26-AUD-02 carried `Depends-on: L26-AUD-01` as provenance rather than as a
// precondition, and was the only closed row in the file standing on an open one.
const closed = (id, proof, depends = "none") => row({ id, stan: "✅", slice: "3/3", proof, depends });
result = run(queue(row({ id: "L26-LIFE-01" }), closed("L26-LIFE-02", "Slice 3/3 (#42)", "L26-LIFE-01")));
check("rejects a closed row depending on an open one", hasError(result, "cannot stand on an unclosed one"), JSON.stringify(result.errors));
result = run(queue(closed("L26-LIFE-01", "Slice 3/3 (#41)"), closed("L26-LIFE-02", "Slice 3/3 (#42)", "L26-LIFE-01")));
check("accepts a closed row depending on a closed one", result.errors.length === 0, JSON.stringify(result.errors));

// Proof that is prose is a claim; the number is what makes it checkable. The row
// keeps its number in the queue until it is archived, so both hops count.
const archived = (id, proof) => [`## ${id}`, "", `**Dowód:** ${proof}`, ""].join("\n");
const withArchive = (text) => ({ ...allSpecs, archiveText: text });
const linkRow = closed("L26-LIFE-01", "Zrealizowane, [archiwum](zrealizowane-2026.md#l26-life-01)");

result = run(queue(closed("L26-LIFE-01", "Zrealizowane")));
check("rejects a closed row citing no pull request", hasError(result, "no pull request number"), JSON.stringify(result.errors));
result = run(queue(closed("L26-LIFE-01", "Slice 3/3 (#42)")));
check("accepts a closed row citing its pull request inline", result.errors.length === 0, JSON.stringify(result.errors));
result = run(queue(linkRow), withArchive(archived("L26-LIFE-01", "Dostarczone w #42.")));
check("accepts a closed row whose number lives in the archive", result.errors.length === 0, JSON.stringify(result.errors));
result = run(queue(linkRow), withArchive(archived("L26-LIFE-01", "Dostarczone `d838e91f`.")));
check("rejects an archive entry carrying only a sha", hasError(result, "no pull request number"), JSON.stringify(result.errors));

check("markdown anchors are not pull request numbers", references("[archiwum](file.md#l26-one-01)").length === 0);
check("numbers are collected once and sorted", references("#11 i #10, znowu #11").join() === "10,11");
check("five digits are not a pull request number", references("#12345").length === 0);
check("an archive entry runs to the next heading",
  splitArchive([archived("L26-ONE-01", "#10"), archived("L26-TWO-01", "#11")].join("\n")).get("L26-ONE-01").includes("#10"));

result = run(queue(row({ id: "L26-LIFE-01" }), row({ id: "L26-LIFE-01" })));
check("rejects a duplicate id", hasError(result, "zduplikowane"));

// `.../membership-lifecycle/02`, a literal ellipsis, no extension.
result = run(queue(row({ spec: ".../membership-lifecycle/02" })), noSpecs);
check("rejects a spec path that does not resolve", hasError(result, "nie istnieje"), JSON.stringify(result.errors));
result = run(queue(row({ spec: "refactor-life.md#life-01" })), { specExists: (spec) => spec === "refactor-life.md" });
check("resolves a spec anchor to its file", result.errors.length === 0, JSON.stringify(result.errors));

result = run(queue(row({ cap: "cap:pdoman" })));
check("rejects a typo in a capability name", hasError(result, "spoza"), JSON.stringify(result.errors));
result = run(queue(row({ cap: "cap:playwright, podman" })));
check("rejects a space after the comma in a cap tag", hasError(result, "spacji"), JSON.stringify(result.errors));
result = run(queue(row({ cap: "cap:playwright,podman" })));
check("accepts a well-formed cap tag", result.errors.length === 0, JSON.stringify(result.errors));

// Phase 1.5 prefixes were unknown to the heuristic, so nine web tasks quietly
// asked for podman and would have skipped browser QA.
result = run(queue(row({ id: "L26-ZZZ-01" })));
check("rejects a prefix unknown to the capability heuristic", hasError(result, "PREFIX_CAPABILITIES"), JSON.stringify(result.errors));

result = run([
  "| ID | P | Stan | Wynik | Zależność / dowód | Sesja |",
  "|---|---|---|---|---|---|",
  row(),
].join("\n"));
check("rejects a drifted table header", hasError(result, "nagłówek tabeli"), JSON.stringify(result.errors));

result = run(HEADER.join("\n"));
check("accepts a queue with a header and no tasks yet", result.errors.length === 0 && result.taskCount === 0);

// A short row must be reported, not crash the dependency pass on undefined.
result = run(queue("| L26-OLD-01 | P0 | ⬜ | Stary format bez nowych kolumn | Ten dokument | S00 |"));
check("reports a short row instead of throwing", hasError(result, "kolumn"), JSON.stringify(result.errors));

// Evidence cells quote greps like `KYC\|NIP`; a naive split on "|" reads that
// as extra columns and drops the row from the id set, cascading into bogus
// "dependency has no row" errors elsewhere.
result = run(queue(row({ proof: String.raw`grep \`KYC\|NIP\|REGON\` → 0` })));
check("treats an escaped pipe as cell content, not a column break", result.errors.length === 0, JSON.stringify(result.errors));

// A section holding tasks but missing from EXECUTION_ORDER would sort last
// without anyone deciding that, so it is an error rather than a default.
//
// The phase number here has to be one no real section uses. It was 15 until the
// mobile design system redesign took that number, at which point this test
// quietly began asserting the opposite of what it means.
result = run(section("27. Faza 99, nowa", row({ stan: "⬜", slice: "0/3" })));
check("rejects a section with no place in the executive order", hasError(result, "EXECUTION_ORDER"), JSON.stringify(result.errors));

// --- selectNext -------------------------------------------------------------

const pick = (text, options) => selectNext(text, options).next?.id ?? null;

check("picks the only selectable row",
  pick(queue(row({ id: "L26-STD-06", stan: "⬜", slice: "0/2" }))) === "L26-STD-06");

check("returns nothing when the queue is exhausted",
  pick(queue(row({ stan: "✅", slice: "3/3" }))) === null);

check("skips a gated row",
  pick(queue(
    row({ id: "L26-PAY-09", stan: "⛔", slice: "0/1" }),
    row({ id: "L26-SEC-10", stan: "⬜", slice: "0/1" }),
  )) === "L26-SEC-10");

check("skips a row whose dependency is not closed",
  pick(queue(
    row({ id: "L26-STD-07", stan: "⬜", slice: "0/1", depends: "L26-STD-08" }),
    row({ id: "L26-STD-08", stan: "⬜", slice: "0/1" }),
  )) === "L26-STD-08");

check("takes a row whose dependency is closed",
  pick(queue(
    row({ id: "L26-STD-06", stan: "✅", slice: "2/2" }),
    row({ id: "L26-STD-07", stan: "⬜", slice: "0/1", depends: "L26-STD-06" }),
  )) === "L26-STD-07");

// `--n3` answers "can an agent finish this alone". `częściowo` cannot be
// finished alone, so an unattended loop would select it, park it half-done and
// select it again on the next turn.
const gated = queue(
  row({ id: "L26-AUD-01", stan: "⬜", slice: "0/2", n3: "nie" }),
  row({ id: "L26-HYG-12", stan: "⬜", slice: "0/2", n3: "częściowo" }),
  row({ id: "L26-SEC-10", stan: "⬜", slice: "0/1", n3: "tak" }),
);
check("without --n3 takes the row a human would have to finish", pick(gated) === "L26-AUD-01");
check("--n3 skips both nie and częściowo", pick(gated, { n3: true }) === "L26-SEC-10");

check("started work outranks new work in the same section",
  pick(queue(
    row({ id: "L26-SEC-10", stan: "⬜", slice: "0/1", p: "P0" }),
    row({ id: "L26-SEC-11", stan: "🟡", slice: "1/3", p: "P1" }),
  )) === "L26-SEC-11");

check("priority breaks the tie inside a section",
  pick(queue(
    row({ id: "L26-SEC-11", stan: "⬜", slice: "0/1", p: "P2" }),
    row({ id: "L26-SEC-10", stan: "⬜", slice: "0/1", p: "P0" }),
  )) === "L26-SEC-10");

// §21 forbids taking the side track ahead of an unblocked phase task, which is
// exactly what a global "started work first" rule selects.
check("the side track never outranks a phase, even when started",
  pick([
    section("4. Faza 0, baseline", row({ id: "L26-STD-06", stan: "⬜", slice: "0/2", p: "P0" })),
    section("21. Porządki w kodzie po audycie 2026-07-30", row({ id: "L26-HYG-01", stan: "🟡", slice: "1/2", p: "P2" })),
  ].join("\n")) === "L26-STD-06");

// Phase 13 ships before phase 12: today nobody can sign up from a phone, and
// hardening a release nobody can enter is the wrong order.
check("phase 13 comes before phase 12",
  pick([
    section("16. Faza 12, hardening i premiera", row({ id: "L26-OPER-03", stan: "⬜", slice: "0/1", p: "P0" })),
    section("22. Faza 13, parytet aplikacji mobilnej", row({ id: "L26-MOB-C01", stan: "⬜", slice: "0/3", p: "P1" })),
  ].join("\n")) === "L26-MOB-C01");

check("phase 14 is taken only when nothing else is left",
  pick([
    section("23. Faza 14, dług zakresowy", row({ id: "L26-DOC-09", stan: "⬜", slice: "0/2", p: "P0" })),
    section("21. Porządki w kodzie po audycie 2026-07-30", row({ id: "L26-HYG-02", stan: "⬜", slice: "0/1", p: "P3" })),
  ].join("\n")) === "L26-HYG-02");

// Left selectable, this row is handed to the loop again on every turn.
const stuck = selectNext(queue(
  row({ id: "L26-PAY-05", stan: "🟡", slice: "2/2" }),
  row({ id: "L26-SEC-10", stan: "⬜", slice: "0/1" }),
));
check("skips a started row whose every slice is merged", stuck.next?.id === "L26-SEC-10");
check("and says why on stderr", stuck.warnings.some((warning) => warning.includes("L26-PAY-05")), JSON.stringify(stuck.warnings));

if (failed) {
  console.error(`${failed} validate-backlog test(s) failed`);
  process.exit(1);
}
console.log("All validate-backlog tests passed");
