#!/usr/bin/env node
// Structural validation of the canonical queue (docs/backlog/launch-2026.md).
//
// The queue is the only thing standing between an agent session and doing the wrong
// work: it decides what is next, whether it is blocked, and whether it is
// already on main. Nothing else in the repository checks it — a docs-only diff
// clears `required-checks.mjs --files` with no gate at all — so a broken Spec
// path, a dependency on an ID that does not exist, or a status typo reaches the
// agent unchallenged.
//
// Usage:
//   node scripts/claude/validate-backlog.mjs [--file <path>] [--json]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { KNOWN_CAPABILITIES, hasKnownPrefix } from "./required-checks.mjs";

export const STATUSES = ["⬜", "🟡", "⛔", "✅"];
export const PRIORITIES = ["P0", "P1", "P2", "P3"];
export const N3_VALUES = ["tak", "częściowo", "nie"];
// `L26-<PREFIKS>-<NN>`, z opcjonalną literą podrodziny przed numerem dla
// epików mobilnych i teorii: L26-MOB-L01, L26-MOB-I03, L26-THEORY-L02.
const ID_PATTERN = /^L26-[A-Z]+-[A-Z]?\d{2}$/;
const COLUMNS = ["ID", "P", "Stan", "Slice", "N3", "Wynik i kryterium akceptacji", "Depends-on", "Spec", "Cap", "Dowód"];

// Markdown escapes a literal pipe inside a cell as `\|`, so a naive split on
// "|" turns `grep KYC\|NIP` into three columns. Split on unescaped pipes only,
// then unescape.
const cell = (row) => row
  .split(/(?<!\\)\|/)
  .slice(1, -1)
  .map((item) => item.replace(/\\\|/g, "|").trim());

// Anything ID-shaped in the first column, not just `L26-*`: an orphan row like
// `| KOM-01 | ... |` must be reported as a missing canonical ID, not skipped.
// Requires a hyphen, so legend rows (`| P0 | ... |`) and headers (`| ID | ... |`)
// are not mistaken for tasks.
// Detection is deliberately looser than validation: a row is recognised by
// shape and then judged by ID_PATTERN, so `L26-life-01` is reported rather than
// skipped for not looking canonical enough.
const isTaskRow = (row) => /^\|\s*[A-Za-z][A-Za-z0-9]*(?:-[A-Za-z0-9]+)+\s*\|/.test(row);

export function parseQueue(text) {
  const rows = [];
  const lines = String(text).split(/\r?\n/);
  lines.forEach((line, index) => {
    if (!isTaskRow(line)) return;
    const cells = cell(line);
    rows.push({ line: index + 1, cells, raw: line });
  });
  return rows;
}

