#!/usr/bin/env node
import { gatesFromArgs, selectNext, validateQueue } from "./validate-backlog.mjs";

let failed = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed += 1;
}

const HEADER = [
  "| ID | Stan | Zadanie i kryterium ukończenia | Zależy od | Spec | Bez człowieka | Bramki |",
  "|---|---|---|---|---|---|---|",
];
const row = (overrides = {}) => {
  const cells = {
    id: "PANEL-01", stan: "⬜", outcome: "Pracownik zapisuje kursanta z panelu",
    depends: "—", spec: "pilot-2026.md", autonomy: "tak", gates: "podman",
    ...overrides,
  };
  return `| ${cells.id} | ${cells.stan} | ${cells.outcome} | ${cells.depends} | ${cells.spec} | ${cells.autonomy} | ${cells.gates} |`;
};
const queue = (...rows) => ["## 1. Sekcja", ...HEADER, ...rows].join("\n");
const allSpecs = { specExists: () => true };
const noSpecs = { specExists: () => false };
const run = (text, options = allSpecs) => validateQueue(text, options);
const hasError = (result, fragment) => result.errors.some((error) => error.includes(fragment));

let result = run(queue(row()));
check("accepts a well-formed row", result.errors.length === 0, JSON.stringify(result.errors));
check("counts the task", result.taskCount === 1);

result = run(queue(row({ stan: "✅" })));
check("rejects the retired done state", hasError(result, "is outside"), JSON.stringify(result.errors));

result = run(queue(row({ id: "L26-PANEL-01" })));
check("rejects the retired L26 prefix", hasError(result, "pattern"), JSON.stringify(result.errors));

result = run(queue(row({ id: "panel-01" })));
check("rejects a lower-case id", hasError(result, "pattern"), JSON.stringify(result.errors));

result = run(queue(row(), row()));
check("rejects a duplicated id", hasError(result, "duplicate"), JSON.stringify(result.errors));

result = run(queue(row({ outcome: "" })));
check("rejects an empty acceptance criterion", hasError(result, "empty task"), JSON.stringify(result.errors));

result = run(queue(row({ autonomy: "moze" })));
check("rejects an autonomy value outside the legend", hasError(result, "Bez człowieka"), JSON.stringify(result.errors));

result = run(queue(row({ gates: "podman,docker" })));
check("rejects an unknown gate", hasError(result, "Bramka"), JSON.stringify(result.errors));

result = run(queue(row({ gates: "playwright, podman" })));
check("rejects a space after the gate comma", hasError(result, "space after the comma"), JSON.stringify(result.errors));

result = run(queue(row({ gates: "—" })));
check("accepts a row that needs no gate", result.errors.length === 0, JSON.stringify(result.errors));

result = run(queue(row()), noSpecs);
check("rejects a spec path that does not exist", hasError(result, "does not exist"), JSON.stringify(result.errors));

result = run(queue(row({ spec: "—" })), noSpecs);
check("accepts a row with no spec", result.errors.length === 0, JSON.stringify(result.errors));

// A finished task is deleted, so a dependency is satisfied exactly when its ID
// is gone. That inversion only holds if a named dependency really exists:
// otherwise a typo reads as "already done".
result = run(queue(row({ depends: "PROD-99" })));
check("rejects a dependency with no row of its own", hasError(result, "has no row of its own"), JSON.stringify(result.errors));

result = run(queue(row({ id: "PROD-01", depends: "—" }), row({ id: "PANEL-01", depends: "PROD-01" })));
check("accepts a dependency that has its own row", result.errors.length === 0, JSON.stringify(result.errors));

result = run(queue(row({ id: "PROD-01", depends: "PANEL-01" }), row({ id: "PANEL-01", depends: "PROD-01" })));
check("rejects a dependency cycle", hasError(result, "cycle"), JSON.stringify(result.errors));

result = run(["## 1. Sekcja", "| ID | Stan | Zadanie | Zależy od | Spec | Bez człowieka | Bramki |", "|---|---|---|---|---|---|---|", row()].join("\n"));
check("rejects a header whose column drifted", hasError(result, "table header"), JSON.stringify(result.errors));

