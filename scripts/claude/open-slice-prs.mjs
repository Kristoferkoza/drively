#!/usr/bin/env node
// A PR marking its row 🟡 with Backlog-status in-progress or blocked waits for a gate, and the
// loop goes on past that row; any other open claude/* PR did not land and stops the loop.
// Usage: [--json]. Exit 0 go on, 2 stop, 1 gh failed.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const MAX_WAITING = 3;
const QUEUE = "docs/backlog/zadania.md";

// The row IDs a diff marks 🟡 in the queue file.
export function rowsMarkedStarted(diff) {
  const ids = [];
  let inQueue = false;
  for (const line of diff.split("\n")) {
    if (line.startsWith("diff --git ")) inQueue = line.endsWith(` b/${QUEUE}`);
    const match = inQueue && line.match(/^\+\|\s*([A-Z0-9][A-Z0-9-]*)\s*\|\s*🟡\s*\|/u);
    if (match) ids.push(match[1]);
  }
  return ids;
}

export function classify(prs, diffOf) {
  const waiting = [];
  const blocking = [];
  for (const pr of prs) {
    if (!pr.headRefName.startsWith("claude/") || pr.headRefName.startsWith("claude/analysis-")) continue;
    const status = (pr.body ?? "").match(/^Backlog-status:\s*(\S+)/m)?.[1];
    const rows = ["in-progress", "blocked"].includes(status) ? rowsMarkedStarted(diffOf(pr.number)) : [];
    if (rows.length === 1) waiting.push({ number: pr.number, id: rows[0] });
    else blocking.push({ number: pr.number, head: pr.headRefName });
  }
  const stop = blocking.length > 0 || waiting.length > MAX_WAITING;
  return { waiting, blocking, stop, pomin: waiting.map(({ id }) => id).join(",") };
}

function gh(args) {
  const result = spawnSync("gh", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, windowsHide: true });
  if (result.status !== 0) throw new Error(`gh ${args.join(" ")}: ${(result.stderr || result.error?.message || "").trim()}`);
  return result.stdout;
}

function main() {
  let report;
  try {
    const prs = JSON.parse(gh(["pr", "list", "--state", "open", "--limit", "100", "--json", "number,headRefName,body"]));
    report = classify(prs, (number) => gh(["pr", "diff", String(number)]));
  } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exitCode = 1;
    return;
  }
  if (process.argv.includes("--json")) console.log(JSON.stringify(report, null, 2));
  else {
    for (const { number, id } of report.waiting) console.log(`WAITING #${number} ${id}`);
    for (const { number, head } of report.blocking) console.log(`NOT LANDED #${number} ${head}`);
    if (report.waiting.length > MAX_WAITING) console.log(`STOP: ${report.waiting.length} PRs wait for a gate, more than ${MAX_WAITING}`);
    console.log(report.stop ? "STOP" : `GO --pomin ${report.pomin || "-"}`);
  }
  if (report.stop) process.exitCode = 2;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
