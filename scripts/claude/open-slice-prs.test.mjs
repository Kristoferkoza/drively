#!/usr/bin/env node
import { MAX_WAITING, classify, rowsMarkedStarted } from "./open-slice-prs.mjs";

let failed = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed += 1;
}

const queueDiff = (...lines) =>
  ["diff --git a/docs/backlog/zadania.md b/docs/backlog/zadania.md", "--- a/docs/backlog/zadania.md", "+++ b/docs/backlog/zadania.md", ...lines].join("\n");
const waitingBody = "## Cel\n\nx\n\n```\nBacklog-status: in-progress\nVerification: passed\n```";
const pr = (number, headRefName, body = waitingBody) => ({ number, headRefName, body });

check(
  "reads the row a diff marks started",
  JSON.stringify(rowsMarkedStarted(queueDiff("-| DEBT-35 | ⬜ | a | — | — | tak | playwright |", "+| DEBT-35 | 🟡 | a | — | — | tak | playwright |"))) === '["DEBT-35"]',
);
check(
  "ignores a 🟡 row added in another file",
  rowsMarkedStarted("diff --git a/docs/x.md b/docs/x.md\n+| DEBT-35 | 🟡 | a |").length === 0,
);

let report = classify([pr(1777, "claude/debt-35-x")], () => queueDiff("+| DEBT-35 | 🟡 | a | — | — | tak | playwright |"));
check("a PR waiting for a gate lets the loop go on", !report.stop && report.pomin === "DEBT-35", JSON.stringify(report));

report = classify([pr(1780, "claude/qa-12-x", "```\nBacklog-status: complete\n```")], () => queueDiff("-| QA-12 | ⬜ | a |"));
check("a completed PR still open is a turn that did not land", report.stop && report.blocking[0].number === 1780, JSON.stringify(report));

report = classify([pr(1781, "claude/x", "no metadata")], () => "");
check("a PR without metadata stops the loop", report.stop, JSON.stringify(report));

report = classify([pr(1782, "claude/analysis-20261001-1200-duplicates", "x"), pr(1783, "feature/owner", "x")], () => {
  throw new Error("must not read these diffs");
});
check("ignores the analysis session and branches outside claude/*", !report.stop && report.waiting.length === 0, JSON.stringify(report));

const many = Array.from({ length: MAX_WAITING + 1 }, (_, index) => pr(1790 + index, `claude/w-${index}`));
report = classify(many, (number) => queueDiff(`+| W-${number} | 🟡 | a | — | — | tak | playwright |`));
check("too many waiting PRs stop the loop", report.stop && report.blocking.length === 0, JSON.stringify(report));

if (failed) {
  console.error(`${failed} open-slice-prs test(s) failed`);
  process.exitCode = 1;
} else {
  console.log("All open-slice-prs tests passed");
}
