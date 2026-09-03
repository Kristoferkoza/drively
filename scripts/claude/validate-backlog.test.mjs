#!/usr/bin/env node
import { selectNext, validateQueue } from "./validate-backlog.mjs";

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
check("rejects the retired done state", hasError(result, "spoza"), JSON.stringify(result.errors));

result = run(queue(row({ id: "L26-PANEL-01" })));
check("rejects the retired L26 prefix", hasError(result, "wzorca"), JSON.stringify(result.errors));

result = run(queue(row({ id: "panel-01" })));
check("rejects a lower-case id", hasError(result, "wzorca"), JSON.stringify(result.errors));

result = run(queue(row(), row()));
check("rejects a duplicated id", hasError(result, "zduplikowane"), JSON.stringify(result.errors));

result = run(queue(row({ outcome: "" })));
check("rejects an empty acceptance criterion", hasError(result, "pusta kolumna"), JSON.stringify(result.errors));

result = run(queue(row({ autonomy: "moze" })));
check("rejects an autonomy value outside the legend", hasError(result, "Bez człowieka"), JSON.stringify(result.errors));

result = run(queue(row({ gates: "podman,docker" })));
check("rejects an unknown gate", hasError(result, "Bramka"), JSON.stringify(result.errors));

result = run(queue(row({ gates: "playwright, podman" })));
check("rejects a space after the gate comma", hasError(result, "spacji po przecinku"), JSON.stringify(result.errors));

result = run(queue(row({ gates: "—" })));
check("accepts a row that needs no gate", result.errors.length === 0, JSON.stringify(result.errors));

result = run(queue(row()), noSpecs);
check("rejects a spec path that does not exist", hasError(result, "nie istnieje"), JSON.stringify(result.errors));

result = run(queue(row({ spec: "—" })), noSpecs);
check("accepts a row with no spec", result.errors.length === 0, JSON.stringify(result.errors));

// A finished task is deleted, so a dependency is satisfied exactly when its ID
// is gone. That inversion only holds if a named dependency really exists:
// otherwise a typo reads as "already done".
result = run(queue(row({ depends: "PROD-99" })));
check("rejects a dependency with no row of its own", hasError(result, "nie ma własnego wiersza"), JSON.stringify(result.errors));

result = run(queue(row({ id: "PROD-01", depends: "—" }), row({ id: "PANEL-01", depends: "PROD-01" })));
check("accepts a dependency that has its own row", result.errors.length === 0, JSON.stringify(result.errors));

result = run(queue(row({ id: "PROD-01", depends: "PANEL-01" }), row({ id: "PANEL-01", depends: "PROD-01" })));
check("rejects a dependency cycle", hasError(result, "cykl"), JSON.stringify(result.errors));

result = run(["## 1. Sekcja", "| ID | Stan | Zadanie | Zależy od | Spec | Bez człowieka | Bramki |", "|---|---|---|---|---|---|---|", row()].join("\n"));
check("rejects a header whose column drifted", hasError(result, "nagłówek tabeli"), JSON.stringify(result.errors));

result = run(["## 1. Sekcja", "brak tabeli"].join("\n"));
check("rejects a file with no task table", hasError(result, "brak choćby jednej tabeli"), JSON.stringify(result.errors));

// A legend table describing the columns must not be read as a header: its cells
// are backticked, which is what keeps `| \`ID\` | ... |` out of the check.
result = run(["| Kolumna | Znaczenie |", "|---|---|", "| `ID` | Identyfikator |", ...HEADER, row()].join("\n"));
check("ignores a backticked legend row", !hasError(result, "nagłówek tabeli"), JSON.stringify(result.errors));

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
check("warns when two rows are in progress at once", picked.warnings.some((warning) => warning.includes("2 zadań")), JSON.stringify(picked.warnings));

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

console.log(failed ? `${failed} FAILED` : "all checks passed");
process.exitCode = failed ? 1 : 0;
