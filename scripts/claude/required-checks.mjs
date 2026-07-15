#!/usr/bin/env node
// Deterministic map: changed files -> required verification gates, and
// backlog task -> required capabilities. The model may run MORE checks,
// never fewer than reported here.
//
// Usage:
//   node scripts/claude/required-checks.mjs --base <ref>       # gates for a diff
//   node scripts/claude/required-checks.mjs --files a b c      # gates for files
//   node scripts/claude/required-checks.mjs --task <L26-...>   # capabilities for a task
//   ... [--json]
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const GATES = {
  automation: [
    "node .claude/hooks/guard-command.test.mjs",
    "node scripts/claude/check-pr-budget.test.mjs",
    "node scripts/claude/check-pr-content.test.mjs",
    "node scripts/claude/get-agent-train-state.test.mjs",
    "node scripts/claude/night-loop.test.mjs",
    "node scripts/claude/github-retry.test.mjs",
    "node scripts/claude/cleanup-agent-worktrees.test.mjs",
    "node scripts/claude/validate-skills.test.mjs",
    "node scripts/claude/validate-subagents.test.mjs",
    "node scripts/claude/diagnose-playwright-mcp.test.mjs",
    "node scripts/claude/dev-env.test.mjs",
    "node scripts/claude/validate-settings.mjs",
    "node scripts/claude/validate-skills.mjs",
    "node scripts/claude/validate-subagents.mjs",
    "node scripts/claude/cleanup-agent-worktrees.mjs --all --dry-run --strict",
    "node scripts/claude/get-agent-train-state.mjs --require-linear",
  ],
  backendFast: ["scripts/claude/backend-worktree-check.ps1 test-fast <dotknięte testy>", "scripts/claude/backend-worktree-check.ps1 check"],
  backendFull: ["pnpm nx test backend (pełna linia PostgreSQL)"],
  migrations: ["makemigrations --check --dry-run (w kontenerze przez wrapper)", "scripts/claude/backend-worktree-check.ps1 test-fast <testy dotkniętego obszaru>"],
  seed: ["scripts/claude/backend-worktree-check.ps1 test-fast tests/ -k seed", "pnpm nx test backend (idempotencja i timezone na PostgreSQL)"],
  web: ["pnpm nx check web", "pnpm nx test web", "pnpm nx build web"],
  browserQa: ["node scripts/claude/dev-env.mjs start", "pnpm exec playwright test", "browser QA zmienionych tras (skill drively-browser-qa)"],
  browserSmokeWide: ["browser QA na dodatkowych viewportach (360/768/1920) dla współdzielonego UI"],
  mobile: ["pnpm nx check mobile", "pnpm --dir apps/mobile test"],
  security: ["Agent(drively-security-reviewer) przed publikacją PR-a"],
};

const SENSITIVE_BACKEND = /apps\/backend\/.*(auth|permission|payment|webhook|upload|token|password|membership)/i;
const MIGRATION_PATH = /apps\/backend\/.*(\/migrations\/|models[/.])/i;
const SEED_PATH = /apps\/backend\/apps\/common\/(demo_seed|management\/commands\/seed_demo_data)/i;
const SHARED_WEB_UI = /apps\/web\/src\/(components|ui|design-system)\//i;
const WEB_SENSITIVE = /apps\/web\/.*(auth|logowanie|platnosci|payment)/i;

