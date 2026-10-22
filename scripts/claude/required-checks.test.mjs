#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { capabilitiesForTaskRow, findTaskRow, requiredChecksForFiles, runGates, splitRunnable } from "./required-checks.mjs";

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

// A web test reads these mobile files (readFileSync('../mobile/...')), so changing one alone
// must still run the web tests; a mobile file no web test reads must not.
for (const file of ["apps/mobile/src/features/students/StudentPaperworkGroups.tsx", "apps/mobile/src/theme/tokens.json"]) {
  result = requiredChecksForFiles([file]);
  check(`${file} runs the web tests that read it`, "webTests" in result.gates && "mobile" in result.gates, JSON.stringify(result.gates));
}
result = requiredChecksForFiles(["apps/mobile/src/features/feed/tasks.ts"]);
check("a mobile file no web test reads keeps to the mobile gates", !("webTests" in result.gates), JSON.stringify(result.gates));

for (const file of [
  "apps/backend/apps/users/legal.py",
  "apps/web/src/app/(landing)/regulamin/lib/content.tsx",
  "apps/web/src/app/(landing)/polityka-prywatnosci/lib/content.tsx",
]) {
  result = requiredChecksForFiles([file]);
  check(`${file} compares the legal versions`, "legalVersions" in result.gates, JSON.stringify(result.gates));
}
result = requiredChecksForFiles(["apps/web/src/app/(landing)/regulamin/page.tsx"]);
check("a legal page without the version does not compare them", !("legalVersions" in result.gates));

result = requiredChecksForFiles(["apps/backend/apps/schools/services/lessons.py"]);
check("backend change requires fast lane", "backendFast" in result.gates && result.capabilities.includes("podman"));

// A pure read/aggregate selector, no select_for_update and no tenant-scope
// import: an actually plain backend file, unlike `lessons.py` above (see the
// row-lock block below for why that one is not a safe "plain" example).
result = requiredChecksForFiles(["apps/backend/apps/schools/selectors/review_quality.py"]);
check("plain backend change does not force full postgres", !("backendFull" in result.gates), JSON.stringify(result.gates));

// Row locking and the tenant-scope role are invisible to a filename,
// so the classifier reads the changed file's content.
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
check(
  "the browser gate serves the production build, not next dev",
  result.gates.browserQa[0].startsWith("node scripts/claude/web-e2e.mjs") && !result.gates.browserQa.some((c) => c.includes("dev-env.mjs start")),
);
check("plain route change has no wide smoke", !("browserSmokeWide" in result.gates));

result = requiredChecksForFiles(["apps/web/src/components/Button.tsx"]);
check("shared UI requires wide browser smoke", "browserSmokeWide" in result.gates);

result = requiredChecksForFiles(["apps/web/src/app/(auth)/logowanie/lib/service.ts"]);
check("web auth requires security review", "security" in result.gates);

result = requiredChecksForFiles(["apps/mobile/app/index.tsx"]);
check("mobile change requires mobile gate", "mobile" in result.gates);
check("mobile note forbids playwright claim", result.notes.some((n) => n.includes("native mobile UI")));
check("mobile change does not require playwright", !result.capabilities.includes("playwright"));

result = requiredChecksForFiles(["docs/features/courses.md"]);
check(
  "a docs-only change runs the link check and nothing else",
  Object.keys(result.gates).join() === "markdownLinks" && result.areas.length === 0,
  JSON.stringify(result.gates),
);
result = requiredChecksForFiles(["apps/backend/apps/schools/services/lessons.py"]);
check("a code-only change does not run the link check", !("markdownLinks" in result.gates));
result = requiredChecksForFiles(["scripts/claude/preflight.mjs"]);
check("the automation gate runs the Markdown link validator", result.gates.automation.some((c) => c.includes("validate-markdown-links.mjs")));

