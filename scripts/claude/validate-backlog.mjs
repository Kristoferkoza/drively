#!/usr/bin/env node
// Structural validation of the task list (docs/backlog/zadania.md).
//
// The list is the only thing standing between an agent session and doing the
// wrong work: it decides what is next and whether it is blocked. Nothing else in
// the repository checks it, a docs-only diff clears `required-checks.mjs
// --files` with no gate at all, so a broken Spec path, a dependency on an ID
// that does not exist, or a status typo reaches the agent unchallenged.
//
// Usage:
//   node scripts/claude/validate-backlog.mjs [--file <path>] [--json]
//   node scripts/claude/validate-backlog.mjs --next [--autonomiczne] [--json]
//     [--bramki podman,playwright | --bez-bramek]
//
// `--bramki` names the environment the session really has and `--bez-bramek`
// says it has none. Neither flag means no filtering, which is what every caller
// predating them gets.
import fs from "node:fs";
import path from "node:path";

export const STATUSES = ["⬜", "🟡", "⛔"];
export const AUTONOMY = ["tak", "częściowo", "nie"];
export const GATES = ["podman", "playwright", "mobile-toolchain"];
export const COLUMNS = [
  "ID",
  "Stan",
  "Zadanie i kryterium ukończenia",
  "Zależy od",
  "Spec",
  "Bez człowieka",
  "Bramki",
];

// `PROD-01`, `QA-11`. No `L26-` era prefix: the list outlived the launch it was
// named after, and the section a row sits in already says what it is about.
const ID_PATTERN = /^[A-Z]+-\d{2}$/;

// Markdown escapes a literal pipe inside a cell as `\|`, so a naive split on
// "|" turns `grep KYC\|NIP` into three columns. Split on unescaped pipes only,
// then unescape.
const cell = (row) => row
  .split(/(?<!\\)\|/)
  .slice(1, -1)
  .map((item) => item.replace(/\\\|/g, "|").trim());

// Detection is deliberately looser than validation: anything ID-shaped in the
// first column is picked up and then judged by ID_PATTERN, so a leftover
// `L26-PANEL-01` is reported rather than skipped for not looking canonical
// enough. Hence the repeating group: a two-hyphen id must still be recognised.
// Prose cells in the owner-decision table carry spaces and backticked legend
// cells start with a backtick, so neither is mistaken for a task.
const isTaskRow = (row) => /^\|\s*[A-Za-z][A-Za-z0-9]*(?:-[A-Za-z0-9]+)+\s*\|/.test(row);

export function parseQueue(text) {
  const rows = [];
  String(text).split(/\r?\n/).forEach((line, index) => {
    if (!isTaskRow(line)) return;
    rows.push({ line: index + 1, cells: cell(line), raw: line, position: rows.length });
  });
  return rows;
}

