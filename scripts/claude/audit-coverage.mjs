#!/usr/bin/env node
// Coverage registry for the multi-domain audit (docs/qa/pokrycie.md).
//
// Unlike validate-backlog.mjs, this script never rewrites the file it reads:
// "Stan" is edited by the agent that ran the check, not by a background
// process, so a silent, unreviewed rewrite of a tracked file never happens.
// --refresh reports drift; the agent decides what to do with the report.
//
// Usage:
//   node scripts/claude/audit-coverage.mjs [--file <path>] [--json]
//   node scripts/claude/audit-coverage.mjs --refresh [--json]
//   node scripts/claude/audit-coverage.mjs --next [--domain <slug>] [--count <n>] [--json]
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const cell = (row) => row
  .split(/(?<!\\)\|/)
  .slice(1, -1)
  .map((item) => item.replace(/\\\|/g, "|").trim());

const isDataRow = (row) => /^\|\s*[a-z][a-z0-9-]*\s*\|/.test(row) && !row.includes("---");

// The registry writes paths and commits as inline code, so the raw cell text
// carries markdown backticks. A pathspec that keeps them matches nothing in
// `git log -- <pathspec>`, which would leave every "kod" row silent forever,
// and a backticked "<sha> (<date>)" never matches the commit regex either.
const stripCode = (value) => value.replace(/`/g, "").trim();

// Parses every row across every "## " section: the file groups rows by
// heading for human readability, but a row belongs to its Domena column,
// not to its section, so sections are not tracked here.
export function parseCoverage(text) {
  const rows = [];
  const lines = String(text).split(/\r?\n/);
  lines.forEach((line, index) => {
    if (!isDataRow(line)) return;
    const cells = cell(line);
    if (cells.length !== 7) return;
    const [domena, obszar, zasiegRaw, tryb, checkedRaw, stan, nota] = cells;
    const zasieg = stripCode(zasiegRaw);
    const checkedText = stripCode(checkedRaw);
    const checked = checkedText === "—" ? null : (() => {
      const match = checkedText.match(/^([0-9a-f]{7,40})\s*\(([\d-]{10})\)$/);
      return match ? { commit: match[1], date: match[2] } : null;
    })();
    rows.push({
      line: index + 1,
      domena, obszar, tryb, stan, nota,
      zasieg: zasieg === "—" ? [] : zasieg.split(";").map((s) => s.trim()).filter(Boolean),
      lastChecked: checked,
    });
  });
  return rows;
}

// The table is answered whole or not at all. parseCoverage drops any
// data-shaped line without exactly 7 cells, so a row that lost a separator
// would vanish from every count, every drift report and every --next pick
// without a word. validate-backlog.mjs treats a structurally broken queue the
// same way: it refuses to answer rather than proceed on a partial parse. This
// lives in the CLI layer so parseCoverage itself stays pure.
export function assertEveryRowParsed(text, rows) {
  const candidates = String(text).split(/\r?\n/).filter(isDataRow).length;
  if (candidates === rows.length) return;
  throw new Error(
    `${candidates - rows.length} of ${candidates} data row(s) in the coverage table do not have exactly 7 cells; fix the table before running this script`,
  );
}

const daysBetween = (a, b) => Math.floor((b.getTime() - new Date(a).getTime()) / 86_400_000);

// A row never checked always drifts. A "kod" row drifts when the latest
// commit touching any watched path is not the commit already recorded. A
// "kalendarz-Ndni" row drifts once N days have passed. A
// "rejestr-narracji" row is governed by rejestr-narracji.md, not by this
// mechanism, and is always excluded.
export function computeDrift(rows, { latestCommitForPaths, today }) {
  const drift = [];
  for (const row of rows) {
    if (row.tryb === "rejestr-narracji") continue;
    if (!row.lastChecked) {
      drift.push({ ...row, reason: "never checked" });
      continue;
    }
    if (row.tryb === "kod") {
      const latest = latestCommitForPaths(row.zasieg);
      if (latest && latest.sha !== row.lastChecked.commit) {
        drift.push({ ...row, reason: `commit ${latest.sha} (${latest.date}) touched the watched scope after the last check` });
      }
      continue;
    }
    const match = row.tryb.match(/^kalendarz-(\d+)dni$/);
    if (match) {
      const interval = Number(match[1]);
      const elapsed = daysBetween(row.lastChecked.date, today());
      if (elapsed >= interval) {
        drift.push({ ...row, reason: `${elapsed} days since last check, threshold ${interval}` });
      }
    }
  }
  return drift;
}

const STATE_RANK = { "[!]": 0, "[ ]": 1, "[~]": 2, "[#]": 3, "[-]": 4 };

// A "[#]" row (deep, complete) has nothing left to do and is excluded,
// unless it drifted (per computeDrift), in which case it ranks as if it
// were "[!]": otherwise --refresh's report never reaches the picker,
// because nothing rewrites the Stan cell in the file (this script never
// does, by design: see the file header). "[~]" (shallow) always stays
// selectable: partial coverage is still work to do, drifted or not.
export function selectNext(rows, { domain, drifted = new Set() } = {}) {
  return selectNextBatch(rows, { domain, drifted, count: 1 })[0] ?? null;
}

// For parallel dispatch (drively-qa-parallel): up to `count` rows, same rank
// as selectNext, each a distinct row (distinct obszar) since the candidate
// list itself has no duplicates. Two rows for the same domain can both be
// picked, since a batch's parallelism axis is "distinct obszar", not
// "distinct domain"; the caller decides whether to prefer domain diversity.
export function selectNextBatch(rows, { domain, drifted = new Set(), count = 1 } = {}) {
  const isDrifted = (row) => drifted.has(row.line);
  const candidates = rows.filter((row) => {
    if (row.stan === "[-]") return false;
    if (row.stan === "[#]" && !isDrifted(row)) return false;
    return !domain || row.domena === domain;
  });
  const effectiveRank = (row) => STATE_RANK[isDrifted(row) ? "[!]" : row.stan];
  candidates.sort((a, b) => effectiveRank(a) - effectiveRank(b) || a.line - b.line);
  return candidates.slice(0, count);
}

function latestCommitForPaths(paths) {
  if (!paths.length) return null;
  const result = spawnSync("git", ["log", "-1", "--format=%h %ad", "--date=short", "--", ...paths], { encoding: "utf8" });
  if (result.status !== 0 || !result.stdout.trim()) return null;
  const [sha, date] = result.stdout.trim().split(" ");
  return { sha, date };
}

function runRefresh(rows, args) {
  const drift = computeDrift(rows, { latestCommitForPaths, today: () => new Date() });
  if (args.includes("--json")) {
    console.log(JSON.stringify(drift, null, 2));
  } else if (!drift.length) {
    console.log("No drift: every checked row is current.");
  } else {
    for (const row of drift) console.log(`${row.domena} / ${row.obszar} (line ${row.line}): ${row.reason}`);
  }
}

function runNext(rows, args) {
  const domainIndex = args.indexOf("--domain");
  const domain = domainIndex >= 0 ? args[domainIndex + 1] : undefined;
  const countIndex = args.indexOf("--count");
  const count = countIndex >= 0 ? Number(args[countIndex + 1]) : 1;
  if (!Number.isInteger(count) || count < 1) {
    console.error("--count must be a positive integer.");
    process.exitCode = 1;
    return;
  }
  const drift = computeDrift(rows, { latestCommitForPaths, today: () => new Date() });
  const batch = selectNextBatch(rows, { domain, drifted: new Set(drift.map((row) => row.line)), count });
  if (!batch.length) {
    console.error("Nothing selectable: no row matches (or the domain does not exist).");
    process.exitCode = 3;
    return;
  }
  if (count === 1) {
    const [next] = batch;
    console.log(args.includes("--json") ? JSON.stringify(next, null, 2) : `${next.domena} / ${next.obszar}`);
    return;
  }
  if (args.includes("--json")) {
    console.log(JSON.stringify(batch, null, 2));
  } else {
    for (const row of batch) console.log(`${row.domena} / ${row.obszar}`);
  }
  if (batch.length < count) {
    console.error(`Only ${batch.length} of the requested ${count} obszary were selectable.`);
  }
}

function main() {
  const args = process.argv.slice(2);
  const fileIndex = args.indexOf("--file");
  const file = fileIndex >= 0 ? args[fileIndex + 1] : "docs/qa/pokrycie.md";
  const text = fs.readFileSync(file, "utf8");
  const rows = parseCoverage(text);
  assertEveryRowParsed(text, rows);

  if (args.includes("--refresh")) return runRefresh(rows, args);
  if (args.includes("--next")) return runNext(rows, args);

  if (args.includes("--json")) {
    console.log(JSON.stringify(rows, null, 2));
  } else {
    console.log(`Coverage: ${rows.length} rows.`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { main(); } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exit(1);
  }
}