// A dependency bump is exactly when a fresh CVE most likely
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
check("the automation gate runs the copy-paste validator", result.gates.automation.some((c) => c.includes("validate-code-duplication.mjs")));
for (const file of ["apps/web/src/app/page.tsx", "apps/mobile/src/lib/api.ts", "apps/mobile/app/index.tsx", "apps/backend/apps/schools/services/lessons.py", ".jscpd-baseline.json"]) {
  result = requiredChecksForFiles([file]);
  check(`${file} requires the copy-paste gate`, "duplication" in result.gates, JSON.stringify(result.gates));
}
result = requiredChecksForFiles(["docs/features/README.md"]);
check("a documentation change does not require the copy-paste gate", !("duplication" in result.gates));
check("a documentation change does not require the file-length gate", !("fileLength" in result.gates));
check("an unrelated documentation change does not require the environment docs gate", !("envDocs" in result.gates));
for (const file of ["apps/backend/config/settings.py", "compose.prod.yml", "apps/web/next.config.ts", "docs/development/environment.md", "apps/web/src/lib/site-origin.ts"]) {
  result = requiredChecksForFiles([file]);
  check(`${file} requires the environment docs gate`, "envDocs" in result.gates, JSON.stringify(result.gates));
}
result = requiredChecksForFiles(["scripts/claude/preflight.mjs"]);
check("the automation gate runs the environment docs validator", result.gates.automation.some((c) => c.includes("validate-env-docs.mjs")));
for (const file of ["apps/web/src/app/page.tsx", "apps/backend/apps/schools/services/lessons.py", "scripts/claude/preflight.mjs", "scripts/claude/file-length-baseline.json"]) {
  result = requiredChecksForFiles([file]);
  check(`${file} requires the file-length gate`, "fileLength" in result.gates, JSON.stringify(result.gates));
}
result = requiredChecksForFiles(["apps/backend/tests/schools/test_services.py"]);
check("a test file does not require the file-length gate", !("fileLength" in result.gates));
result = requiredChecksForFiles(["scripts/claude/preflight.mjs"]);
check("the automation gate runs the file-length validator", result.gates.automation.some((c) => c.includes("validate-file-length.mjs")));
for (const file of ["apps/web/tests/lib/rate-limit-copy.test.ts", "apps/backend/tests/schools/test_services.py", ".claude/hooks/checkpoint-work.mjs", "scripts/claude/comment-length-baseline.json"]) {
  result = requiredChecksForFiles([file]);
  check(`${file} requires the comment-length gate`, "commentLength" in result.gates, JSON.stringify(result.gates));
}
result = requiredChecksForFiles(["docs/features/README.md"]);
check("a documentation change does not require the comment-length gate", !("commentLength" in result.gates));
result = requiredChecksForFiles(["scripts/claude/preflight.mjs"]);
check("the automation gate runs the comment-length validator", result.gates.automation.some((c) => c.includes("validate-comment-length.mjs")));
result = requiredChecksForFiles(["scripts/claude/preflight.mjs"]);
check("the automation gate runs the status label parity validator", result.gates.automation.some((c) => c.includes("validate-status-label-parity.mjs")));
check("the automation gate runs the documentation path validator", result.gates.automation.some((c) => c.includes("validate-doc-paths.mjs")));
check("the automation gate runs the test title language validator", result.gates.automation.some((c) => c.includes("validate-test-title-language.mjs")));

result = requiredChecksForFiles(["apps/web/src/app/page.tsx", "apps/backend/apps/schools/api/views.py", "scripts/claude/dev-env.mjs"]);
check("cross-cutting change accumulates all areas", ["automation", "backend", "web"].every((a) => result.areas.includes(a)));

// The row names its gates in the last column,
// so nothing is guessed from the ID.
const gateRow = (gates) => `| PANEL-01 | ⬜ | Kryterium | — | — | tak | ${gates} |`;
check("a row naming one gate resolves to it", JSON.stringify(capabilitiesForTaskRow("PANEL-01", gateRow("podman"))) === JSON.stringify(["podman"]));
check("a row naming two gates resolves to both, sorted", JSON.stringify(capabilitiesForTaskRow("PANEL-01", gateRow("podman,playwright"))) === JSON.stringify(["playwright", "podman"]));
check("a row naming no gate resolves to none", JSON.stringify(capabilitiesForTaskRow("PANEL-01", gateRow("—"))) === JSON.stringify([]));
check("a missing row resolves to none rather than podman", JSON.stringify(capabilitiesForTaskRow("PANEL-01", "")) === JSON.stringify([]));
// The gate column is the last one, so prose earlier in the row cannot win it.
check(
  "prose in the criterion is not read as a gate",
  JSON.stringify(capabilitiesForTaskRow("PANEL-01", "| PANEL-01 | ⬜ | Uruchom podman i playwright | — | — | tak | mobile-toolchain |")) === JSON.stringify(["mobile-toolchain"]),
  JSON.stringify(capabilitiesForTaskRow("PANEL-01", "| PANEL-01 | ⬜ | Uruchom podman i playwright | — | — | tak | mobile-toolchain |")),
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

// The gate reads its test commands off disk, so what can break is the reader:
// a wrong path or suffix would return an empty gate that passes everything.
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

// --run executes each literal command once and lists the placeholder steps.
const split = splitRunnable({
  a: ["node scripts/claude/x.mjs", "pnpm nx check web"],
  b: ["node scripts/claude/x.mjs", "pnpm nx test backend (full PostgreSQL lane)", "scripts/claude/backend-worktree-check.ps1 test-fast <touched tests>"],
});
check("run dedupes a command shared by two gates", split.runnable.join("|") === "node scripts/claude/x.mjs|pnpm nx check web", JSON.stringify(split));
check("run lists annotated steps as manual", split.manual.length === 2, JSON.stringify(split.manual));

const lines = [];
const ran = runGates(
  { a: ["node ok.mjs", "node bad.mjs"], b: ["pnpm nx test backend (full PostgreSQL lane)"] },
  { execute: (command) => ({ status: command.includes("bad") ? 3 : 0, seconds: 0, tail: "    tail" }), log: (line) => lines.push(line) },
);
check("run returns the failed commands", ran.join() === "node bad.mjs", JSON.stringify(ran));
check("run reports every outcome", lines.some((line) => line.startsWith("FAIL node bad.mjs (exit 3")) && lines.at(-1) === "GATES FAIL ran=2 failed=1 manual=1", JSON.stringify(lines));

if (failed) {
  console.error(`${failed} required-checks test(s) failed`);
  process.exit(1);
}
console.log("All required-checks tests passed");