export function validateQueue(text, { specExists }) {
  const errors = [];
  const rows = parseQueue(text);
  const add = (line, message) => errors.push(`launch-2026.md:${line}: ${message}`);

  // A header that drifts from the column order turns every downstream index
  // into a different field without any visible break.
  const headers = String(text).split(/\r?\n/)
    .map((line, index) => ({ line: index + 1, cells: cell(line) }))
    .filter(({ cells }) => cells[0] === "ID");
  for (const header of headers) {
    if (JSON.stringify(header.cells) !== JSON.stringify(COLUMNS)) {
      add(header.line, `nagłówek tabeli musi brzmieć: ${COLUMNS.join(" | ")}`);
    }
  }
  if (!headers.length) errors.push("launch-2026.md: brak choćby jednej tabeli zadań");

  const ids = new Set();
  for (const { line, cells } of rows) {
    const [id, priority, status, slice, n3, outcome, dependsOn, spec, cap] = cells;

    if (cells.length !== COLUMNS.length) {
      add(line, `wiersz ma ${cells.length} kolumn, oczekiwano ${COLUMNS.length}`);
      continue;
    }
    if (!ID_PATTERN.test(id)) add(line, `ID "${id}" nie pasuje do wzorca L26-<PREFIKS>-<NN>`);
    if (ids.has(id)) add(line, `zduplikowane ID "${id}"`);
    ids.add(id);

    // An unknown prefix resolves to `podman` in required-checks.mjs, so a web
    // task would run in an environment with no browser and skip browser QA.
    if (!hasKnownPrefix(id)) {
      add(line, `prefiks "${id}" nie jest znany PREFIX_CAPABILITIES — dopisz go, inaczej zadanie cicho dostanie podman`);
    }
    if (!PRIORITIES.includes(priority)) add(line, `priorytet "${priority}" spoza ${PRIORITIES.join("/")}`);
    if (!STATUSES.includes(status)) add(line, `stan "${status}" spoza ${STATUSES.join(" ")}`);
    if (!outcome) add(line, "pusta kolumna wyniku/kryterium akceptacji");

    // `🟡 (n/N)` is what makes progress survive a merge; `1/?` is what let
    // L26-DOC-03 drift from "slice 1/3, 2/3 i 3/4".
    if (slice !== "—") {
      const parsed = slice.match(/^(\d+)\/(\d+)$/);
      if (!parsed) add(line, `Slice "${slice}" musi być postaci n/N albo "—"`);
      else {
        const [merged, total] = [Number(parsed[1]), Number(parsed[2])];
        if (merged < 0 || merged > total || total < 1) add(line, `Slice "${slice}" poza zakresem 0..N`);
        // `n` counts slices merged to main, so it cannot disagree with `Stan`.
        // `⬜ | 4/4` reads as "nothing done" and "all four done" at once.
        else if (status === "⬜" && merged !== 0) {
          add(line, `Stan ⬜ ze Slice "${slice}": n liczy slice'y zmergowane na main, więc dla niezaczętego zadania musi być 0/${total}`);
        } else if (status === "✅" && merged !== total) {
          add(line, `Stan ✅ ze Slice "${slice}": zadanie zamknięte musi mieć ${total}/${total}`);
        }
      }
    }
    if (!N3_VALUES.includes(n3)) add(line, `N3 "${n3}" spoza ${N3_VALUES.join("/")}`);

    // "Zależne od DATA-02" as prose, `LIFE-01` as a short id, `DOC-02/03` as
    // two ids in one token: none of these resolve, and none of them announce
    // that they do not.
    if (dependsOn !== "none") {
      for (const dependency of dependsOn.split(",").map((item) => item.trim()).filter(Boolean)) {
        if (!ID_PATTERN.test(dependency)) add(line, `Depends-on "${dependency}" musi być pełnym ID L26-* albo "none"`);
      }
    }

    if (spec !== "—") {
      const target = spec.split("#")[0];
      if (!specExists(target)) add(line, `Spec "${target}" nie istnieje`);
    }

    if (cap !== "—") {
      const parsed = cap.match(/^cap:(.+)$/);
      if (!parsed) add(line, `Cap "${cap}" musi być tagiem cap:a,b albo "—"`);
      else {
        if (/,\s/.test(cap)) add(line, `Cap "${cap}" nie może mieć spacji po przecinku — parser urwie listę`);
        for (const item of parsed[1].split(",").map((entry) => entry.trim())) {
          if (!KNOWN_CAPABILITIES.includes(item)) add(line, `Cap "${item}" spoza ${KNOWN_CAPABILITIES.join("/")}`);
        }
      }
    }
  }

  // Dependencies are resolved after every ID is known, so order in the file
  // does not decide validity.
  const graph = new Map();
  for (const { line, cells } of rows) {
    if (cells.length !== COLUMNS.length) continue;
    const [id, , , , , , dependsOn] = cells;
    const dependencies = dependsOn === "none" ? [] : dependsOn.split(",").map((item) => item.trim()).filter(Boolean);
    graph.set(id, dependencies);
    for (const dependency of dependencies) {
      if (ID_PATTERN.test(dependency) && !ids.has(dependency)) {
        add(line, `Depends-on "${dependency}" nie ma własnego wiersza w kolejce`);
      }
    }
  }

  // "First unblocked ID" never terminates on a cycle.
  const state = new Map();
  const walk = (id, trail) => {
    if (state.get(id) === "done") return;
    if (state.get(id) === "open") {
      errors.push(`cykl zależności: ${[...trail, id].join(" → ")}`);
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

function main() {
  const args = process.argv.slice(2);
  const fileIndex = args.indexOf("--file");
  const file = fileIndex >= 0 ? args[fileIndex + 1] : "docs/backlog/launch-2026.md";
  const root = path.dirname(path.resolve(file));
  const text = fs.readFileSync(file, "utf8");
  const result = validateQueue(text, {
    specExists: (spec) => fs.existsSync(path.resolve(root, spec)),
  });

  if (args.includes("--json")) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    for (const error of result.errors) console.error(`ERROR: ${error}`);
    console.log(`Backlog: ${result.taskCount} zadań, ${result.errors.length} błędów`);
  }
  if (result.errors.length) process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { main(); } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exit(1);
  }
}
