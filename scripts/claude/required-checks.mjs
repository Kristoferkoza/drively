#!/usr/bin/env node
// Deterministic map from changed files to required gates, and from a task row to the
// capabilities it needs; the model may run more, never fewer.
// Usage: --base <ref> | --files a b c | --task <id>, each with [--json]; --run executes the gates.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { BASELINE as COMMENT_LENGTH_BASELINE, isMeasured as isCommentMeasured } from "./validate-comment-length.mjs";
import { BASELINE as FILE_LENGTH_BASELINE, isMeasured as isLengthMeasured } from "./validate-file-length.mjs";

// Test files are read from disk rather than listed,
// so none can silently drop out of the gate.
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
    "node scripts/claude/validate-account-deletion-parity.mjs",
    "node scripts/claude/validate-theory-exam-parity.mjs",
    "node scripts/claude/validate-doc-paths.mjs",
    "node scripts/claude/validate-env-docs.mjs",
    "node scripts/claude/validate-markdown-links.mjs",
    "node scripts/claude/validate-test-title-language.mjs",
    "node scripts/claude/validate-no-em-dash.mjs",
    "node scripts/claude/validate-agent-file-language.mjs",
    "node scripts/claude/validate-commission-rate.mjs",
    "node scripts/claude/validate-legal-version-parity.mjs",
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
  browserQa: [
    "node scripts/claude/web-e2e.mjs [spec] (next dev only where docs/development/browser-qa.md allows it)",
    "browser QA of the changed routes (skill drively-browser-qa)",
  ],
  browserSmokeWide: ["browser QA on the extra viewports (360/768/1920) for shared UI"],
  mobile: ["pnpm nx check mobile", "pnpm --dir apps/mobile test"],
  webTests: ["pnpm nx test web"],
  commission: ["node scripts/claude/validate-commission-rate.mjs"],
  legalVersions: ["node scripts/claude/validate-legal-version-parity.mjs"],
  dependencyAudit: ["node scripts/claude/validate-dependency-audit.mjs"],
  duplication: ["node scripts/claude/validate-code-duplication.mjs"],
  fileLength: ["node scripts/claude/validate-file-length.mjs"],
  commentLength: ["node scripts/claude/validate-comment-length.mjs"],
  envDocs: ["node scripts/claude/validate-env-docs.mjs"],
  markdownLinks: ["node scripts/claude/validate-markdown-links.mjs"],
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
// behind it, and the constant is what the code charges.
const COMMISSION_SOURCE =
  /^(PRODUCT\.md|apps\/backend\/apps\/payments\/constants\.py|docs\/backlog\/finanse\/adr-2026-07-21-model-prowizji\.md)$/;
// The backend's current legal versions and the numbers the web pages render beside the text.
const LEGAL_VERSION_SOURCE =
  /^apps\/(backend\/apps\/users\/legal\.py|web\/src\/app\/\(landing\)\/(regulamin|polityka-prywatnosci)\/lib\/content\.tsx)$/;
// A dependency bump is when a fresh CVE most likely enters, so the audit fires on the files
// that name versions, not only on scripts/claude/**.
const DEPENDENCY_SOURCE = /^(package\.json|pnpm-lock\.yaml|apps\/backend\/requirements(-dev)?\.(txt|lock))$/;
// Every file that reads or documents an environment variable, so a new one meets its table row.
const ENV_DOCS_SOURCE =
  /^(apps\/backend\/config\/settings\.py|compose\.prod\.yml|apps\/web\/next\.config\.ts|docs\/development\/environment\.md|apps\/web\/src\/.+\.(ts|tsx|mjs|js))$/;
