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

import { BASELINE as COMMENT_LENGTH_BASELINE, isMeasured as isCommentMeasured } from "./validate-comment-length.mjs";
import { BASELINE as FILE_LENGTH_BASELINE, isMeasured as isLengthMeasured } from "./validate-file-length.mjs";

// The test files are read from disk rather than listed. A hand-written list
// silently lost three of them once (preflight, sanitize-secrets and the
// checkpoint-work hook ran nowhere while passing), and a list that can go
// stale needs a test to catch it going stale. Reading the directory makes
// the omission impossible instead of merely detectable.
const TOOLCHAIN_TEST_DIRS = ["scripts/claude", ".claude/hooks"];

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

const toolchainTestCommands = TOOLCHAIN_TEST_DIRS.flatMap((dir) =>
  fs
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- Both directories are literals above.
    .readdirSync(path.join(repoRoot, dir))
    .filter((name) => name.endsWith(".test.mjs"))
    .sort()
    .map((name) => `node ${dir}/${name}`),
);

const GATES = {
  automation: [
    ...toolchainTestCommands,
    "node scripts/claude/validate-skills.mjs",
    "node scripts/claude/validate-subagents.mjs",
    "node scripts/claude/validate-backlog.mjs",
    "node scripts/claude/validate-policy-parity.mjs",
    "node scripts/claude/validate-token-parity.mjs",
    "node scripts/claude/validate-notification-parity.mjs",
    "node scripts/claude/validate-notification-channel-parity.mjs",
    "node scripts/claude/validate-print-template-parity.mjs",
    "node scripts/claude/validate-status-label-parity.mjs",
    "node scripts/claude/validate-api-error-parity.mjs",
    "node scripts/claude/validate-current-course-parity.mjs",
    "node scripts/claude/validate-theory-exam-parity.mjs",
    "node scripts/claude/validate-doc-paths.mjs",
    "node scripts/claude/validate-test-title-language.mjs",
    "node scripts/claude/validate-no-em-dash.mjs",
    "node scripts/claude/validate-agent-file-language.mjs",
    "node scripts/claude/validate-commission-rate.mjs",
    "node scripts/claude/validate-dependency-audit.mjs",
    "node scripts/claude/validate-brand.mjs",
    "node scripts/claude/validate-code-duplication.mjs",
    "node scripts/claude/validate-file-length.mjs",
    "node scripts/claude/validate-comment-length.mjs",
  ],
  brand: ["node scripts/claude/validate-brand.mjs"],
  backendFast: ["scripts/claude/backend-worktree-check.ps1 test-fast <touched tests>", "scripts/claude/backend-worktree-check.ps1 check"],
  backendFull: ["pnpm nx test backend (full PostgreSQL lane)"],
  migrations: ["makemigrations --check --dry-run (in the container through the wrapper)", "scripts/claude/backend-worktree-check.ps1 test-fast <tests of the touched area>"],
  seed: ["scripts/claude/backend-worktree-check.ps1 test-fast tests/ -k seed", "pnpm nx test backend (idempotencja i timezone na PostgreSQL)"],
  web: ["pnpm nx check web", "pnpm nx test web", "pnpm nx build web"],
  browserQa: ["node scripts/claude/dev-env.mjs start", "pnpm exec playwright test", "browser QA zmienionych tras (skill drively-browser-qa)"],
  browserSmokeWide: ["browser QA on the extra viewports (360/768/1920) for shared UI"],
  mobile: ["pnpm nx check mobile", "pnpm --dir apps/mobile test"],
  commission: ["node scripts/claude/validate-commission-rate.mjs"],
  dependencyAudit: ["node scripts/claude/validate-dependency-audit.mjs"],
  duplication: ["node scripts/claude/validate-code-duplication.mjs"],
  fileLength: ["node scripts/claude/validate-file-length.mjs"],
  commentLength: ["node scripts/claude/validate-comment-length.mjs"],
  security: ["Agent(drively-security-reviewer) before the PR is published"],
};

