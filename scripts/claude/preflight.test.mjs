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
check("report names global blocker", report.includes("ZABLOKOWANY globalnie (gh)"));
check("report names blocked capability", report.includes("Niedostępne capability: playwright"));
const okReport = formatReport(summarize([pass("gh", "global")]));
check("ok report says preflight ok", okReport.includes("PREFLIGHT: OK") && okReport.includes("Wszystkie capability dostępne."));

// runPreflight with injected checks: exceptions become global blockers
const injected = await runPreflight({
  checkSet: {
    fine: () => pass("fine", "global"),
    boom: () => { throw new Error("awaria checku"); },
    slow: async () => pass("slow", "capability", "playwright"),
  },
});
check("async checks are awaited", injected.results.some((r) => r.id === "slow" && r.ok));
check("throwing check becomes a global blocker", injected.globalBlockers.some((r) => r.id === "boom" && r.detail.includes("awaria checku")));

// skipGithub skips only githubAuth
const skipped = await runPreflight({
  skipGithub: true,
  checkSet: {
    githubAuth: () => fail("github-auth", "global"),
    other: () => pass("other", "global"),
  },
});
check("skipGithub omits the github check", skipped.ok && !skipped.results.some((r) => r.id === "github-auth"));

// github-auth mierzy zdolność, nie deklarację: nieważny wpis w keyringu przy
// działającym API blokował globalnie całą noc.
{
  const keyringKlamie = classifyGithubAuth({
    probe: { status: 0, stdout: "[]", stderr: "" },
    status: { status: 1, stderr: "The token in keyring is invalid." },
  });
  check("działające API nie jest blokerem mimo błędu gh auth status", keyringKlamie.ok);
  check("rozbieżność keyringu jest jednak raportowana", /keyring/.test(keyringKlamie.detail));

  const wszystkoDziala = classifyGithubAuth({ probe: { status: 0 }, status: { status: 0 } });
  check("pełna zgodność raportuje zalogowany", wszystkoDziala.ok && wszystkoDziala.detail === "zalogowany");

  const brakDostepu = classifyGithubAuth({
    probe: { status: 1, stderr: "HTTP 401: Bad credentials" },
    status: { status: 1 },
  });
  check("realny brak dostępu do API pozostaje globalnym blokerem", !brakDostepu.ok && brakDostepu.level === "global");
  check("bloker podpowiada naprawę", /gh auth refresh/.test(brakDostepu.detail));
}

if (failed) {
  console.error(`${failed} preflight test(s) failed`);
  process.exit(1);
}
console.log("All preflight tests passed");