export function validateQueue(text, { specExists, file = "zadania.md" }) {
  const errors = [];
  const rows = parseQueue(text);
  const add = (line, message) => errors.push(`${file}:${line}: ${message}`);

  // A header that drifts from the column order turns every downstream index
  // into a different field without any visible break.
  const headers = String(text).split(/\r?\n/)
    .map((line, index) => ({ line: index + 1, cells: cell(line) }))
    .filter(({ cells }) => cells[0] === "ID");
  for (const header of headers) {
    if (JSON.stringify(header.cells) !== JSON.stringify(COLUMNS)) {
      add(header.line, `table header must read: ${COLUMNS.join(" | ")}`);
    }
  }
  if (!headers.length) errors.push(`${file}: no task table at all`);

  const ids = new Set();
  for (const { line, cells } of rows) {
    if (cells.length !== COLUMNS.length) {
      add(line, `row has ${cells.length} columns, expected ${COLUMNS.length}`);
      continue;
    }
    const [id, status, outcome, dependsOn, spec, autonomy, gates] = cells;

    if (!ID_PATTERN.test(id)) add(line, `ID "${id}" does not match the <PREFIX>-<NN> pattern`);
    if (ids.has(id)) add(line, `duplicate ID "${id}"`);
    ids.add(id);

    if (!STATUSES.includes(status)) add(line, `status "${status}" is outside ${STATUSES.join(" ")}`);
    if (!outcome) add(line, "empty task and completion criterion column");
    if (!AUTONOMY.includes(autonomy)) add(line, `"Bez człowieka" = "${autonomy}" is outside ${AUTONOMY.join("/")}`);

    // "Zależne od PANEL-02" as prose, `panel-02` in lower case, `QA-04/05` as
    // two ids in one token: none of these resolve, and none of them announce
    // that they do not.
    if (dependsOn !== "—") {
      for (const dependency of dependsOn.split(",").map((item) => item.trim()).filter(Boolean)) {
        if (!ID_PATTERN.test(dependency)) add(line, `"Zależy od" = "${dependency}" must be a full ID or "—"`);
      }
    }

    if (spec !== "—") {
      const target = spec.split("#")[0];
      if (!specExists(target)) add(line, `Spec "${target}" does not exist`);
    }

    // Explicit on every row on purpose. The previous list inferred the gate from
    // the ID prefix, so an unrecognised prefix silently resolved to `podman` and
    // a web task ran in an environment with no browser.
    if (gates !== "—") {
      if (/,\s/.test(gates)) add(line, `Bramki "${gates}" must not have a space after the comma, the parser cuts the list short`);
      for (const item of gates.split(",").map((entry) => entry.trim()).filter(Boolean)) {
        if (!GATES.includes(item)) add(line, `Bramka "${item}" is outside ${GATES.join("/")}`);
      }
    }
  }

  // A finished task is deleted, so a dependency is satisfied exactly when its ID
  // is gone from the file. That only holds if every ID still named actually
  // exists: otherwise a typo reads as "already done" and the selector hands out
  // work whose groundwork was never laid.
  const graph = new Map();
  for (const { line, cells } of rows) {
    if (cells.length !== COLUMNS.length) continue;
    const [id, , , dependsOn] = cells;
    const dependencies = dependsOn === "—" ? [] : dependsOn.split(",").map((item) => item.trim()).filter(Boolean);
    graph.set(id, dependencies);
    for (const dependency of dependencies) {
      if (ID_PATTERN.test(dependency) && !ids.has(dependency)) {
        add(line, `"Zależy od" = "${dependency}" has no row of its own; a finished task is deleted together with the references to it`);
      }
    }
  }

  // "First unblocked ID" never terminates on a cycle.
  const state = new Map();
  const walk = (id, trail) => {
    if (state.get(id) === "done") return;
    if (state.get(id) === "open") {
      errors.push(`dependency cycle: ${[...trail, id].join(" → ")}`);
      return;
    }
    state.set(id, "open");
    for (const dependency of graph.get(id) ?? []) {
      if (graph.has(dependency)) walk(dependency, [...trail, id]);
    }
    state.set(id, "done");
  };
  for (const id of graph.keys()) walk(id, []);

  return { taskCount: rows.length, errors };
}

const parseGates = (cell) =>
  cell === "—" ? [] : cell.split(",").map((item) => item.trim()).filter(Boolean);

// Order in the file is the priority: a second column saying the same thing only
// drifts from it. The single exception is work already started, which outranks
// anything untouched no matter where it sits, because a half-finished task left
// behind is worse than a late one.
//
// `dostepneBramki` is what this session can actually run. `null` means the
// question was not asked and every row stays in play, which is what every
// caller predating the flag gets. A session without podman and without a
// browser used to be handed the first row needing both, and its only move was
// to report a blockage and end the loop. Two of the three sessions running
// this list have no environment by design, so that was not an edge case.
export function selectNext(text, { autonomiczne = false, dostepneBramki = null } = {}) {
  const rows = parseQueue(text).filter(({ cells }) => cells.length === COLUMNS.length);
  const warnings = [];

  const candidates = rows.filter(({ cells }) => {
    const [, status, , dependsOn, , autonomy] = cells;
    if (status === "⛔") return false;
    // A dependency still named is a dependency still open: finished rows are
    // deleted from the file and struck from every "Zależy od" that cited them.
    if (dependsOn !== "—") return false;
    if (autonomiczne && autonomy !== "tak") return false;
    return true;
  });

  const runnable =
    dostepneBramki === null
      ? candidates
      : candidates.filter(({ cells }) => parseGates(cells[6]).every((gate) => dostepneBramki.includes(gate)));

  // "Nothing I can run" and "the queue is dry" both come out as no row, and a
  // session that cannot tell them apart stops for the wrong reason. The count
  // is the only thing that separates them.
  const skipped = candidates.length - runnable.length;
  if (skipped > 0) {
    warnings.push(`skipped ${skipped} rows needing an environment this session does not have`);
  }

  const started = runnable.filter(({ cells }) => cells[1] === "🟡");
  const pool = started.length ? started : runnable;
  if (started.length > 1) {
    warnings.push(`${started.length} rows in progress at once: ${started.map(({ cells }) => cells[0]).join(", ")}`);
  }

  const next = pool.sort((a, b) => a.position - b.position)[0];
  if (!next) return { next: null, warnings, candidateCount: 0 };

  const [id, status, outcome, dependsOn, spec, autonomy, gates] = next.cells;
  return {
    next: {
      id,
      status,
      outcome,
      dependsOn,
      spec,
      autonomy,
      gates: parseGates(gates),
      line: next.line,
    },
    warnings,
    candidateCount: runnable.length,
  };
}

