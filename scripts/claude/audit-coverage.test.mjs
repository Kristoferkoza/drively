#!/usr/bin/env node
import { parseCoverage, computeDrift, selectNext, selectNextBatch, assertEveryRowParsed } from "./audit-coverage.mjs";

let failed = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed += 1;
}

const HEADER = [
  "| Domena | Obszar | Zasięg | Tryb | Ostatnio sprawdzone | Stan | Nota |",
  "|---|---|---|---|---|---|---|",
];
const row = (overrides = {}) => {
  const cells = {
    domena: "design", obszar: "A. Test", zasieg: "apps/web/src/app/a/**",
    tryb: "kod", checked: "abc1234 (2026-08-01)", stan: "[ ]", nota: "—",
    ...overrides,
  };
  return `| ${cells.domena} | ${cells.obszar} | ${cells.zasieg} | ${cells.tryb} | ${cells.checked} | ${cells.stan} | ${cells.nota} |`;
};
const table = (...rows) => ["## Test", ...HEADER, ...rows].join("\n");

let parsed = parseCoverage(table(row()));
check("parses one row", parsed.length === 1, JSON.stringify(parsed));
check("reads domena", parsed[0]?.domena === "design");
check("reads zasieg as array", Array.isArray(parsed[0]?.zasieg) && parsed[0].zasieg[0] === "apps/web/src/app/a/**");
check("reads last-checked commit and date", parsed[0]?.lastChecked?.commit === "abc1234" && parsed[0].lastChecked.date === "2026-08-01");

parsed = parseCoverage(table(row({ checked: "—" })));
check("treats '—' as never checked", parsed[0]?.lastChecked === null);

// The shipped registry writes both cells as inline code, one pair of
// backticks around the whole cell. A pathspec that keeps the backticks
// matches nothing in `git log --`, so every kod row would stay silent.
parsed = parseCoverage(table(row({
  zasieg: "`apps/web/src/app/(dashboard)/szkoly/[slug]/kursanci/; apps/web/src/app/(dashboard)/szkoly/[slug]/operacje/`",
  checked: "`abc1234 (2026-08-01)`",
})));
check(
  "strips markdown backticks from the zasieg cell",
  parsed[0]?.zasieg.length === 2
    && parsed[0].zasieg[0] === "apps/web/src/app/(dashboard)/szkoly/[slug]/kursanci/"
    && parsed[0].zasieg[1] === "apps/web/src/app/(dashboard)/szkoly/[slug]/operacje/",
  JSON.stringify(parsed[0]?.zasieg),
);
check(
  "strips markdown backticks from the last-checked cell",
  parsed[0]?.lastChecked?.commit === "abc1234" && parsed[0].lastChecked.date === "2026-08-01",
  JSON.stringify(parsed[0]?.lastChecked),
);

// computeDrift: a "kod" row is stale when the latest commit touching its
// watched paths is newer than lastChecked.
const kodRow = parseCoverage(table(row({ tryb: "kod", checked: "abc1234 (2026-08-01)" })))[0];
let drift = computeDrift([kodRow], {
  latestCommitForPaths: () => ({ sha: "def5678", date: "2026-08-15" }),
  today: () => new Date("2026-08-18"),
});
check("kod row drifts when a newer commit touches its paths", drift.length === 1 && drift[0].reason.includes("def5678"), JSON.stringify(drift));

drift = computeDrift([kodRow], {
  latestCommitForPaths: () => ({ sha: "abc1234", date: "2026-08-01" }),
  today: () => new Date("2026-08-18"),
});
check("kod row does not drift when the last touching commit is the one already recorded", drift.length === 0, JSON.stringify(drift));

// computeDrift: a "kalendarz-Ndni" row is stale after N days.
const calRow = parseCoverage(table(row({ tryb: "kalendarz-60dni", zasieg: "—", checked: "abc1234 (2026-06-01)" })))[0];
drift = computeDrift([calRow], { latestCommitForPaths: () => null, today: () => new Date("2026-08-18") });
check("kalendarz row drifts after its interval elapses", drift.length === 1, JSON.stringify(drift));

drift = computeDrift([calRow], { latestCommitForPaths: () => null, today: () => new Date("2026-06-10") });
check("kalendarz row does not drift before its interval elapses", drift.length === 0, JSON.stringify(drift));

// A row never checked always drifts, regardless of tryb.
const neverRow = parseCoverage(table(row({ checked: "—" })))[0];
drift = computeDrift([neverRow], { latestCommitForPaths: () => ({ sha: "x", date: "2026-01-01" }), today: () => new Date("2026-08-18") });
check("a never-checked row always drifts", drift.length === 1);