export function requiredChecksForFiles(files) {
  const normalized = files.map((file) => String(file).replace(/\\/g, "/"));
  const gates = new Map();
  const add = (name) => gates.set(name, GATES[name]);
  const areas = new Set();
  const capabilities = new Set(["git", "github"]);

  for (const file of normalized) {
    if (/^(scripts\/claude\/|\.claude\/|\.mcp\.json$|playwright\.config\.ts$)/.test(file)) {
      areas.add("automation");
      add("automation");
    }
    if (/^apps\/backend\//.test(file)) {
      areas.add("backend");
      capabilities.add("podman");
      add("backendFast");
      if (MIGRATION_PATH.test(file)) add("migrations");
      if (SEED_PATH.test(file)) {
        add("seed");
        add("backendFull");
      }
      if (SENSITIVE_BACKEND.test(file) || MIGRATION_PATH.test(file)) add("backendFull");
      if (SENSITIVE_BACKEND.test(file)) add("security");
    }
    if (/^apps\/web\//.test(file)) {
      areas.add("web");
      capabilities.add("playwright");
      add("web");
      add("browserQa");
      if (SHARED_WEB_UI.test(file)) add("browserSmokeWide");
      if (WEB_SENSITIVE.test(file)) add("security");
    }
    if (/^e2e\//.test(file)) {
      areas.add("web");
      capabilities.add("playwright");
      add("browserQa");
    }
    if (/^apps\/mobile\//.test(file)) {
      areas.add("mobile");
      add("mobile");
    }
  }

  const notes = [];
  if (areas.has("mobile")) {
    notes.push("Playwright nie weryfikuje natywnego UI mobile; dowodem są Jest i przegląd w Expo.");
  }
  if (!areas.size) notes.push("Zmiany wyłącznie w dokumentacji/innych plikach — brak obowiązkowych bramek poza spójnością PR-a.");

  return {
    areas: [...areas].sort(),
    capabilities: [...capabilities].sort(),
    gates: Object.fromEntries([...gates.entries()]),
    notes,
  };
}

// Capability derivation for a backlog task. An explicit `cap:a,b` tag in the
// task row overrides the ID-prefix heuristic.
const PREFIX_CAPABILITIES = [
  [/^L26-MOB-/i, ["mobile-toolchain"]],
  [/^L26-(UX|DOC|DISC|AN|OPS|FUNNEL)-/i, ["playwright", "podman"]],
  [/^L26-(DATA|PAY|SEC|THEORY|FND|DZ|PREM)-/i, ["podman"]],
];

export function capabilitiesForTaskRow(taskId, rowText) {
  const explicit = String(rowText ?? "").match(/cap:([a-z0-9,-]+)/i);
  if (explicit) return explicit[1].split(",").map((item) => item.trim()).filter(Boolean).sort();
  for (const [pattern, caps] of PREFIX_CAPABILITIES) {
    if (pattern.test(taskId)) return [...caps].sort();
  }
  return ["podman"];
}

export function findTaskRow(backlogText, taskId) {
  const line = String(backlogText).split(/\r?\n/).find((row) => row.includes(`| ${taskId} `) || row.includes(`|${taskId}|`) || row.match(new RegExp(`^\\|\\s*${taskId}\\s*\\|`)));
  return line ?? null;
}

function changedFiles(base) {
  const result = spawnSync("git", ["diff", "--name-only", `${base}...HEAD`], { encoding: "utf8" });
  if (result.status !== 0) throw new Error(result.stderr.trim() || "git diff failed");
  return result.stdout.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

function main() {
  const args = process.argv.slice(2);
  const value = (name) => {
    const index = args.indexOf(name);
    return index >= 0 ? args[index + 1] : undefined;
  };
  const json = args.includes("--json");

  const taskId = value("--task");
  if (taskId) {
    const backlogPath = path.join(process.cwd(), "docs/backlog/launch-2026.md");
    const backlog = fs.existsSync(backlogPath) ? fs.readFileSync(backlogPath, "utf8") : "";
    const row = findTaskRow(backlog, taskId);
    const capabilities = capabilitiesForTaskRow(taskId, row ?? "");
    const output = { taskId, foundInBacklog: row !== null, capabilities };
    console.log(json ? JSON.stringify(output, null, 2) : `TASK ${taskId} capabilities: ${capabilities.join(", ")}${row === null ? " (UWAGA: nie znaleziono wiersza w backlogu)" : ""}`);
    return;
  }

  let files;
  const filesIndex = args.indexOf("--files");
  if (filesIndex >= 0) files = args.slice(filesIndex + 1).filter((item) => !item.startsWith("--"));
  else files = changedFiles(value("--base") ?? "origin/main");

  const result = requiredChecksForFiles(files);
  if (json) {
    console.log(JSON.stringify({ files, ...result }, null, 2));
    return;
  }
  console.log(`Obszary: ${result.areas.join(", ") || "brak"}`);
  console.log(`Wymagane capability: ${result.capabilities.join(", ")}`);
  for (const [gate, commands] of Object.entries(result.gates)) {
    console.log(`\n[${gate}]`);
    for (const command of commands) console.log(`  - ${command}`);
  }
  for (const note of result.notes) console.log(`\nUWAGA: ${note}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exitCode = 1;
  }
}
