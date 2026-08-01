#!/usr/bin/env node
// Every row marked ✅ leads to a pull request that is MERGED and whose merge
// commit is an ancestor of `main`.
//
// `validate-backlog.mjs` is the offline structural gate preflight runs, and it
// can only see that a `Dowód` cell is non-empty — not whether the number inside
// it ever reached `main`. Closing that gap needs exactly what a gate must not
// depend on: the network (`gh`) and the full history of `main`. So this stays an
// on-demand audit: run it when the archive changes, or before trusting the count
// of closed rows.
//
// Usage:
//   node scripts/claude/verify-evidence.mjs [--json]
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseQueue } from "./validate-backlog.mjs";

const CLOSED = "✅";
const ID_INDEX = 0;
const STATUS_INDEX = 2;
const PROOF_INDEX = 9;
// A four-digit ceiling keeps years, amounts and section numbers out of the
// match; the repository is nowhere near five-digit pull request numbers.
const PR_REFERENCE = /#(\d{1,4})\b/g;

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const QUEUE = path.join(repoRoot, "docs", "backlog", "launch-2026.md");
const ARCHIVE = path.join(repoRoot, "docs", "backlog", "zrealizowane-2026.md");

// The archive is one `## <ID>` section per closed task, so the heading is the
// only reliable boundary: entries run to the next heading, prose included.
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

export function references(text) {
  const found = new Set();
  for (const match of String(text).matchAll(PR_REFERENCE)) found.add(Number(match[1]));
  return [...found].sort((a, b) => a - b);
}

// The chain is two hops: the queue row points at the archive entry and the entry
// carries the numbers. Reading only the archive would miss rows that keep their
// proof inline, and reading only the queue would miss every archived one.
export function collectEvidence(queueText, archiveText) {
  const entries = splitArchive(archiveText);
  return parseQueue(queueText)
    .filter((row) => row.cells[STATUS_INDEX] === CLOSED)
    .map((row) => {
      const id = row.cells[ID_INDEX];
      const chain = `${row.cells[PROOF_INDEX] ?? ""}\n${entries.get(id) ?? ""}`;
      return { id, line: row.line, archived: entries.has(id), refs: references(chain) };
    });
}

// A stacked pull request is merged into the branch below it, so its merge commit
// is legitimately absent from `main` — the work arrives through the bottom of the
// stack. Refusing those would flag nine honest slices of `L26-STD-02`, so the
// chain is walked instead of assumed.
export function landedOnMain(number, graph, seen = new Set()) {
  const { pullRequests, headBranches, mainCommits, pendingBranch } = graph;
  const pr = pullRequests.get(number);
  if (!pr) return { ok: false, reason: `#${number} is not a pull request of this repository` };
  // A slice writes its own number into the row it closes and merges both in one
  // pull request, so on that branch the number is unavoidably still open. Passing
  // it is not a hole: it is counted and reported, and the next run on main sees a
  // merged number or an error.
  if (pr.state === "OPEN") {
    if (pendingBranch && pr.head === pendingBranch) return { ok: true, pending: number };
    return { ok: false, reason: `#${number} is OPEN, not MERGED` };
  }
  if (pr.state !== "MERGED") return { ok: false, reason: `#${number} is ${pr.state}, not MERGED` };
  if (seen.has(number)) return { ok: false, reason: `#${number} closes a cycle of stacked pull requests` };
  seen.add(number);

  if (pr.base === "main") {
    if (mainCommits.has(pr.mergeCommit)) return { ok: true };
    const merged = pr.mergeCommit ? pr.mergeCommit.slice(0, 8) : "nothing";
    return { ok: false, reason: `#${number} merged as ${merged}, which is not an ancestor of main` };
  }

  const parent = headBranches.get(pr.base);
  if (parent === undefined) {
    return { ok: false, reason: `#${number} merged into ${pr.base}, a branch with no pull request of its own` };
  }
  const below = landedOnMain(parent, { pullRequests, headBranches, mainCommits }, seen);
  return below.ok ? { ok: true } : { ok: false, reason: `#${number} is stacked on ${below.reason}` };
}

export function verifyEvidence(rows, { pullRequests, mainCommits, pendingBranch = "" }) {
  const errors = [];
  const cited = new Set();
  const pending = new Set();
  const headBranches = new Map([...pullRequests].map(([number, pr]) => [pr.head, number]));
  const graph = { pullRequests, headBranches, mainCommits, pendingBranch };
  for (const row of rows) {
    const where = `launch-2026.md:${row.line}: ${row.id}`;
    if (row.refs.length === 0) {
      errors.push(`${where}: closed row cites no pull request`);
      continue;
    }
    for (const number of row.refs) {
      cited.add(number);
      const verdict = landedOnMain(number, graph);
      if (!verdict.ok) errors.push(`${where}: ${verdict.reason}`);
      else if (verdict.pending) pending.add(verdict.pending);
    }
  }
  return { errors, rows: rows.length, cited: cited.size, pending: [...pending] };
}

function run(command, args) {
  const result = spawnSync(command, args, { encoding: "utf8", maxBuffer: 1 << 28, shell: process.platform === "win32" });
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} failed: ${(result.stderr || result.stdout || "").trim()}`);
  }
  return result.stdout;
}

// One request for the whole set, not one per row: a repository this size answers
// in a single page, and 200 sequential calls would make the audit too slow to run.
function fetchPullRequests() {
  const fields = "number,state,mergeCommit,baseRefName,headRefName";
  const listed = JSON.parse(run("gh", ["pr", "list", "--state", "all", "--limit", "1000", "--json", fields]));
  return new Map(listed.map((pr) => [pr.number, {
    state: pr.state,
    mergeCommit: pr.mergeCommit?.oid ?? "",
    base: pr.baseRefName,
    head: pr.headRefName,
  }]));
}

function fetchMainCommits() {
  return new Set(run("git", ["rev-list", "main"]).split(/\r?\n/).filter(Boolean));
}

function currentBranch() {
  return run("git", ["rev-parse", "--abbrev-ref", "HEAD"]).trim();
}

function main(argv) {
  const asJson = argv.includes("--json");
  const rows = collectEvidence(fs.readFileSync(QUEUE, "utf8"), fs.readFileSync(ARCHIVE, "utf8"));
  const result = verifyEvidence(rows, {
    pullRequests: fetchPullRequests(),
    mainCommits: fetchMainCommits(),
    pendingBranch: currentBranch(),
  });

  if (asJson) {
    console.log(JSON.stringify({ ...result, rows: rows.map(({ id, refs }) => ({ id, refs })) }, null, 2));
  } else {
    for (const error of result.errors) console.error(error);
    const waiting = result.pending.length ? `, ${result.pending.map((n) => `#${n}`).join(" ")} open on this branch` : "";
    console.log(`Evidence: ${result.rows} closed rows, ${result.cited} pull requests, ${result.errors.length} errors${waiting}`);
  }
  return result.errors.length === 0 ? 0 : 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { process.exit(main(process.argv.slice(2))); } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exit(1);
  }
}
