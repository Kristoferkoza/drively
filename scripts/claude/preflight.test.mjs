#!/usr/bin/env node
import { classifyGithubAuth, formatReport, runPreflight, summarize } from "./preflight.mjs";

let failed = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed += 1;
}

const pass = (id, level, capability) => ({ id, level, capability, ok: true, detail: "ok" });
const fail = (id, level, capability) => ({ id, level, capability, ok: false, detail: "zle" });

// summarize classification
let summary = summarize([pass("a", "global"), pass("b", "capability", "playwright"), pass("c", "warning")]);
check("all green is ok", summary.ok && !summary.blockedCapabilities.length);

summary = summarize([fail("gh", "global"), pass("pw", "capability", "playwright")]);
check("global failure blocks", !summary.ok && summary.globalBlockers[0].id === "gh");

summary = summarize([pass("gh", "global"), fail("mcp", "capability", "playwright"), fail("browser", "capability", "playwright"), fail("podman", "capability", "podman")]);
check("capability failure does not block globally", summary.ok);
check("blocked capabilities are deduped and sorted", JSON.stringify(summary.blockedCapabilities) === JSON.stringify(["playwright", "podman"]));

summary = summarize([pass("gh", "global"), fail("disk", "warning")]);
check("warning never blocks", summary.ok && summary.warnings.length === 1);

// report format
const report = formatReport(summarize([fail("gh", "global"), fail("mcp", "capability", "playwright")]));
check("report names global blocker", report.includes("BLOCKED globally (gh)"));
check("report names blocked capability", report.includes("Unavailable capabilities: playwright"));
const okReport = formatReport(summarize([pass("gh", "global")]));
check("ok report says preflight ok", okReport.includes("PREFLIGHT: OK") && okReport.includes("All capabilities available."));

// runPreflight with injected checks: exceptions become global blockers
const injected = await runPreflight({
  checkSet: {
    fine: () => pass("fine", "global"),
    boom: () => { throw new Error("check failure"); },
    slow: async () => pass("slow", "capability", "playwright"),
  },
});
check("async checks are awaited", injected.results.some((r) => r.id === "slow" && r.ok));
check("throwing check becomes a global blocker", injected.globalBlockers.some((r) => r.id === "boom" && r.detail.includes("check failure")));

// skipGithub skips only githubAuth
const skipped = await runPreflight({
  skipGithub: true,
  checkSet: {
    githubAuth: () => fail("github-auth", "global"),
    other: () => pass("other", "global"),
  },
});
check("skipGithub omits the github check", skipped.ok && !skipped.results.some((r) => r.id === "github-auth"));

// github-auth measures the capability, not the declaration: an invalid keyring
// entry beside a working API blocked a whole night globally.
{
  const keyringLies = classifyGithubAuth({
    probe: { status: 0, stdout: "[]", stderr: "" },
    status: { status: 1, stderr: "The token in keyring is invalid." },
  });
  check("a working API is not a blocker despite a gh auth status error", keyringLies.ok);
  check("the keyring mismatch is still reported", /keyring/.test(keyringLies.detail));

  const everythingWorks = classifyGithubAuth({ probe: { status: 0 }, status: { status: 0 } });
  check("full agreement reports logged in", everythingWorks.ok && everythingWorks.detail === "logged in");

  const noAccess = classifyGithubAuth({
    probe: { status: 1, stderr: "HTTP 401: Bad credentials" },
    status: { status: 1 },
  });
  check("a real lack of API access stays a global blocker", !noAccess.ok && noAccess.level === "global");
  check("the blocker suggests the fix", /gh auth refresh/.test(noAccess.detail));
}

if (failed) {
  console.error(`${failed} preflight test(s) failed`);
  process.exit(1);
}
console.log("All preflight tests passed");
