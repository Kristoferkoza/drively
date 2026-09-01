#!/usr/bin/env node
// Structural validation of the canonical queue (docs/backlog/launch-2026.md).
//
// The queue is the only thing standing between an agent session and doing the wrong
// work: it decides what is next, whether it is blocked, and whether it is
// already on main. Nothing else in the repository checks it, a docs-only diff
// clears `required-checks.mjs --files` with no gate at all, so a broken Spec
// path, a dependency on an ID that does not exist, or a status typo reaches the
// agent unchallenged.
//
// Usage:
//   node scripts/claude/validate-backlog.mjs [--file <path>] [--json]
//   node scripts/claude/validate-backlog.mjs --next [--n3] [--json]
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

// Executive order, which is not document order and cannot be: phase 13 ships
// before phase 12 because signing up from a phone gates the store release,
// §21 is a side track that never outranks a phase, and phase 14 is debt taken
// only when nothing else is left. Each section states this in its own prose;
// this array is the same statement in the form a selector can read.
// A section holding task rows and missing from this list is an error, so a new
// section cannot quietly sort itself last.
export const EXECUTION_ORDER = [
  "Faza 0", "Faza 1", "Faza 2", "Faza 3", "Faza 4", "Faza 5", "Faza 6",
  "Faza 7", "Faza 8", "Faza 9", "Faza 10", "Faza 11",
  "Faza 13",
  "Faza 12",
  "Porządki w kodzie",
  "Faza 14",
  // The mobile design system redesign runs after the scope debt: it changes
  // presentation only, so nothing else in the queue waits on it.
  "Faza 15",
  // The home screen sits last for the same reason: it re-composes a screen from
  // signals the product already carries, and nothing else waits on it.
  "Strona główna",
];

// "## 12. Faza 8, mobile gotowy do demo" → "Faza 8". Matching on the phase
// number rather than the heading string keeps the order stable when a title is
// reworded, and keeps "Faza 1" from prefix-matching "Faza 12".
export function sectionKey(heading) {
  const phase = heading.match(/Faza (\d+)/);
  if (phase) return `Faza ${phase[1]}`;
  return heading.replace(/^\d+\.\s*/, "").trim();
}

// A phase matches exactly or not at all: by prefix, an unranked "Faza 15" would
// silently take the place of "Faza 1". Only the side track, whose heading
// carries an audit date, is matched by prefix so a re-dating does not unrank it.
const sectionRank = (key) => {
  const exact = EXECUTION_ORDER.indexOf(key);
  if (exact >= 0) return exact;
  if (/^Faza \d+$/.test(key)) return Number.POSITIVE_INFINITY;
  const prefixed = EXECUTION_ORDER.findIndex((entry) => key.startsWith(entry));
  return prefixed >= 0 ? prefixed : Number.POSITIVE_INFINITY;
};

