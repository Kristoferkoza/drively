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
    "node scripts/claude/validate-no-em-dash.mjs",
    "node scripts/claude/validate-commission-rate.mjs",
    "node scripts/claude/validate-dependency-audit.mjs",
  ],
  backendFast: ["scripts/claude/backend-worktree-check.ps1 test-fast <dotknięte testy>", "scripts/claude/backend-worktree-check.ps1 check"],
  backendFull: ["pnpm nx test backend (pełna linia PostgreSQL)"],
  migrations: ["makemigrations --check --dry-run (w kontenerze przez wrapper)", "scripts/claude/backend-worktree-check.ps1 test-fast <testy dotkniętego obszaru>"],
  seed: ["scripts/claude/backend-worktree-check.ps1 test-fast tests/ -k seed", "pnpm nx test backend (idempotencja i timezone na PostgreSQL)"],
  web: ["pnpm nx check web", "pnpm nx test web", "pnpm nx build web"],
  browserQa: ["node scripts/claude/dev-env.mjs start", "pnpm exec playwright test", "browser QA zmienionych tras (skill drively-browser-qa)"],
  browserSmokeWide: ["browser QA na dodatkowych viewportach (360/768/1920) dla współdzielonego UI"],
  mobile: ["pnpm nx check mobile", "pnpm --dir apps/mobile test"],
  commission: ["node scripts/claude/validate-commission-rate.mjs"],
  dependencyAudit: ["node scripts/claude/validate-dependency-audit.mjs"],
  security: ["Agent(drively-security-reviewer) przed publikacją PR-a"],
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
    if (AUTOMATION_PATH.test(file)) {
      areas.add("automation");
      add("automation");
      continue;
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
    notes.push("Playwright nie weryfikuje natywnego UI mobile; dowodem są Jest i przegląd w Expo.");
  }
  // A document can carry a gate without carrying an area: the commission rate is
  // stated in PRODUCT.md and charged in code, so editing the prose alone still
  // has something to check.
  if (!areas.size && !gates.size) {
    notes.push("Zmiany wyłącznie w dokumentacji/innych plikach, brak obowiązkowych bramek poza spójnością PR-a.");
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
// every prefix used by the queue must be listed. `validate-backlog.mjs`
// enforces that.
export const KNOWN_CAPABILITIES = ["git", "github", "mobile-toolchain", "playwright", "podman"];

const PREFIX_CAPABILITIES = [
  // Mobile-only. `MOBP` (policy/parity refactor) must be matched before the
  // broader `MOB` family, and neither may swallow the other: `/^L26-MOB-/`
  // does not match `L26-MOBP-01`, which is why MOBP is spelled out.
  // `MDS` is the mobile design system redesign: tokens, primitives, and the
  // screens rebuilt on them. Verified on an emulator, never in a browser.
  [/^L26-(MOB|MOBP|MDS)-/i, ["mobile-toolchain"]],
  // Web-facing: a change here reaches a route, so browser QA is mandatory.
  // `HYG` (code hygiene sweep) defaults here because most of its rows touch web
  // primitives; the backend-only and mobile-only rows carry an explicit cap tag.
  // `KON` (contract debt between DRF and Zod) and `OPER` (platform operator:
  // legal documents, consent versioning, support surface) both land on a route,
  // so they belong here rather than with the backend-only family.
  [/^L26-(UX|DS|DOC|FRM|DISC|AN|OPS|FIN|FUNNEL|MKT|KUR|KAD|EGZ|HAR|FLO|UST|SHELL|TEO|KOM|SUPPLY|LEX|SUPPORT|HYG|KON|OPER|HOME)-/i, ["playwright", "podman"]],
  // Accessibility work is verified in a browser and nowhere else.
  [/^L26-DOST-/i, ["playwright"]],
  // Backend, infrastructure and decision-only work. `RUN` is the production
  // runtime family: images, healthcheck, cache, backup drill, query budget.
  [/^L26-(DATA|SEED|PAY|SEC|THEORY|FND|DZ|PREM|STD|LIFE|IDENT|ABAC|ONB|RT|OBS|REL|UAT|RUN)-/i, ["podman"]],
  // Human-only gates (owner audits): no agent capabilities required.
  [/^L26-AUD-/i, []],
];

// `capabilitiesForTaskRow` cannot express "I did not recognise this prefix":
// its fallback and a genuine backend task both return ["podman"]. The queue
// validator needs the difference, so the check is exposed separately.
export function hasKnownPrefix(taskId) {
  return PREFIX_CAPABILITIES.some(([pattern]) => pattern.test(taskId));
}

export function capabilitiesForTaskRow(taskId, rowText) {
  // Anchored so that `recap:`/`handicap:` in prose cannot be read as a cap tag.
  // A space after a comma would silently truncate the list, so it is allowed
  // here and rejected by validate-backlog.mjs rather than parsed as an end.
  const explicit = String(rowText ?? "").match(/(?:^|[\s|])cap:([a-z0-9,\s-]*[a-z0-9])/i);
  if (explicit) return explicit[1].split(",").map((item) => item.trim()).filter(Boolean).sort();
  for (const [pattern, caps] of PREFIX_CAPABILITIES) {
    if (pattern.test(taskId)) return [...caps].sort();
  }
  return ["podman"];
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
    const backlogPath = path.join(process.cwd(), "docs/backlog/launch-2026.md");
    const backlog = fs.existsSync(backlogPath) ? fs.readFileSync(backlogPath, "utf8") : "";
    const row = findTaskRow(backlog, taskId);
    const capabilities = capabilitiesForTaskRow(taskId, row ?? "");
    const unknown = capabilities.filter((item) => !KNOWN_CAPABILITIES.includes(item));
    const output = { taskId, foundInBacklog: row !== null, capabilities, unknown };
    console.log(json ? JSON.stringify(output, null, 2) : `TASK ${taskId} capabilities: ${capabilities.join(", ")}${row === null ? " (UWAGA: nie znaleziono wiersza w backlogu)" : ""}`);
    // A typo in the ID used to resolve to `podman` and a green light, which is
    // the one answer that lets a run start on a task that does not exist.
    // A typo in a cap tag (`cap:pdoman`) used to pass just as quietly.
    if (row === null) {
      console.error(`ERROR: nie znaleziono ${taskId} w docs/backlog/launch-2026.md`);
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