// Mirrors the `path` list of .jscpd.json, the code the copy-paste gate scans.
const DUPLICATION_SCOPE = /^(apps\/web\/src\/|apps\/mobile\/(app|src)\/|apps\/backend\/apps\/|\.jscpd(-baseline)?\.json$)/;
const SHARED_WEB_UI = /apps\/web\/src\/(components|ui|design-system)\//i;
const WEB_SENSITIVE = /apps\/web\/.*(auth|logowanie|platnosci|payment)/i;
// Row locking and the tenant-scope role exist only on PostgreSQL, and a filename cannot say who
// uses them, so the changed file's content decides. Only `select_for_update` and the
// `TenantScopedManager` definition count; the reviewed scope helpers do not.
const ROW_LOCK_OR_TENANT_FLOOR_CONTENT = /select_for_update\s*\(|class TenantScopedManager\b/;
// A web test that reads a mobile file breaks when only that file changes, so the paths
// are read from the tests (literal `'../mobile/...'`, relative to `apps/web`).
const WEB_TESTS_DIR = "apps/web/tests";
const MOBILE_FILE_READ = /['"`]\.\.\/mobile\/([^'"`\s]+)['"`]/g;

function mobileFilesReadByWebTests() {
  const root = path.join(repoRoot, WEB_TESTS_DIR);
  const read = new Set();
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- WEB_TESTS_DIR is a literal above.
  for (const name of fs.readdirSync(root, { recursive: true })) {
    if (!/\.(ts|tsx|mjs|js)$/.test(name)) continue;
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- a file listed under WEB_TESTS_DIR.
    const content = fs.readFileSync(path.join(root, name), "utf8");
    for (const match of content.matchAll(MOBILE_FILE_READ)) read.add(`apps/mobile/${match[1]}`);
  }
  return read;
}

const MOBILE_FILES_READ_BY_WEB_TESTS = mobileFilesReadByWebTests();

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
    if (LEGAL_VERSION_SOURCE.test(file)) add("legalVersions");
    if (DEPENDENCY_SOURCE.test(file)) add("dependencyAudit");
    if (ENV_DOCS_SOURCE.test(file)) add("envDocs");
    // A link breaks where the text is edited or where its target is deleted, both Markdown.
    if (file.endsWith(".md")) add("markdownLinks");
    if (DUPLICATION_SCOPE.test(file)) add("duplication");
    if (isLengthMeasured(file) || file === FILE_LENGTH_BASELINE) add("fileLength");
    if (isCommentMeasured(file) || file === COMMENT_LENGTH_BASELINE) add("commentLength");
    if (AUTOMATION_PATH.test(file)) {
      areas.add("automation");
      add("automation");
      continue;
    }
    // The provisional product name can be typed into any app file, and the guard takes
    // a fraction of a second, so it runs on every app path.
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
      if (MOBILE_FILES_READ_BY_WEB_TESTS.has(file)) add("webTests");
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

// Capabilities a task needs, named in its own row's gates column; `validate-backlog.mjs`
// enforces that every gate is named there.
export const KNOWN_CAPABILITIES = ["git", "github", "mobile-toolchain", "playwright", "podman"];

// The gates come from the row's last column, never inferred from the ID prefix,
// which once sent a web task to an environment with no browser.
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

// A literal command line is run; one with a placeholder or a note (`<touched tests>`,
// `(full PostgreSQL lane)`) is a step for the agent, listed as MANUAL.
export function splitRunnable(gates) {
  const seen = new Set();
  const runnable = [];
  const manual = [];
  for (const command of Object.values(gates).flat()) {
    if (seen.has(command)) continue;
    seen.add(command);
    (/^(node|pnpm) /.test(command) && !/[<(]/.test(command) ? runnable : manual).push(command);
  }
  return { runnable, manual };
}

function executeCommand(command) {
  const logDir = path.join(repoRoot, ".claude/runtime/gates");
  fs.mkdirSync(logDir, { recursive: true });
  const logFile = path.join(logDir, `${command.replace(/[^a-z0-9]+/gi, "-").slice(0, 90)}.log`);
  const started = Date.now();
  // One at a time: two gates in parallel have exhausted this machine's memory.
  const result = spawnSync(command, { cwd: repoRoot, shell: true, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- the name is derived from a literal gate command.
  fs.writeFileSync(logFile, output);
  const tail = output.trim().split(/\r?\n/).slice(-15).map((line) => `    ${line}`).join("\n");
  return { status: result.status ?? 1, seconds: Math.round((Date.now() - started) / 1000), tail: `${tail}\n    log: ${path.relative(repoRoot, logFile)}` };
}

export function runGates(gates, { execute = executeCommand, log = console.log } = {}) {
  const { runnable, manual } = splitRunnable(gates);
  const failed = [];
  for (const command of runnable) {
    const { status, seconds, tail } = execute(command);
    log(`${status === 0 ? "PASS" : "FAIL"} ${command} (exit ${status}, ${seconds}s)`);
    if (status !== 0) {
      failed.push(command);
      log(tail);
    }
  }
  for (const command of manual) log(`MANUAL ${command}`);
  log(`GATES ${failed.length ? "FAIL" : "OK"} ran=${runnable.length} failed=${failed.length} manual=${manual.length}`);
  return failed;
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
  if (args.includes("--run")) {
    if (runGates(result.gates).length) process.exitCode = 1;
    for (const note of result.notes) console.log(`NOTE: ${note}`);
    return;
  }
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