export function parseQueue(text) {
  const rows = [];
  const lines = String(text).split(/\r?\n/);
  let section = "";
  lines.forEach((line, index) => {
    const heading = line.match(/^##\s+(.+)$/);
    if (heading) {
      section = sectionKey(heading[1]);
      return;
    }
    if (!isTaskRow(line)) return;
    const cells = cell(line);
    rows.push({ line: index + 1, cells, raw: line, section });
  });
  return rows;
}

// The archive is one `## <ID>` section per closed task, so the heading is the
// only reliable boundary: an entry runs to the next heading, prose included.
export function splitArchive(text) {
  const entries = new Map();
  let current = null;
  for (const line of String(text).split(/\r?\n/)) {
    const heading = line.match(/^##\s+(L26-[A-Z0-9-]+)\s*$/);
    if (heading) {
      current = heading[1];
      entries.set(current, []);
      continue;
    }
    if (current) entries.get(current).push(line);
  }
  return new Map([...entries].map(([id, lines]) => [id, lines.join("\n")]));
}

// A four-digit ceiling keeps years, amounts and section numbers out of the
// match; the repository is nowhere near five-digit pull request numbers.
const PR_REFERENCE = /#(\d{1,4})\b/g;

export function references(text) {
  const found = new Set();
  for (const match of String(text).matchAll(PR_REFERENCE)) found.add(Number(match[1]));
  return [...found].sort((a, b) => a - b);
}

export function validateQueue(text, { specExists, archiveText = "" }) {
  const errors = [];
  const rows = parseQueue(text);
  const archive = splitArchive(archiveText);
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
    const [id, priority, status, slice, n3, outcome, dependsOn, spec, cap, proof] = cells;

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
      add(line, `prefiks "${id}" nie jest znany PREFIX_CAPABILITIES, dopisz go, inaczej zadanie cicho dostanie podman`);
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
        // `🟡` means started and unfinished, so both ends of the range contradict
        // it and each lies in its own direction: `n=N` hides a finished row inside
        // the queue, where the selector would hand it out forever; `n=0` calls an
        // untouched row started.
        } else if (status === "🟡" && merged === total) {
          add(line, `Stan 🟡 with Slice "${slice}": every slice is merged, so the row is closed, set Stan to ✅`);
        } else if (status === "🟡" && merged === 0) {
          add(line, `Stan 🟡 with Slice "${slice}": no slice is merged, so the row is untouched, set Stan to ⬜ or Slice to n/${total}`);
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
        if (/,\s/.test(cap)) add(line, `Cap "${cap}" nie może mieć spacji po przecinku, parser urwie listę`);
        for (const item of parsed[1].split(",").map((entry) => entry.trim())) {
          if (!KNOWN_CAPABILITIES.includes(item)) add(line, `Cap "${item}" spoza ${KNOWN_CAPABILITIES.join("/")}`);
        }
      }
    }

    // The proof is read in two hops because that is how it is written: a freshly
    // closed row keeps its number in the queue, an archived one hands it to its
    // heading in `zrealizowane-2026.md`. Without a number, "closed" is a claim
    // rather than a fact. Whether the number actually reached `main` is
    // `verify-evidence.mjs`, which needs the network and cannot be a gate.
    if (status === "✅" && references(`${proof}\n${archive.get(id) ?? ""}`).length === 0) {
      add(line, "Stan ✅ with no pull request number: neither Dowód nor the zrealizowane-2026.md entry cites #<number>");
    }
  }

  // Reported once per section rather than once per row: an unranked section
  // holding twenty tasks is one mistake, not twenty.
  for (const section of new Set(rows.map((row) => row.section))) {
    if (!Number.isFinite(sectionRank(section))) {
      const first = rows.find((row) => row.section === section);
      add(first.line, `sekcja "${section}" nie ma miejsca w EXECUTION_ORDER, dopisz ją, inaczej --next ustawi jej wiersze na końcu bez decyzji`);
    }
  }

  // Dependencies are resolved after every ID is known, so order in the file
  // does not decide validity.
  const graph = new Map();
  const statusOf = new Map(rows.filter(({ cells }) => cells.length === COLUMNS.length).map(({ cells }) => [cells[0], cells[2]]));
  for (const { line, cells } of rows) {
    if (cells.length !== COLUMNS.length) continue;
    const [id, , status, , , , dependsOn] = cells;
    const dependencies = dependsOn === "none" ? [] : dependsOn.split(",").map((item) => item.trim()).filter(Boolean);
    graph.set(id, dependencies);
    for (const dependency of dependencies) {
      if (ID_PATTERN.test(dependency) && !ids.has(dependency)) {
        add(line, `Depends-on "${dependency}" nie ma własnego wiersza w kolejce`);
      // A closed row standing on an unclosed one describes an order that never
      // happened. It is usually provenance written into the wrong column, and the
      // selector reads that column literally.
      } else if (status === "✅" && statusOf.get(dependency) !== "✅") {
        add(line, `Stan ✅ depending on "${dependency}" in state ${statusOf.get(dependency)}: a closed row cannot stand on an unclosed one, move provenance to Dowód`);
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

// The queue answers "what is next" in prose, and the prose disagrees with
// itself: §1 pkt 1 walks phases, §1 pkt 2 puts started work first, §21 and §22
// each override both. `selectNext` is that answer expressed as a sort, so an
// unattended session and its owner read the same row.
//
// Order: section (EXECUTION_ORDER) → started before new → priority → position.
// In-progress precedence is deliberately *inside* a section, not above it.
// Read globally it selects `L26-HYG-01`, a P2 side-track row that §21 forbids
// taking ahead of an unblocked phase task.
export function selectNext(text, { n3 = false } = {}) {
  const rows = parseQueue(text).filter(({ cells }) => cells.length === COLUMNS.length);
  const status = new Map(rows.map(({ cells }) => [cells[0], cells[2]]));
  const warnings = [];

  const candidates = rows.filter(({ line, cells }) => {
    const [id, , state, slice, level, , dependsOn] = cells;
    if (state === "✅" || state === "⛔") return false;

    // A started row whose every slice is merged is finished in fact and open on
    // paper. Selecting it would hand the loop the same ID forever.
    const parsed = slice.match(/^(\d+)\/(\d+)$/);
    if (state === "🟡" && parsed && parsed[1] === parsed[2]) {
      warnings.push(`launch-2026.md:${line}: ${id} ma Stan 🟡 ze Slice ${slice}, pominięty przy wyborze, popraw Stan na ✅`);
      return false;
    }

    if (n3 && level !== "tak") return false;
    if (dependsOn === "none") return true;
    return dependsOn.split(",").map((item) => item.trim()).filter(Boolean)
      .every((dependency) => status.get(dependency) === "✅");
  });

  candidates.sort((left, right) =>
    sectionRank(left.section) - sectionRank(right.section)
    || (left.cells[2] === "🟡" ? 0 : 1) - (right.cells[2] === "🟡" ? 0 : 1)
    || PRIORITIES.indexOf(left.cells[1]) - PRIORITIES.indexOf(right.cells[1])
    || left.line - right.line);

  const [next] = candidates;
  if (!next) return { next: null, warnings, candidateCount: 0 };

  const [id, priority, state, slice, level, outcome, dependsOn, spec, cap] = next.cells;
  return {
    next: { id, priority, status: state, slice, n3: level, outcome, dependsOn, spec, cap, section: next.section, line: next.line },
    warnings,
    candidateCount: candidates.length,
  };
}

function runNext(text, args) {
  const { next, warnings, candidateCount } = selectNext(text, { n3: args.includes("--n3") });
  for (const warning of warnings) console.error(`WARN: ${warning}`);

  if (!next) {
    console.error("Kolejka wyczerpana: żaden wiersz nie spełnia warunków wyboru.");
    process.exitCode = 3;
    return;
  }
  console.log(args.includes("--json") ? JSON.stringify({ ...next, candidateCount }, null, 2) : next.id);
}

function main() {
  const args = process.argv.slice(2);
  const fileIndex = args.indexOf("--file");
  const file = fileIndex >= 0 ? args[fileIndex + 1] : "docs/backlog/launch-2026.md";
  const root = path.dirname(path.resolve(file));
  const text = fs.readFileSync(file, "utf8");
  const archive = path.resolve(root, "zrealizowane-2026.md");
  const result = validateQueue(text, {
    specExists: (spec) => fs.existsSync(path.resolve(root, spec)),
    archiveText: fs.existsSync(archive) ? fs.readFileSync(archive, "utf8") : "",
  });

  // Selection reads the same columns validation checks, so a structurally
  // broken queue cannot be allowed to answer "what is next", it fails closed
  // and the loop stops instead of picking a row from a misparsed table.
  if (args.includes("--next")) {
    if (result.errors.length) {
      for (const error of result.errors) console.error(`ERROR: ${error}`);
      console.error("Kolejka ma błędy strukturalne, wybór wstrzymany.");
      process.exitCode = 1;
      return;
    }
    runNext(text, args);
    return;
  }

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
