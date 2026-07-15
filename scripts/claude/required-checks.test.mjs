#!/usr/bin/env node
import { capabilitiesForTaskRow, findTaskRow, requiredChecksForFiles } from "./required-checks.mjs";

let failed = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed += 1;
}

let result = requiredChecksForFiles(["scripts/claude/night-loop.mjs"]);
check("automation change requires full automation gate", "automation" in result.gates && result.areas.includes("automation"));
check("automation gate includes cleanup dry-run strict", result.gates.automation.some((c) => c.includes("--dry-run --strict")));
check("automation gate includes train state", result.gates.automation.some((c) => c.includes("--require-linear")));

result = requiredChecksForFiles([".claude/skills/drively-web/SKILL.md", ".mcp.json"]);
check("skill and mcp config are automation", "automation" in result.gates);

result = requiredChecksForFiles(["apps/backend/apps/schools/services/lessons.py"]);
check("backend change requires fast lane", "backendFast" in result.gates && result.capabilities.includes("podman"));
check("plain backend change does not force full postgres", !("backendFull" in result.gates));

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

result = requiredChecksForFiles(["apps/web/src/app/page.tsx", "apps/backend/apps/schools/api/views.py", "scripts/claude/dev-env.mjs"]);
check("cross-cutting change accumulates all areas", ["automation", "backend", "web"].every((a) => result.areas.includes(a)));

// task capability derivation
check("MOB task maps to mobile toolchain", capabilitiesForTaskRow("L26-MOB-L02", "").includes("mobile-toolchain"));
check("DOC task maps to playwright+podman", JSON.stringify(capabilitiesForTaskRow("L26-DOC-03", "")) === JSON.stringify(["playwright", "podman"]));
check("PAY task maps to podman", JSON.stringify(capabilitiesForTaskRow("L26-PAY-02", "")) === JSON.stringify(["podman"]));
check("unknown prefix defaults to podman", JSON.stringify(capabilitiesForTaskRow("L26-XYZ-01", "")) === JSON.stringify(["podman"]));
check("explicit cap tag overrides prefix", JSON.stringify(capabilitiesForTaskRow("L26-PAY-02", "| L26-PAY-02 | ... cap:playwright,podman ... |")) === JSON.stringify(["playwright", "podman"]));

const backlog = [
  "| ID | P | Stan | Wynik | Zależność | Sesja |",
  "|---|---:|---:|---|---|---:|",
  "| L26-DOC-03 | P0 | X | Wydruk karty | Slice 1/3 | S09 |",
].join("\n");
check("findTaskRow locates the row", findTaskRow(backlog, "L26-DOC-03")?.includes("Wydruk karty") === true);
check("findTaskRow returns null for missing task", findTaskRow(backlog, "L26-NOPE-01") === null);

if (failed) {
  console.error(`${failed} required-checks test(s) failed`);
  process.exit(1);
}
console.log("All required-checks tests passed");