// Both flags are Polish, like `--autonomiczne` and unlike every other flag in
// this folder, because both of them name a column of the Polish list rather
// than a property of the script.
//
// Every way of getting them wrong ends in a message, never in silence. A
// misspelled gate would filter every row out, and `--bramki` written last with
// nothing after it reads as "flag absent" and turns filtering off. Both hand
// the session an answer it cannot tell from an empty queue, which is the exact
// failure this flag exists to remove.
export function gatesFromArgs(args) {
  const asked = args.includes("--bramki");
  const none = args.includes("--bez-bramek");
  const declared = args[args.indexOf("--bramki") + 1];

  if (asked && none) return { error: "--bramki and --bez-bramek exclude each other" };
  if (asked && (declared === undefined || declared.startsWith("--"))) {
    return { error: "--bramki needs a list, e.g. --bramki podman; a session without an environment uses --bez-bramek" };
  }
  if (none) return { dostepneBramki: [] };
  if (!asked) return { dostepneBramki: null };

  const dostepneBramki = parseGates(declared);
  const unknown = dostepneBramki.filter((gate) => !GATES.includes(gate));
  if (unknown.length) {
    return { error: `nieznana bramka ${unknown.join(", ")}, dozwolone: ${GATES.join(", ")}` };
  }
  return { dostepneBramki };
}

function main(argv) {
  const args = argv.slice(2);
  const value = (flag) => {
    const index = args.indexOf(flag);
    return index >= 0 ? args[index + 1] : undefined;
  };
  const json = args.includes("--json");
  const file = value("--file") ?? path.join(process.cwd(), "docs/backlog/zadania.md");
  if (!fs.existsSync(file)) {
    console.error(`ERROR: no such file ${file}`);
    process.exitCode = 1;
    return;
  }
  const text = fs.readFileSync(file, "utf8");

  const { dostepneBramki, error } = gatesFromArgs(args);
  if (error) {
    console.error(`ERROR: ${error}`);
    process.exitCode = 1;
    return;
  }

  if (args.includes("--next")) {
    const { next, warnings, candidateCount } = selectNext(text, {
      autonomiczne: args.includes("--autonomiczne"),
      dostepneBramki,
    });
    if (json) {
      console.log(JSON.stringify({ next, warnings, candidateCount }, null, 2));
    } else if (!next) {
      console.log("no row meets the criteria");
    } else {
      console.log(next.id);
      for (const warning of warnings) console.error(`WARNING: ${warning}`);
    }
    // 3, not 1: an unattended turn has to tell "the list is empty" (stop, report
    // the queue is dry) apart from "the list is broken" (stop, print the errors).
    // One shared code makes a dry queue look like a corrupt one.
    if (!next) process.exitCode = 3;
    return;
  }

  const root = path.dirname(path.resolve(file));
  const { taskCount, errors } = validateQueue(text, {
    specExists: (spec) => fs.existsSync(path.resolve(root, spec)),
    file: path.basename(file),
  });
  if (json) {
    console.log(JSON.stringify({ taskCount, errors }, null, 2));
  } else {
    for (const error of errors) console.error(error);
    console.log(`BACKLOG rows=${taskCount} errors=${errors.length}`);
  }
  if (errors.length) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1].replace(/\\/g, "/")}`).href) {
  main(process.argv);
}