// A nested `.claude/` belongs to the agent toolchain, not to the app whose
// folder it sits in, which is why the app segment is optional here and why the
// loop stops on a match: a markdown prompt must not pull in browser QA.
const AUTOMATION_PATH = /^(scripts\/claude\/|(apps\/[^/]+\/)?\.claude\/|\.mcp\.json$|playwright\.config\.ts$)/;
const SENSITIVE_BACKEND = /apps\/backend\/.*(auth|permission|payment|webhook|upload|token|password|membership)/i;
const MIGRATION_PATH = /apps\/backend\/.*(\/migrations\/|models[/.])/i;
const SEED_PATH = /apps\/backend\/apps\/common\/(demo_seed|management\/commands\/seed_demo_data)/i;
// PRODUCT.md is the only source of the commission rate, the ADR is the decision
// behind it, and the constant is what the code charges (L26-PAY-10).
const COMMISSION_SOURCE =
  /^(PRODUCT\.md|apps\/backend\/apps\/payments\/constants\.py|docs\/backlog\/finanse\/adr-2026-07-21-model-prowizji\.md)$/;
// A dependency bump is exactly the moment a fresh CVE most likely enters the
// tree (QA-DEPS-006): the gate that would have caught it has to fire on the
// files that name the version, not only when someone happens to touch
// scripts/claude/** and pulls the whole automation suite along.
const DEPENDENCY_SOURCE = /^(package\.json|pnpm-lock\.yaml|apps\/backend\/requirements(-dev)?\.(txt|lock))$/;
// Mirrors the `path` list of .jscpd.json, the code the copy-paste gate scans.
const DUPLICATION_SCOPE = /^(apps\/web\/src\/|apps\/mobile\/(app|src)\/|apps\/backend\/apps\/|\.jscpd(-baseline)?\.json$)/;
const SHARED_WEB_UI = /apps\/web\/src\/(components|ui|design-system)\//i;
const WEB_SENSITIVE = /apps\/web\/.*(auth|logowanie|platnosci|payment)/i;
// A filename word list cannot describe what a module does (QA-TESTS-002):
// `db_scope.py`, `lesson_mutations.py` and dozens more carry row locking or
// the tenant-scope role entry, guarantees that only exist on PostgreSQL, and
// the fast SQLite lane skips their tests outright ("Row level security does
// not exist on the SQLite fast lane"). Over three dozen files call
// `select_for_update` (`git grep -l select_for_update apps/backend/apps`), far
// too many to name here and always one new call site away from stale, so this
// reads the changed file itself rather than guessing from its path.
// Not "imports anything from db_scope": `public_scope`/`global_scope`/etc are
// the declared, reviewed way to opt into a scope, used correctly by a dozen
// services, and flagging every one of them would make this noisy rather than
// useful. Only the row-locking primitive and `db_scope.py` itself (the file
// that *defines* the role entry and the manager, so a change there is the
// definition changing) need the full lane.
const ROW_LOCK_OR_TENANT_FLOOR_CONTENT = /select_for_update\s*\(|class TenantScopedManager\b/;

function backendFileTouchesRowLockOrTenantFloor(file) {
  if (!/^apps\/backend\//.test(file) || !file.endsWith(".py")) return false;
  let content;
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- file comes from a git diff/CLI arg, not request input.
    content = fs.readFileSync(path.join(repoRoot, file), "utf8");
  } catch {
    return false;
  }
  return ROW_LOCK_OR_TENANT_FLOOR_CONTENT.test(content);
}

export function requiredChecksForFiles(files) {
  const normalized = files.map((file) => String(file).replace(/\\/g, "/"));
  const gates = new Map();
  const add = (name) => gates.set(name, GATES[name]);
  const areas = new Set();
  const capabilities = new Set(["git", "github"]);

  for (const file of normalized) {
    // The commission rate is one fact spread over a product document, an ADR and
    // a Python constant, and the backend container cannot see two of the three.
    // Touching any of them has to run the check that compares them.
    if (COMMISSION_SOURCE.test(file)) add("commission");
    if (DEPENDENCY_SOURCE.test(file)) add("dependencyAudit");
    if (DUPLICATION_SCOPE.test(file)) add("duplication");
    if (isLengthMeasured(file) || file === FILE_LENGTH_BASELINE) add("fileLength");
    if (isCommentMeasured(file) || file === COMMENT_LENGTH_BASELINE) add("commentLength");
    if (AUTOMATION_PATH.test(file)) {
      areas.add("automation");
      add("automation");
      continue;
    }
    // The product name is provisional and lives in one file per app, so the
    // literal that undoes that can be typed into any screen, model or setting.
    // The guard is a fraction of a second, which is why it hangs off every app
    // path rather than off the three files that declare the name.
    if (/^apps\/(web|backend|mobile)\//.test(file)) add("brand");
    if (/^apps\/backend\//.test(file)) {
      areas.add("backend");
      capabilities.add("podman");
      add("backendFast");
      if (MIGRATION_PATH.test(file)) add("migrations");
      if (SEED_PATH.test(file)) {
        add("seed");
        add("backendFull");
      }
      if (
        SENSITIVE_BACKEND.test(file) ||
        MIGRATION_PATH.test(file) ||
        backendFileTouchesRowLockOrTenantFloor(file)
      ) {
        add("backendFull");
      }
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
    notes.push("Playwright does not verify the native mobile UI; the evidence is Jest and a review in Expo.");
  }
  // A document can carry a gate without carrying an area: the commission rate is
  // stated in PRODUCT.md and charged in code, so editing the prose alone still
  // has something to check.
  if (!areas.size && !gates.size) {
    notes.push("Changes only in documentation/other files, no mandatory gates beyond PR consistency.");
  }

  return {
    areas: [...areas].sort(),
    capabilities: [...capabilities].sort(),
    gates: Object.fromEntries([...gates.entries()]),
    notes,
  };
}

// Capability derivation for a backlog task. An explicit `cap:a,b` tag in the
// task row overrides the ID-prefix heuristic. A task whose prefix is missing
// here silently falls back to `podman`, so a web task would skip browser QA:
// every gate a task needs must be named in its own row. `validate-backlog.mjs`
// enforces that.
export const KNOWN_CAPABILITIES = ["git", "github", "mobile-toolchain", "playwright", "podman"];

// The task list names the gates in its last column, so nothing is inferred from
// the ID. The previous list guessed from the ID prefix and fell back to
// `podman`, which meant an unrecognised prefix quietly sent a web task to an
// environment with no browser and skipped browser QA entirely.
export function capabilitiesForTaskRow(_taskId, rowText) {
  const cells = String(rowText ?? "")
    .split(/(?<!\\)\|/)
    .slice(1, -1)
    .map((item) => item.replace(/\\\|/g, "|").trim());
  const gates = cells[cells.length - 1] ?? "";
  if (!gates || gates === "—") return [];
  return gates.split(",").map((item) => item.trim()).filter(Boolean).sort();
}

export function findTaskRow(backlogText, taskId) {
  // `taskId` reaches a RegExp, so an unescaped `.` or `*` from `--task` would
  // match a foreign row and report the wrong capabilities.
  const escaped = String(taskId).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const line = String(backlogText).split(/\r?\n/).find((row) => row.includes(`| ${taskId} `) || row.includes(`|${taskId}|`) || row.match(new RegExp(`^\\|\\s*${escaped}\\s*\\|`)));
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
    const backlogPath = path.join(process.cwd(), "docs/backlog/zadania.md");
    const backlog = fs.existsSync(backlogPath) ? fs.readFileSync(backlogPath, "utf8") : "";
    const row = findTaskRow(backlog, taskId);
    const capabilities = capabilitiesForTaskRow(taskId, row ?? "");
    const unknown = capabilities.filter((item) => !KNOWN_CAPABILITIES.includes(item));
    const output = { taskId, foundInBacklog: row !== null, capabilities, unknown };
    console.log(json ? JSON.stringify(output, null, 2) : `TASK ${taskId} capabilities: ${capabilities.join(", ")}${row === null ? " (WARNING: no backlog row found)" : ""}`);
    // A typo in the ID used to resolve to `podman` and a green light, which is
    // the one answer that lets a run start on a task that does not exist.
    // A typo in a cap tag (`cap:pdoman`) used to pass just as quietly.
    if (row === null) {
      console.error(`ERROR: nie znaleziono ${taskId} w docs/backlog/zadania.md`);
      process.exitCode = 1;
    } else if (unknown.length) {
      console.error(`ERROR: nieznane capability: ${unknown.join(", ")} (znane: ${KNOWN_CAPABILITIES.join(", ")})`);
      process.exitCode = 1;
    }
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
  console.log(`Areas: ${result.areas.join(", ") || "none"}`);
  console.log(`Required capabilities: ${result.capabilities.join(", ")}`);
  for (const [gate, commands] of Object.entries(result.gates)) {
    console.log(`\n[${gate}]`);
    for (const command of commands) console.log(`  - ${command}`);
  }
  for (const note of result.notes) console.log(`\nNOTE: ${note}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exitCode = 1;
  }
}
