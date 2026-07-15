#!/usr/bin/env node
import assert from "node:assert/strict";
import {
  buildTaskPrompt,
  classifyLeftoverWorktree,
  collectLeftoverWorktrees,
  diagnoseFailedSession,
  explainGithubFallbackRejection,
  formatDiagnosticReport,
  inferCompletedOutcome,
  newPrNumbers,
  parseStructuredOutput,
  parseWorktreePorcelain,
  runManagedCleanup,
  runNightLoop,
  taskResultSchema,
  validateOutcome,
  writeDiagnosticLog,
} from "./night-loop.mjs";

const prompt = buildTaskPrompt({
  capacity: 3,
  trainState: {
    openCount: 2,
    linear: true,
    errors: [],
    tip: { number: 2, stackId: "L26-X", slice: 1, totalSlices: 2, backlogStatus: "in-progress" },
  },
});
assert.match(prompt, /dokładnie jednego pełnego zadania/);
assert.match(prompt, /maksymalnie 3 nowych PR-ów/);
assert.match(prompt, /Nie rozpoczynaj drugiego zadania/);
assert.match(prompt, /Nie pobieraj pełnych body wszystkich PR-ów/);

assert.deepEqual(newPrNumbers([1, 2], [1, 2, 4, 3, 4]), [3, 4]);
assert.equal(taskResultSchema.properties.status.enum.includes("complete"), true);

const parsed = parseStructuredOutput(JSON.stringify({
  is_error: false,
  structured_output: {
    status: "complete",
    task_id: "L26-X",
    task_complete: true,
    prs_created: 2,
    pr_numbers: [3, 4],
    incomplete_reason: "",
    summary_pl: "Zadanie ukończone.",
  },
}));
assert.equal(parsed.task_complete, true);
assert.equal(parseStructuredOutput(JSON.stringify({ is_error: false, result: "Zadanie ukończone." })), null);
assert.equal(parseStructuredOutput(JSON.stringify({
  is_error: false,
  result: JSON.stringify(parsed),
})).task_id, "L26-X");

assert.equal(validateOutcome(parsed, [3, 4], 2), null);
assert.match(validateOutcome(parsed, [3, 4], 1), /przekroczył budżet/);
assert.match(validateOutcome({ ...parsed, pr_numbers: [3] }, [3, 4], 2), /nie zgadza się/);
assert.match(validateOutcome({
  ...parsed,
  status: "no_work",
  task_complete: false,
  prs_created: 1,
  pr_numbers: [3],
}, [3], 2), /no_work/);
assert.match(validateOutcome({ ...parsed, task_complete: false }, [3, 4], 2), /complete/);

const prBody = ({ slice, total = 3, status, next }) => `Stack-ID: L26-X
Slice: ${slice}/${total}
Base-branch: main
Depends-on: none
Backlog-status: ${status}
Next-slice: ${next}
Verification: passed`;
const afterOpenPrs = [
  { number: 3, body: prBody({ slice: 1, status: "in-progress", next: "Dodać API." }) },
  { number: 4, body: prBody({ slice: 2, status: "in-progress", next: "Dodać UI." }) },
  { number: 5, body: prBody({ slice: 3, status: "complete", next: "none" }) },
];
const inferred = inferCompletedOutcome({
  beforeState: { tip: null },
  afterState: {
    linear: true,
    tip: {
      number: 5,
      stackId: "L26-X",
      slice: 3,
      totalSlices: 3,
      backlogStatus: "complete",
      nextSlice: "none",
      verification: "passed",
    },
  },
  afterOpenPrs,
  created: [3, 4, 5],
  capacity: 20,
});
assert.equal(inferred.status, "complete");
assert.deepEqual(inferred.pr_numbers, [3, 4, 5]);
// Regression: Claude Code may return success without structured_output after all
// three PRs were created. GitHub metadata remains sufficient proof of completion.
assert.equal(parseStructuredOutput(JSON.stringify({
  type: "result",
  subtype: "success",
  is_error: false,
  result: "Zadanie zostało ukończone w trzech PR-ach.",
})), null);
assert.equal(inferCompletedOutcome({
  beforeState: { tip: null },
  afterState: {
    linear: true,
    tip: {
      number: 5,
      stackId: "L26-X",
      slice: 3,
      totalSlices: 3,
      backlogStatus: "complete",
      nextSlice: "none",
      verification: "passed",
    },
  },
  afterOpenPrs,
  created: [3, 4],
  capacity: 20,
}), null);
assert.equal(inferCompletedOutcome({
  beforeState: { tip: null },
  afterState: {
    linear: true,
    tip: {
      number: 5,
      stackId: "L26-X",
      slice: 3,
      totalSlices: 3,
      backlogStatus: "in-progress",
      nextSlice: "Dokończyć.",
      verification: "passed",
    },
  },
  afterOpenPrs,
  created: [3, 4, 5],
  capacity: 20,
}), null);