result = run(["## 1. Sekcja", "brak tabeli"].join("\n"));
check("rejects a file with no task table", hasError(result, "no task table"), JSON.stringify(result.errors));

// A legend table describing the columns must not be read as a header: its cells
// are backticked, which is what keeps `| \`ID\` | ... |` out of the check.
result = run(["| Kolumna | Znaczenie |", "|---|---|", "| `ID` | Identyfikator |", ...HEADER, row()].join("\n"));
check("ignores a backticked legend row", !hasError(result, "table header"), JSON.stringify(result.errors));

// Order in the file is the priority: nothing else sorts the list.
let picked = selectNext(queue(row({ id: "PROD-01" }), row({ id: "PANEL-01" })));
check("picks the first row in file order", picked.next.id === "PROD-01", JSON.stringify(picked.next));

picked = selectNext(queue(row({ id: "PROD-01", stan: "⛔" }), row({ id: "PANEL-01" })));
check("skips a blocked row", picked.next.id === "PANEL-01", JSON.stringify(picked.next));

picked = selectNext(queue(row({ id: "PROD-01", depends: "PANEL-01" }), row({ id: "PANEL-01" })));
check("skips a row whose dependency is still listed", picked.next.id === "PANEL-01", JSON.stringify(picked.next));

// Started work outranks anything untouched, wherever it sits: a half-finished
// task left behind costs more than a late one.
picked = selectNext(queue(row({ id: "PROD-01" }), row({ id: "PANEL-01", stan: "🟡" })));
check("prefers work already started", picked.next.id === "PANEL-01", JSON.stringify(picked.next));

picked = selectNext(queue(row({ id: "PROD-01", stan: "🟡" }), row({ id: "PANEL-01", stan: "🟡" })));
check("warns when two rows are in progress at once", picked.warnings.some((warning) => warning.includes("2 rows")), JSON.stringify(picked.warnings));

// A row waiting in its own open PR stays 🟡 only on that branch, so main still offers it.
picked = selectNext(queue(row({ id: "PROD-01" }), row({ id: "PANEL-01" })), { pominiete: ["PROD-01"] });
check("skips a row already waiting in an open PR", picked.next.id === "PANEL-01", JSON.stringify(picked.next));

picked = selectNext(queue(row({ id: "PROD-01" }), row({ id: "PANEL-01", depends: "PROD-01" })), { pominiete: ["PROD-01"] });
check("a skipped row still blocks the rows depending on it", picked.next === null, JSON.stringify(picked.next));

picked = selectNext(queue(row({ id: "PROD-01", autonomy: "nie" }), row({ id: "PANEL-01", autonomy: "tak" })), { autonomiczne: true });
check("an unattended run skips a row needing a human", picked.next.id === "PANEL-01", JSON.stringify(picked.next));

picked = selectNext(queue(row({ id: "PROD-01", autonomy: "częściowo" })), { autonomiczne: true });
check("an unattended run skips a partially autonomous row", picked.next === null, JSON.stringify(picked.next));

picked = selectNext(queue(row({ id: "PROD-01", autonomy: "częściowo" })));
check("an attended run takes a partially autonomous row", picked.next.id === "PROD-01", JSON.stringify(picked.next));

picked = selectNext(queue(row({ stan: "⛔" })));
check("reports no candidate rather than throwing", picked.next === null && picked.candidateCount === 0, JSON.stringify(picked));

picked = selectNext(queue(row({ id: "PROD-01", gates: "playwright,podman" })));
check("hands the gates over as a list", JSON.stringify(picked.next.gates) === JSON.stringify(["playwright", "podman"]), JSON.stringify(picked.next.gates));

picked = selectNext(queue(row({ id: "PROD-01", gates: "—" })));
check("hands over an empty gate list", JSON.stringify(picked.next.gates) === JSON.stringify([]), JSON.stringify(picked.next.gates));

// A session without an environment used to be handed the first row needing
// one, and its only move was to report a blockage and end the loop.
picked = selectNext(queue(row({ id: "PANEL-01", gates: "podman,playwright" }), row({ id: "QA-07", gates: "—" })), { dostepneBramki: [] });
check("a session with no environment skips a row needing one", picked.next.id === "QA-07", JSON.stringify(picked.next));

