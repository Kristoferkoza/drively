#!/usr/bin/env node
import { checkScope, resolveBase } from "./check-audit-pr-scope.mjs";

let failed = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed += 1;
}

check(
  "accepts exactly one docs/qa/sesje/ file",
  checkScope(["docs/qa/sesje/2026-08-19-design-a-biuro-prowadzi-kursanta.md"]).ok,
);
check(
  "accepts one docs/qa/sesje/ file plus launch-2026.md",
  checkScope([
    "docs/qa/sesje/2026-08-19-design-a-biuro-prowadzi-kursanta.md",
    "docs/backlog/launch-2026.md",
  ]).ok,
);
check(
  "rejects a shared registry file touched directly",
  !checkScope(["docs/qa/znaleziska.md"]).ok,
);
check(
  "rejects pokrycie.md touched directly, even alongside a session file",
  !checkScope([
    "docs/qa/sesje/2026-08-19-design-a-biuro-prowadzi-kursanta.md",
    "docs/qa/pokrycie.md",
  ]).ok,
);
check(
  "rejects two docs/qa/sesje/ files in one PR",
  !checkScope([
    "docs/qa/sesje/2026-08-19-design-a-biuro-prowadzi-kursanta.md",
    "docs/qa/sesje/2026-08-19-prawo-caly-zakres-domeny-prawo.md",
  ]).ok,
);
check("rejects a path under apps/", !checkScope([
  "docs/qa/sesje/2026-08-19-design-a-biuro-prowadzi-kursanta.md",
  "apps/web/src/app/page.tsx",
]).ok);
check("rejects any docs/backlog file other than launch-2026.md", !checkScope(["docs/backlog/prawo/00-spec-obowiazki-prawne.md"]).ok);
check("rejects an empty diff as out of scope, not vacuously in scope", !checkScope([]).ok);

const result = checkScope(["apps/backend/apps/schools/models.py"]);
check("names the offending path", result.offending.includes("apps/backend/apps/schools/models.py"), JSON.stringify(result));

// The remote base wins over a stale local one: mirrors the regression
// fixed in scripts/claude/check-pr-content.mjs (commit 0ed0ffc8): a
// worktree leaves local `main` checked out elsewhere and it does not move,
// so resolving the local ref first silently inspects a stale range.
check("prefers origin/<base> when both resolve", resolveBase("main", () => true) === "origin/main");
check("falls back to the local ref when only it resolves", resolveBase("main", (ref) => ref === "main") === "main");
check("returns null when neither resolves", resolveBase("main", () => false) === null);
check("does not double-prefix a base already given as origin/*", resolveBase("origin/main", () => true) === "origin/main");

if (failed) {
  console.error(`${failed} check-audit-pr-scope test(s) failed`);
  process.exit(1);
}
console.log("All check-audit-pr-scope tests passed");
