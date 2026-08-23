#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { capabilitiesForTaskRow, findTaskRow, requiredChecksForFiles } from "./required-checks.mjs";

let failed = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed += 1;
}

let result = requiredChecksForFiles(["scripts/claude/preflight.mjs"]);
check("automation change requires full automation gate", "automation" in result.gates && result.areas.includes("automation"));
check("automation gate validates skills", result.gates.automation.some((c) => c.includes("validate-skills.mjs")));
check("automation gate validates subagents", result.gates.automation.some((c) => c.includes("validate-subagents.mjs")));

result = requiredChecksForFiles([".claude/skills/drively-web/SKILL.md", ".mcp.json"]);
check("skill and mcp config are automation", "automation" in result.gates);

result = requiredChecksForFiles(["apps/backend/apps/schools/services/lessons.py"]);
check("backend change requires fast lane", "backendFast" in result.gates && result.capabilities.includes("podman"));

// A pure read/aggregate selector, no select_for_update and no tenant-scope
// import: an actually plain backend file, unlike `lessons.py` above (see the
// QA-TESTS-002 block below for why that one is not a safe "plain" example).
result = requiredChecksForFiles(["apps/backend/apps/schools/selectors/course_offers.py"]);
check("plain backend change does not force full postgres", !("backendFull" in result.gates), JSON.stringify(result.gates));

// QA-TESTS-002: a filename word list cannot see row locking or the
// tenant-scope role entry, so `lessons.py` and `db_scope.py` used to pass
// every required gate on the SQLite fast lane, where both guarantees are
// no-ops. The classifier now reads the changed file's own content.
for (const file of [
  "apps/backend/apps/schools/services/lessons.py",
  "apps/backend/apps/schools/services/lesson_mutations.py",
  "apps/backend/apps/common/db_scope.py",
]) {
  result = requiredChecksForFiles([file]);
  check(`${file} requires the full postgres lane (row lock or tenant floor)`, "backendFull" in result.gates, JSON.stringify(result.gates));
}

// Also a synthetic path (no real `models/lesson.py`, singular), so this
// pins that a nonexistent file cannot crash the content check, it simply
// finds nothing and falls through to the (real) migration-path match.
result = requiredChecksForFiles(["apps/backend/apps/schools/models/lesson.py"]);
check("model change requires migrations gate and full lane", "migrations" in result.gates && "backendFull" in result.gates);

result = requiredChecksForFiles(["apps/backend/apps/common/demo_seed/users.py"]);
check("seed change requires seed and full gates", "seed" in result.gates && "backendFull" in result.gates);

result = requiredChecksForFiles(["apps/backend/apps/payments/api/webhooks.py"]);
check("payment change requires security review", "security" in result.gates);

result = requiredChecksForFiles(["apps/web/src/app/(dashboard)/kalendarz/page.tsx"]);
check("web change requires web gate and browser QA", "web" in result.gates && "browserQa" in result.gates);
check("web change requires playwright capability", result.capabilities.includes("playwright"));
check("plain route change has no wide smoke", !("browserSmokeWide" in result.gates));

result = requiredChecksForFiles(["apps/web/src/components/Button.tsx"]);
check("shared UI requires wide browser smoke", "browserSmokeWide" in result.gates);

result = requiredChecksForFiles(["apps/web/src/app/(auth)/logowanie/lib/service.ts"]);
check("web auth requires security review", "security" in result.gates);

result = requiredChecksForFiles(["apps/mobile/app/index.tsx"]);
check("mobile change requires mobile gate", "mobile" in result.gates);
check("mobile note forbids playwright claim", result.notes.some((n) => n.includes("natywnego UI")));
check("mobile change does not require playwright", !result.capabilities.includes("playwright"));

result = requiredChecksForFiles(["docs/features/courses.md"]);
check("docs-only change has no gates", Object.keys(result.gates).length === 0 && result.notes.length === 1);

// QA-DEPS-006: a dependency bump is exactly when a fresh CVE most likely
// enters the tree, so the audit gate has to fire on the files that name the
// version, not only when scripts/claude/** happens to be touched too.
for (const file of ["package.json", "pnpm-lock.yaml", "apps/backend/requirements.txt", "apps/backend/requirements.lock", "apps/backend/requirements-dev.txt"]) {
  result = requiredChecksForFiles([file]);
  check(`${file} requires the dependency audit gate`, "dependencyAudit" in result.gates, JSON.stringify(result.gates));
}
result = requiredChecksForFiles(["apps/backend/apps/schools/services/lessons.py"]);
check("an unrelated backend change does not require the dependency audit gate", !("dependencyAudit" in result.gates));
result = requiredChecksForFiles(["scripts/claude/preflight.mjs"]);
check("the automation gate still runs the dependency audit validator", result.gates.automation.some((c) => c.includes("validate-dependency-audit.mjs")));

result = requiredChecksForFiles(["apps/web/src/app/page.tsx", "apps/backend/apps/schools/api/views.py", "scripts/claude/dev-env.mjs"]);
check("cross-cutting change accumulates all areas", ["automation", "backend", "web"].every((a) => result.areas.includes(a)));

