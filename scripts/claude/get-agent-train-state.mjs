#!/usr/bin/env node
import fs from "node:fs";
import { withGithubRetry } from "./github-retry.mjs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

function field(body, name) {
  return String(body || "").match(new RegExp(`^${name}:\\s*(.+?)\\s*$`, "m"))?.[1] ?? null;
}

export function parseStackMetadata(body) {
  const sliceText = field(body, "Slice");
  const slice = sliceText?.match(/^(\d+)\/(\d+)$/);
  return {
    stackId: field(body, "Stack-ID"),
    slice: slice ? Number(slice[1]) : null,
    totalSlices: slice ? Number(slice[2]) : null,
    backlogStatus: field(body, "Backlog-status"),
    nextSlice: field(body, "Next-slice"),
    verification: field(body, "Verification"),
  };
}

export function buildTrainState(input) {
  const prs = input
    .filter((pr) => String(pr.headRefName || "").startsWith("claude/"))
    .sort((a, b) => a.number - b.number);
  const heads = new Map(prs.map((pr) => [pr.headRefName, pr]));
  const childCounts = new Map();
  for (const pr of prs) childCounts.set(pr.baseRefName, (childCounts.get(pr.baseRefName) || 0) + 1);

  const errors = [];
  const siblings = [...childCounts].filter(([base, count]) => heads.has(base) && count > 1);
  if (siblings.length) errors.push(`sibling branches from: ${siblings.map(([base]) => base).join(", ")}`);
  const tips = prs.filter((pr) => !childCounts.has(pr.headRefName));
  if (prs.length && tips.length !== 1) errors.push(`expected one train tip, found ${tips.length}`);

  const roots = prs.filter((pr) => !heads.has(pr.baseRefName));
  if (prs.length && roots.length !== 1) errors.push(`expected one train root, found ${roots.length}`);
  if (new Set(prs.map((pr) => pr.headRefName)).size !== prs.length) errors.push("duplicate autonomous head branch");

  const tip = tips.length === 1 ? tips[0] : null;
  const metadata = tip ? parseStackMetadata(tip.body) : null;
  if (metadata && (!metadata.stackId || !metadata.slice || !metadata.totalSlices || !metadata.backlogStatus)) {
    errors.push("train-tip PR has incomplete stack metadata");
  }

  return {
    openCount: prs.length,
    linear: errors.length === 0,
    errors,
    train: prs.map((pr) => ({ number: pr.number, head: pr.headRefName, base: pr.baseRefName })),
    tip: tip ? {
      number: tip.number,
      title: tip.title,
      head: tip.headRefName,
      base: tip.baseRefName,
      isDraft: Boolean(tip.isDraft),
      url: tip.url,
      ...metadata,
    } : null,
  };
}

export function loadOpenPrs() {
  const result = withGithubRetry(() => spawnSync("gh", [
    "pr", "list", "--state", "open", "--limit", "100", "--json",
    "number,title,headRefName,baseRefName,body,isDraft,url",
  ], { encoding: "utf8", maxBuffer: 10 * 1024 * 1024 }), {
    onRetry: ({ attempt, attempts, delay }) => {
      console.warn(`WARN: chwilowy błąd GitHuba; ponowienie ${attempt + 1}/${attempts} za ${delay} ms.`);
    },
  });
  if (result.status !== 0) throw new Error(result.stderr.trim() || "Could not list open PRs");
  return JSON.parse(result.stdout);
}

function main() {
  const inputIndex = process.argv.indexOf("--input");
  const input = inputIndex >= 0
    ? JSON.parse(fs.readFileSync(process.argv[inputIndex + 1], "utf8"))
    : loadOpenPrs();
  const state = buildTrainState(input);
  process.stdout.write(`${JSON.stringify(state)}\n`);
  if (process.argv.includes("--require-linear") && !state.linear) process.exitCode = 2;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { main(); } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exit(1);
  }
}