const continuationPrs = [
  { number: 4, body: prBody({ slice: 2, status: "in-progress", next: "Dodać UI." }) },
  { number: 5, body: prBody({ slice: 3, status: "complete", next: "none" }) },
];
assert.equal(inferCompletedOutcome({
  beforeState: {
    tip: {
      stackId: "L26-X",
      slice: 1,
      totalSlices: 3,
      backlogStatus: "in-progress",
    },
  },
  afterState: {
    linear: true,
    tip: {
      number: 5,
      stackId: "L26-X",
      slice: 3,
      totalSlices: 3,
      backlogStatus: "complete",
      nextSlice: "none",
      verification: "passed",
    },
  },
  afterOpenPrs: continuationPrs,
  created: [4, 5],
  capacity: 20,
}).status, "complete");

assert.match(explainGithubFallbackRejection({
  afterState: {
    tip: {
      number: 58,
      backlogStatus: "complete",
      verification: "blocked",
      slice: 1,
      totalSlices: 1,
      nextSlice: "none",
    },
  },
  created: [58],
}), /PR #58 ma Verification: blocked/);

// Lifecycle cleanup: the runner delegates every deletion to the audited script and
// runs it at start, after each fresh task session and before returning.
const cleanupCall = [];
runManagedCleanup("start", (command, args) => {
  cleanupCall.push({ command, args });
  return { status: 0 };
});
assert.equal(cleanupCall[0].command, process.execPath);
assert.match(cleanupCall[0].args[0], /cleanup-agent-worktrees\.mjs$/);
assert.deepEqual(cleanupCall[0].args.slice(1), ["--all"]);

const completePr = [{
  number: 9,
  headRefName: "claude/l26-x/01",
  baseRefName: "main",
  body: prBody({ slice: 1, total: 1, status: "complete", next: "none" }),
}];
const sessionResult = (outcome) => ({
  status: 0,
  stdout: JSON.stringify({ is_error: false, structured_output: outcome }),
  stderr: "",
});
const silent = () => {};
function loopHarness({ outcome, sessionThrows = false, cleanup, createdPrs = [9] }) {
  const stages = [];
  let sessions = 0;
  const exit = runNightLoop({
    target: 1,
    maxOpen: 20,
    listPrs: () => (sessions ? createdPrs : []),
    loadPrs: () => (sessions && createdPrs.length ? completePr : []),
    runSession: () => {
      sessions += 1;
      if (sessionThrows) throw new Error("sesja padła");
      return sessionResult(outcome);
    },
    cleanup: (stage) => {
      stages.push(stage);
      return cleanup ? cleanup(stage) : true;
    },
    log: silent,
    warn: silent,
    error: silent,
  });
  return { exit, stages };
}

const completed = loopHarness({
  outcome: {
    status: "complete",
    task_id: "L26-X",
    task_complete: true,
    prs_created: 1,
    pr_numbers: [9],
    incomplete_reason: "",
    summary_pl: "Zadanie ukończone.",
  },
});
assert.equal(completed.exit, 0);
assert.deepEqual(completed.stages, ["start", "session", "stop"]);

const blocked = loopHarness({
  outcome: {
    status: "blocked",
    task_id: "L26-X",
    task_complete: false,
    prs_created: 1,
    pr_numbers: [9],
    incomplete_reason: "Bloker produktowy.",
    summary_pl: "Zablokowane.",
  },
});
assert.equal(blocked.exit, 2);
assert.deepEqual(blocked.stages, ["start", "session", "stop"]);

const crashed = (() => {
  try {
    loopHarness({ sessionThrows: true, cleanup: () => false });
    return null;
  } catch (error) {
    return error;
  }
})();
// A failing cleanup reports itself but never masks the original runner failure.
assert.equal(crashed.message, "sesja padła");

const cleanupOnlyFailure = loopHarness({
  outcome: {
    status: "no_work",
    task_id: "",
    task_complete: false,
    prs_created: 0,
    pr_numbers: [],
    incomplete_reason: "Brak zadań.",
    summary_pl: "Brak pracy.",
  },
  createdPrs: [],
  cleanup: (stage) => stage !== "stop",
});
assert.equal(cleanupOnlyFailure.exit, 1);

// --- Diagnostyka braku structured_output ---------------------------------

// Pusty stdout nie jest prawidłowym JSON-em i musi trafić na ścieżkę fallbacku,
// nie udawać poprawnego wyniku.
assert.throws(() => parseStructuredOutput(""));

// Fałszywy git odpowiadający po wzorcu argumentów, żeby klasyfikacja worktree
// była testowalna bez prawdziwego repozytorium.
const fakeGit = ({ statusOut = "", statusStatus = 0, count = "0", countStatus = 0, list } = {}) => (args) => {
  if (args[0] === "worktree") return { status: 0, stdout: list ?? "", stderr: "" };
  if (args.includes("status")) return { status: statusStatus, stdout: statusOut, stderr: "" };
  if (args.includes("rev-list")) return { status: countStatus, stdout: count, stderr: "" };
  return { status: 0, stdout: "", stderr: "" };
};
const wt = { path: "/repo/.claude/worktrees/agent-x", branch: "claude/l26-x/01" };

// Pusty, czysty branch bez PR-a jest bezpieczny do sprzątnięcia.
const emptyEntry = classifyLeftoverWorktree({ git: fakeGit({}), prLookup: () => null, worktree: wt });
assert.equal(emptyEntry.empty, true);
assert.equal(emptyEntry.preserve, false);
assert.match(emptyEntry.recovery, /cleanup-agent-worktrees\.mjs --branch claude\/l26-x\/01/);

// Brudny worktree jest zachowywany.
const dirtyEntry = classifyLeftoverWorktree({ git: fakeGit({ statusOut: " M plik.ts" }), prLookup: () => null, worktree: wt });
assert.equal(dirtyEntry.dirty, true);
assert.equal(dirtyEntry.preserve, true);
assert.match(dirtyEntry.recovery, /niezacommitowane/);

// Lokalny commit bez PR-a jest zachowywany, a procedura odzyskania podaje komendę PR.
const commitEntry = classifyLeftoverWorktree({ git: fakeGit({ count: "2" }), prLookup: () => null, worktree: wt });
assert.equal(commitEntry.hasCommits, true);
assert.equal(commitEntry.localCommits, 2);
assert.equal(commitEntry.preserve, true);
assert.match(commitEntry.recovery, /gh pr create --base main --head claude\/l26-x\/01/);

// Istniejący PR jest wykrywany i wskazywany w procedurze odzyskania.
const prEntry = classifyLeftoverWorktree({ git: fakeGit({}), prLookup: () => 70, worktree: wt });
assert.equal(prEntry.hasPr, true);
assert.equal(prEntry.prNumber, 70);
assert.equal(prEntry.preserve, true);
assert.match(prEntry.recovery, /PR #70 istnieje/);

// Nieczytelny status (np. uszkodzony worktree) jest traktowany jako brudny.
const unreadable = classifyLeftoverWorktree({ git: fakeGit({ statusStatus: 128 }), prLookup: () => null, worktree: wt });
assert.equal(unreadable.dirty, true);
assert.equal(unreadable.preserve, true);

// Porcelain parsuje ścieżkę i branch; collectLeftoverWorktrees odsiewa główny worktree.
const list = "worktree C:/repo\nHEAD abc\nbranch refs/heads/main\n\nworktree C:/repo/.claude/worktrees/agent-x\nHEAD def\nbranch refs/heads/claude/l26-x/01\n";
assert.equal(parseWorktreePorcelain(list).length, 2);
const collected = collectLeftoverWorktrees({ git: fakeGit({ list, count: "1" }), prLookup: () => null });
assert.equal(collected.length, 1);
assert.equal(collected[0].branch, "claude/l26-x/01");

// Raport zawiera branch, ścieżkę worktree, kod wyjścia i instrukcję odzyskania.
const report = formatDiagnosticReport({
  fallbackReason: "Claude Code response has no structured_output",
  claudeExitCode: 0,
  created: [],
  worktrees: [commitEntry],
  logPath: "/repo/.claude/reports/night-loop/log.json",
});
assert.match(report, /branch: claude\/l26-x\/01/);
assert.match(report, /worktree: \/repo\/\.claude\/worktrees\/agent-x/);
assert.match(report, /Kod wyjścia Claude Code: 0/);
assert.match(report, /log\.json/);
assert.match(report, /odzyskanie: .*gh pr create/);
// Przerwany proces (status null) jest opisany czytelnie.
assert.match(
  formatDiagnosticReport({ fallbackReason: "x", claudeExitCode: null, created: [], worktrees: [], logPath: "l" }),
  /nieznany \(proces przerwany\)/,
);

// Surowy stdout/stderr i kod wyjścia są zapisywane w logu diagnostycznym.
let written = null;
const logPath = writeDiagnosticLog({
  dir: "/repo/.claude/reports/night-loop",
  clock: () => "2026-07-15T00:00:00.000Z",
  invocation: { status: 0, stdout: "SUROWY-STDOUT", stderr: "SUROWY-STDERR" },
  created: [],
  fallbackReason: "brak structured_output",
  worktrees: [emptyEntry],
  fsImpl: { mkdirSync: () => {}, writeFileSync: (p, c) => { written = { p, c }; } },
});
assert.match(logPath, /night-loop-2026-07-15T00-00-00-000Z\.json$/);
const persisted = JSON.parse(written.c);
assert.equal(persisted.stdout, "SUROWY-STDOUT");
assert.equal(persisted.stderr, "SUROWY-STDERR");
assert.equal(persisted.claudeExitCode, 0);
assert.equal(persisted.fallbackReason, "brak structured_output");

// diagnoseFailedSession spina zbieranie worktree, zapis logu i raport.
let diagWritten = null;
const diag = diagnoseFailedSession({
  invocation: { status: 0, stdout: "{}", stderr: "" },
  created: [],
  fallbackReason: "brak structured_output",
  git: fakeGit({ list, count: "3" }),
  prLookup: () => null,
  dir: "/repo/.claude/reports/night-loop",
  clock: () => "2026-07-15T01:02:03.000Z",
  fsImpl: { mkdirSync: () => {}, writeFileSync: (p, c) => { diagWritten = c; } },
});
assert.equal(diag.worktrees.length, 1);
assert.match(diag.report, /ZACHOWANY/);
assert.ok(diagWritten && JSON.parse(diagWritten).worktrees.length === 1);

// --- Integracja pętli na ścieżce fallbacku -------------------------------

function failureHarness({ sessionResult, createdPrs = [], loadPrsResult = [], cleanup } = {}) {
  const errors = [];
  const stages = [];
  const diagCalls = [];
  let sessions = 0;
  const exit = runNightLoop({
    target: 1,
    maxOpen: 20,
    listPrs: () => (sessions ? createdPrs : []),
    loadPrs: () => (sessions ? loadPrsResult : []),
    runSession: () => { sessions += 1; return sessionResult; },
    cleanup: (stage) => { stages.push(stage); return cleanup ? cleanup(stage) : true; },
    diagnose: (arg) => { diagCalls.push(arg); return { report: "RAPORT-DIAG", logPath: "log.json", worktrees: [] }; },
    log: () => {},
    warn: () => {},
    error: (m) => errors.push(String(m)),
  });
  return { exit, stages, errors, diagCalls };
}

// Brak structured_output (poprawny exit, prozaiczny wynik): diagnostyka biegnie,
// pętla zatrzymuje się bez ponawiania, cleanup nadal się wykonuje.
const noStructured = failureHarness({
  sessionResult: { status: 0, stdout: JSON.stringify({ is_error: false, result: "Zrobione." }), stderr: "" },
});
assert.equal(noStructured.exit, 1);
assert.equal(noStructured.diagCalls.length, 1);
assert.deepEqual(noStructured.diagCalls[0].created, []);
assert.equal(noStructured.diagCalls[0].fallbackReason, "Claude Code response has no structured_output");
assert.ok(noStructured.errors.some((line) => line.includes("RAPORT-DIAG")));
assert.deepEqual(noStructured.stages, ["start", "session", "stop"]);

// Niezerowy kod wyjścia Claude Code trafia do fallbackReason.
const nonZero = failureHarness({ sessionResult: { status: 3, stdout: "", stderr: "boom" } });
assert.equal(nonZero.exit, 1);
assert.equal(nonZero.diagCalls[0].fallbackReason, "Claude Code exited with code 3");

// Pusty stdout przy exit 0: parsowanie rzuca, fallback nadal diagnozuje.
const emptyStdout = failureHarness({ sessionResult: { status: 0, stdout: "", stderr: "" } });
assert.equal(emptyStdout.exit, 1);
assert.equal(emptyStdout.diagCalls.length, 1);

// PR faktycznie powstał, ale brak structured_output: created trafia do diagnostyki.
const prButNoOutput = failureHarness({
  sessionResult: { status: 0, stdout: JSON.stringify({ is_error: false, result: "Zrobione." }), stderr: "" },
  createdPrs: [42],
});
assert.deepEqual(prButNoOutput.diagCalls[0].created, [42]);
assert.equal(prButNoOutput.exit, 1);

// Błąd cleanupu nie maskuje diagnostyki pierwotnej sesji.
const cleanupMasks = failureHarness({
  sessionResult: { status: 0, stdout: JSON.stringify({ is_error: false, result: "Zrobione." }), stderr: "" },
  cleanup: (stage) => stage !== "stop",
});
assert.equal(cleanupMasks.exit, 1);
assert.ok(cleanupMasks.errors.some((line) => line.includes("RAPORT-DIAG")));

// --- Journal runu ----------------------------------------------------------

// Udana sesja emituje zdarzenia start/result/summary; awaria journalu nigdy nie
// przerywa runu.
{
  const events = [];
  let journalSessions = 0;
  const exit = runNightLoop({
    target: 1,
    maxOpen: 20,
    listPrs: () => (journalSessions ? [9] : []),
    loadPrs: () => (journalSessions ? completePr : []),
    runSession: () => sessionResult((journalSessions += 1, {
      status: "complete",
      task_id: "L26-X",
      task_complete: true,
      prs_created: 1,
      pr_numbers: [9],
      incomplete_reason: "",
      summary_pl: "Zadanie ukończone.",
    })),
    cleanup: () => true,
    log: silent,
    warn: silent,
    error: silent,
    journal: (type, payload) => events.push({ type, payload }),
  });
  assert.equal(exit, 0);
  const types = events.map((event) => event.type);
  assert.deepEqual(types, ["session-start", "session-result", "run-summary"]);
  assert.equal(events[1].payload.taskId, "L26-X");
  assert.equal(events[2].payload.prsCreated, 1);
}

{
  const exit = runNightLoop({
    target: 1,
    maxOpen: 20,
    listPrs: () => [],
    loadPrs: () => [],
    runSession: () => sessionResult({
      status: "no_work",
      task_id: "",
      task_complete: false,
      prs_created: 0,
      pr_numbers: [],
      incomplete_reason: "Brak zadań.",
      summary_pl: "Brak pracy.",
    }),
    cleanup: () => true,
    log: silent,
    warn: silent,
    error: silent,
    journal: () => { throw new Error("dysk pełny"); },
  });
  assert.equal(exit, 0, "awaria journalu nie może zepsuć runu");
}

console.log("Night loop tests OK");