// task capability derivation
check("MOB task maps to mobile toolchain", capabilitiesForTaskRow("L26-MOB-L02", "").includes("mobile-toolchain"));
check("DOC task maps to playwright+podman", JSON.stringify(capabilitiesForTaskRow("L26-DOC-03", "")) === JSON.stringify(["playwright", "podman"]));
check("PAY task maps to podman", JSON.stringify(capabilitiesForTaskRow("L26-PAY-02", "")) === JSON.stringify(["podman"]));
check("unknown prefix defaults to podman", JSON.stringify(capabilitiesForTaskRow("L26-XYZ-01", "")) === JSON.stringify(["podman"]));
check("explicit cap tag overrides prefix", JSON.stringify(capabilitiesForTaskRow("L26-PAY-02", "| L26-PAY-02 | ... cap:playwright,podman ... |")) === JSON.stringify(["playwright", "podman"]));

// `/^L26-MOB-/` does not match `L26-MOBP-01`: the character after MOB is `P`,
// not `-`, so the policy-parity tasks used to fall through to `podman`.
check("MOBP task maps to mobile toolchain, not podman", JSON.stringify(capabilitiesForTaskRow("L26-MOBP-01", "")) === JSON.stringify(["mobile-toolchain"]));

// Every Phase 1.5 prefix used to be unknown, so nine web tasks asked for podman
// and would have skipped browser QA entirely.
for (const id of ["L26-STD-02", "L26-LIFE-01", "L26-IDENT-01", "L26-ABAC-01", "L26-ONB-01"]) {
  check(`${id} resolves to podman by prefix, not fallback`, JSON.stringify(capabilitiesForTaskRow(id, "")) === JSON.stringify(["podman"]));
}
for (const id of ["L26-UST-01", "L26-SHELL-01", "L26-DS-01", "L26-FRM-01", "L26-KOM-01", "L26-LEX-04", "L26-HYG-04"]) {
  check(`${id} requires browser QA`, capabilitiesForTaskRow(id, "").includes("playwright"), JSON.stringify(capabilitiesForTaskRow(id, "")));
}

// The cap regex was unanchored, so any prose word ending in `cap:` won the row.
check(
  "recap: in prose is not a cap tag",
  JSON.stringify(capabilitiesForTaskRow("L26-PAY-02", "| L26-PAY-02 | recap:wszystko dziala |")) === JSON.stringify(["podman"]),
  JSON.stringify(capabilitiesForTaskRow("L26-PAY-02", "| L26-PAY-02 | recap:wszystko dziala |")),
);
check(
  "handicap: in prose is not a cap tag",
  JSON.stringify(capabilitiesForTaskRow("L26-DOC-01", "| L26-DOC-01 | handicap:brak |")) === JSON.stringify(["playwright", "podman"]),
);
// `[a-z0-9,-]+` stopped at the space and silently dropped `podman`.
check(
  "cap tag tolerates a space after the comma",
  JSON.stringify(capabilitiesForTaskRow("L26-MOB-L02", "| x | cap:playwright, podman |")) === JSON.stringify(["playwright", "podman"]),
  JSON.stringify(capabilitiesForTaskRow("L26-MOB-L02", "| x | cap:playwright, podman |")),
);

const rows = [
  "| ID | P | Stan | Wynik | Zależność | Sesja |",
  "|---|---:|---:|---|---|---:|",
  "| L26-FND-01 | P0 | ✅ | Pierwszy wiersz | Ten dokument | S00 |",
  "| L26-DOC-03 | P0 | X | Wydruk karty | Slice 1/3 | S09 |",
].join("\n");
check("findTaskRow locates the row", findTaskRow(rows, "L26-DOC-03")?.includes("Wydruk karty") === true);
check("findTaskRow returns null for missing task", findTaskRow(rows, "L26-NOPE-01") === null);
// `--task "L26-.*"` used to reach RegExp unescaped and match the first row.
check("findTaskRow does not treat the task id as a pattern", findTaskRow(rows, "L26-.*") === null, String(findTaskRow(rows, "L26-.*")));

// The gate reads its test commands off disk, so "a new tool is missing from the
// list" cannot happen any more and asserting it would only compare a directory
// with itself. What can still break is the reader: a wrong path or a wrong
// suffix would quietly hand back an empty gate that passes everything.
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const automationGate = requiredChecksForFiles(["scripts/claude/preflight.mjs"]).gates.automation;
const toolchainTestCount = [["scripts/claude"], [".claude/hooks"]].reduce(
  (total, [dir]) =>
    total +
    fs.readdirSync(path.join(repoRoot, dir)).filter((name) => name.endsWith(".test.mjs")).length,
  0,
);
check("the automation gate finds the toolchain tests at all", toolchainTestCount >= 20, String(toolchainTestCount));
check(
  "the automation gate runs every test it found plus the validators",
  automationGate.filter((command) => command.includes(".test.mjs")).length === toolchainTestCount,
);
check(
  "the automation gate still runs the validators themselves",
  automationGate.some((command) => command.endsWith("validate-backlog.mjs")),
);

// A nested `.claude/` is the agent toolchain, not the app it sits in.
for (const file of ["apps/web/.claude/skills/x/SKILL.md", "apps/mobile/.claude/skills/y/SKILL.md"]) {
  const nested = requiredChecksForFiles([file]);
  check(`${file} runs the automation gate`, "automation" in nested.gates, JSON.stringify(nested.areas));
  check(`${file} does not ask for app gates`, nested.areas.join() === "automation", JSON.stringify(nested.areas));
}

if (failed) {
  console.error(`${failed} required-checks test(s) failed`);
  process.exit(1);
}
console.log("All required-checks tests passed");