// rejestr-narracji rows never drift by this mechanism: they are governed
// by rejestr-narracji.md, not by git commits or calendar time.
const narrRow = parseCoverage(table(row({ tryb: "rejestr-narracji", zasieg: "—", checked: "—" })))[0];
drift = computeDrift([narrRow], { latestCommitForPaths: () => { throw new Error("must not be called"); }, today: () => new Date("2026-08-18") });
check("rejestr-narracji rows are excluded from drift computation", drift.length === 0);

// selectNext: prefers [!] and [ ] over [~]/[#], within the requested domain.
const rows = parseCoverage(table(
  row({ domena: "design", obszar: "A", stan: "[#]" }),
  row({ domena: "design", obszar: "B", stan: "[ ]" }),
  row({ domena: "bezpieczenstwo", obszar: "C", stan: "[ ]" }),
));
let next = selectNext(rows, { domain: "design" });
check("selectNext picks the untouched row over the deep one, within the domain", next?.obszar === "B", JSON.stringify(next));

next = selectNext(rows, {});
check("selectNext without --domain picks the first untouched row overall", next?.obszar === "B", JSON.stringify(next));

next = selectNext(parseCoverage(table(row({ stan: "[#]" }))), {});
check("selectNext returns null when nothing is selectable", next === null);

// A row whose stored Stan is deep/shallow but has drifted ranks as [!]:
// otherwise --refresh's report never reaches --next's picker, because
// nothing rewrites the Stan cell in the file (the script never does).
const driftRows = parseCoverage(table(
  row({ domena: "design", obszar: "A", stan: "[#]" }),
  row({ domena: "design", obszar: "B", stan: "[~]" }),
));
next = selectNext(driftRows, { domain: "design", drifted: new Set([driftRows[0].line]) });
check("selectNext treats a drifted [#] row as higher priority than an undrifted [~] row", next?.obszar === "A", JSON.stringify(next));

// selectNextBatch: same ranking as selectNext, but returns up to `count`
// distinct rows instead of one, for parallel dispatch (drively-qa-parallel).
const batchRows = parseCoverage(table(
  row({ domena: "design", obszar: "A", stan: "[#]" }),
  row({ domena: "design", obszar: "B", stan: "[ ]" }),
  row({ domena: "bezpieczenstwo", obszar: "C", stan: "[ ]" }),
  row({ domena: "wydajnosc", obszar: "D", stan: "[~]" }),
));
let batch = selectNextBatch(batchRows, { count: 2 });
check(
  "selectNextBatch returns the top 2 across domains, ranked the same as selectNext",
  batch.length === 2 && batch[0].obszar === "B" && batch[1].obszar === "C",
  JSON.stringify(batch),
);

batch = selectNextBatch(batchRows, { count: 10 });
check(
  "selectNextBatch returns fewer than requested when the registry runs out, never pads",
  batch.length === 3,
  JSON.stringify(batch),
);

batch = selectNextBatch(batchRows, { domain: "design", count: 5 });
check(
  "selectNextBatch respects --domain the same as selectNext",
  batch.length === 1 && batch[0].obszar === "B",
  JSON.stringify(batch),
);

check("selectNextBatch with count 1 matches selectNext", (() => {
  const a = selectNext(batchRows, {});
  const [b] = selectNextBatch(batchRows, { count: 1 });
  return a?.line === b?.line;
})());

// assertEveryRowParsed: a data-shaped line without exactly 7 cells is dropped
// by parseCoverage, so the CLI has to refuse rather than answer on a partial
// table.
const throws = (text) => {
  try {
    assertEveryRowParsed(text, parseCoverage(text));
    return null;
  } catch (error) {
    return error;
  }
};

const wholeTable = table(row({ obszar: "A" }), row({ obszar: "B" }));
check("a fully parsed table passes the CLI check", throws(wholeTable) === null);

const brokenTable = table(row({ obszar: "A" }), "| design | B. Missing a cell | — | kod | — | [ ] |");
const brokenError = throws(brokenTable);
check(
  "a row without 7 cells makes the CLI check refuse the whole table",
  brokenError !== null && brokenError.message.includes("1 of 2 data row(s)"),
  String(brokenError),
);

if (failed) {
  console.error(`${failed} audit-coverage test(s) failed`);
  process.exit(1);
}
console.log("All audit-coverage tests passed");