picked = selectNext(queue(row({ id: "PANEL-01", gates: "podman" }), row({ id: "QA-07", gates: "—" })), { dostepneBramki: ["podman"] });
check("a session with podman still takes the podman row first", picked.next.id === "PANEL-01", JSON.stringify(picked.next));

picked = selectNext(queue(row({ id: "PANEL-01", gates: "podman,playwright" })), { dostepneBramki: ["podman"] });
check("half the gates is not enough", picked.next === null, JSON.stringify(picked.next));

// No row and no row are the same answer to two different questions, and a
// session that cannot tell them apart stops for the wrong reason.
picked = selectNext(queue(row({ id: "PANEL-01", gates: "podman" })), { dostepneBramki: [] });
check("says how many rows the environment ruled out", picked.warnings.some((warning) => warning.includes("skipped 1")), JSON.stringify(picked.warnings));

picked = selectNext(queue(row({ id: "PANEL-01", gates: "podman" })));
check("stays quiet about gates when nobody asked", picked.warnings.length === 0 && picked.next.id === "PANEL-01", JSON.stringify(picked));

// The flag narrows the pick, so the count has to narrow with it: a caller
// reading the old number would think it had options it does not have.
picked = selectNext(queue(row({ id: "PANEL-01", gates: "podman" }), row({ id: "QA-07", gates: "—" })), { dostepneBramki: [] });
check("counts only the rows the session can start", picked.candidateCount === 1, JSON.stringify(picked.candidateCount));

picked = selectNext(queue(row({ id: "PANEL-01", gates: "podman" }), row({ id: "QA-07", gates: "—" })));
check("counts every candidate when no environment was declared", picked.candidateCount === 2, JSON.stringify(picked.candidateCount));

// Gates narrow, they do not reorder: a started row still outranks an untouched
// one, and only among the rows this session can actually start.
picked = selectNext(queue(row({ id: "QA-07", gates: "—" }), row({ id: "PANEL-01", stan: "🟡", gates: "podman" })), { dostepneBramki: [] });
check("does not resurrect a started row the session cannot run", picked.next.id === "QA-07", JSON.stringify(picked.next));

picked = selectNext(queue(row({ id: "QA-07" })), { planFor: (id) => (id === "QA-07" ? "plans/QA-07.md" : null) });
check("names the plan of the picked row", picked.next.plan === "plans/QA-07.md", JSON.stringify(picked.next));
check("says there is no plan when nobody wrote one", selectNext(queue(row())).next.plan === null);

// Every way of getting the flags wrong has to end in a message. Read as "flag
// absent" they turn filtering off and hand back the row they exist to skip,
// and the session cannot tell that from an empty queue.
let flags = gatesFromArgs(["--next"]);
check("no flag leaves every row in play", flags.dostepneBramki === null && !flags.error, JSON.stringify(flags));

flags = gatesFromArgs(["--next", "--bez-bramek"]);
check("--bez-bramek is the empty list", JSON.stringify(flags.dostepneBramki) === JSON.stringify([]), JSON.stringify(flags));

flags = gatesFromArgs(["--next", "--bramki", "podman,playwright"]);
check("--bramki takes a comma-separated list", JSON.stringify(flags.dostepneBramki) === JSON.stringify(["podman", "playwright"]), JSON.stringify(flags));

flags = gatesFromArgs(["--next", "--bramki"]);
check("refuses --bramki with nothing after it", flags.error?.includes("needs a list"), JSON.stringify(flags));

flags = gatesFromArgs(["--next", "--bramki", "--json"]);
check("does not swallow the next flag as a gate list", flags.error?.includes("needs a list"), JSON.stringify(flags));

flags = gatesFromArgs(["--next", "--bramki", "podmna"]);
check("refuses a misspelled gate instead of filtering everything out", flags.error?.includes("nieznana bramka"), JSON.stringify(flags));

flags = gatesFromArgs(["--next", "--bramki", "podman", "--bez-bramek"]);
check("refuses both flags at once", flags.error?.includes("exclude each other"), JSON.stringify(flags));

console.log(failed ? `${failed} FAILED` : "all checks passed");
process.exitCode = failed ? 1 : 0;
