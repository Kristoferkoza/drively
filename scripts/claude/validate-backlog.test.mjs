#!/usr/bin/env node
import { validateQueue } from "./validate-backlog.mjs";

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
const queue = (...rows) => [...HEADER, ...rows].join("\n");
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

// The queue said "slice 1/3, 2/3 i 3/4" — the total drifted mid-flight.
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

result = run(queue(row({ id: "L26-LIFE-01" }), row({ id: "L26-LIFE-01" })));
check("rejects a duplicate id", hasError(result, "zduplikowane"));

// `.../membership-lifecycle/02` — a literal ellipsis, no extension.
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

if (failed) {
  console.error(`${failed} validate-backlog test(s) failed`);
  process.exit(1);
}
console.log("All validate-backlog tests passed");
