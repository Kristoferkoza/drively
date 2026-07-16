#!/usr/bin/env node
import fs from "node:fs";
import { withGithubRetry } from "./github-retry.mjs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { buildTrainState, loadOpenPrs, parseStackMetadata } from "./get-agent-train-state.mjs";
import { acquireLock, heartbeat, releaseLock, HEARTBEAT_INTERVAL_MS } from "./run-lock.mjs";
import { appendEvent, createRun, finishRun, newRunId } from "./night-runs.mjs";
import { sanitizeText } from "./sanitize-secrets.mjs";

export const taskResultSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    status: { enum: ["complete", "blocked", "no_work", "fatal"] },
    task_id: { type: "string" },
    task_complete: { type: "boolean" },
    prs_created: { type: "integer", minimum: 0 },
    pr_numbers: { type: "array", items: { type: "integer" } },
    incomplete_reason: { type: "string" },
    summary_pl: { type: "string" },
  },
  required: ["status", "task_id", "task_complete", "prs_created", "pr_numbers", "incomplete_reason", "summary_pl"],
};

export function buildTaskPrompt({ capacity, trainState, skipped = [] }) {
  const compactState = {
    openCount: trainState.openCount,
    linear: trainState.linear,
    errors: trainState.errors,
    tip: trainState.tip,
  };
  const skipNote = skipped.length
    ? `\nZadania zablokowane wcześniej w tym runie — NIE wybieraj ich ponownie: ${skipped.join(", ")}.\n`
    : "";
  return `To jest świeża, jednorazowa sesja koordynatora dla dokładnie jednego pełnego zadania backlogu.

Dostępny budżet tej iteracji: maksymalnie ${capacity} nowych PR-ów.
Minimalny stan autonomicznego stosu: ${JSON.stringify(compactState)}
${skipNote}
Zasady:
1. Najpierw ukończ aktywne zadanie z Backlog-status: in-progress. Jeśli go nie ma, wybierz pierwsze bezpieczne niezablokowane zadanie z kanonicznego backlogu.
2. Przed pierwszym PR-em nowego zadania ustal dokładną liczbę slice'ów. Nie zaczynaj, jeśli cały stos nie mieści się w budżecie ${capacity}; zwróć wtedy status no_work.
3. Zrealizuj wszystkie slice'y jednego zadania aż do Backlog-status: complete. Nie rozpoczynaj drugiego zadania w tej sesji.
4. Po każdym workerze zachowaj wyłącznie krótki ledger i potwierdź tip przez scripts/claude/get-agent-train-state.mjs. Nie pobieraj pełnych body wszystkich PR-ów.
5. Przy rzeczywistym blokerze lub błędzie bezpieczeństwa zakończ jako blocked i nie przechodź do innego zadania.
6. Opisy PR-ów są po polsku, bez Co-Authored-By. Każdy PR pozostaje w limicie 400 linii.
7. Odpowiedź końcowa ma być wyłącznie zwięzłym wynikiem zgodnym z wymaganym schematem structured output.`;
}

export function parseStructuredOutput(stdout) {
  const payload = JSON.parse(stdout);
  if (payload.is_error) throw new Error(payload.result || "Claude Code returned an error result");
  for (const candidate of [payload.structured_output, payload.result]) {
    if (candidate && typeof candidate === "object") return candidate;
    if (typeof candidate !== "string") continue;
    const text = candidate.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    try {
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed === "object") return parsed;
    } catch {
      // A normal prose result is handled by the GitHub-state fallback below.
    }
  }
  return null;
}

export function newPrNumbers(before, after) {
  const known = new Set(before);
  return [...new Set(after)].filter((number) => !known.has(number)).sort((a, b) => a - b);
}

export function validateOutcome(outcome, created, capacity) {
  if (!outcome || typeof outcome !== "object" || !Array.isArray(outcome.pr_numbers)) {
    return "wynik agenta nie ma wymaganego formatu";
  }
  if (!["complete", "blocked", "no_work", "fatal"].includes(outcome.status)
      || typeof outcome.task_id !== "string"
      || typeof outcome.task_complete !== "boolean"
      || !Number.isInteger(outcome.prs_created)
      || !outcome.pr_numbers.every(Number.isInteger)) {
    return "wynik agenta nie ma wymaganych pól lub typów";
  }
  const reported = [...outcome.pr_numbers].sort((a, b) => a - b);
  if (outcome.prs_created !== created.length || JSON.stringify(reported) !== JSON.stringify(created)) {
    return "wynik agenta nie zgadza się ze stanem PR-ów odczytanym z GitHuba";
  }
  if (created.length > capacity) {
    return `agent przekroczył budżet iteracji (${created.length}/${capacity} PR)`;
  }
  if (outcome.status === "no_work" && (created.length > 0 || outcome.task_complete)) {
    return "wynik no_work nie może zawierać nowych PR-ów ani oznaczać zadania jako ukończone";
  }
  if (outcome.status === "complete" && !outcome.task_complete) {
    return "wynik complete musi oznaczać całe zadanie jako ukończone";
  }
  return null;
}

export function inferCompletedOutcome({ beforeState, afterState, afterOpenPrs, created, capacity }) {
  if (!afterState.linear || created.length < 1 || created.length > capacity) return null;
  const tip = afterState.tip;
  if (!tip
      || tip.backlogStatus !== "complete"
      || tip.slice !== tip.totalSlices
      || String(tip.nextSlice || "").toLowerCase() !== "none"
      || tip.verification !== "passed"
      || !created.includes(tip.number)) {
    return null;
  }

  const createdSet = new Set(created);
  const taskPrs = afterOpenPrs.filter((pr) => createdSet.has(pr.number));
  if (taskPrs.length !== created.length) return null;
  const slices = taskPrs.map((pr) => ({ pr, metadata: parseStackMetadata(pr.body) }));
  if (slices.some(({ metadata }) => metadata.stackId !== tip.stackId
      || metadata.totalSlices !== tip.totalSlices
      || !metadata.slice
      || metadata.verification !== "passed")) {
    return null;
  }

  const continuing = beforeState.tip?.stackId === tip.stackId
    && beforeState.tip?.backlogStatus === "in-progress";
  const firstSlice = continuing ? beforeState.tip.slice + 1 : 1;
  if (continuing && beforeState.tip.totalSlices !== tip.totalSlices) return null;
  const expectedSlices = Array.from(
    { length: tip.totalSlices - firstSlice + 1 },
    (_, index) => firstSlice + index,
  );
  const actualSlices = slices.map(({ metadata }) => metadata.slice).sort((a, b) => a - b);
  if (JSON.stringify(actualSlices) !== JSON.stringify(expectedSlices)) return null;

  for (const { pr, metadata } of slices) {
    const isFinal = metadata.slice === tip.totalSlices;
    if (isFinal) {
      if (pr.number !== tip.number
          || metadata.backlogStatus !== "complete"
          || String(metadata.nextSlice || "").toLowerCase() !== "none") return null;
    } else if (metadata.backlogStatus !== "in-progress"
        || !metadata.nextSlice
        || String(metadata.nextSlice).toLowerCase() === "none") {
      return null;
    }
  }

  return {
    status: "complete",
    task_id: tip.stackId,
    task_complete: true,
    prs_created: created.length,
    pr_numbers: [...created],
    incomplete_reason: "",
    summary_pl: "Zadanie ukończone i potwierdzone na podstawie metadanych stosu PR-ów.",
  };
}

export function explainGithubFallbackRejection({ afterState, created }) {
  if (created.length < 1) return "GitHub nie zawiera nowego PR-a potwierdzającego wynik";
  const tip = afterState.tip;
  if (!tip) return "stos PR-ów nie ma jednoznacznego końcowego PR-a";
  if (tip.verification !== "passed") {
    return `końcowy PR #${tip.number} ma Verification: ${tip.verification || "missing"}; wymagane jest passed`;
  }
  if (tip.backlogStatus !== "complete") {
    return `końcowy PR #${tip.number} ma Backlog-status: ${tip.backlogStatus || "missing"}; wymagane jest complete`;
  }
  if (tip.slice !== tip.totalSlices || String(tip.nextSlice || "").toLowerCase() !== "none") {
    return `końcowy PR #${tip.number} nie potwierdza finalnego slice'a z Next-slice: none`;
  }
  return "metadane nowych PR-ów nie tworzą jednej kompletnej sekwencji slice'ów";
}

function value(args, name, fallback) {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : fallback;
}
function has(args, name) { return args.includes(name); }
function run(command, args, options = {}) {
  const invoke = () => {
    const result = spawnSync(command, args, {
      encoding: "utf8",
      maxBuffer: 50 * 1024 * 1024,
      ...options,
    });
    if (result.error) throw result.error;
    return result;
  };
  if (command !== "gh") return invoke();
  return withGithubRetry(invoke, {
    onRetry: ({ attempt, attempts, delay }) => {
      console.warn(`WARN: chwilowy błąd GitHuba; ponowienie ${attempt + 1}/${attempts} za ${delay} ms.`);
    },
  });
}
function listAllAutonomousPrNumbers() {
  const result = run("gh", ["pr", "list", "--state", "all", "--limit", "500", "--json", "number,headRefName"]);
  if (result.status !== 0) throw new Error(result.stderr.trim() || "Could not list autonomous PRs");
  return JSON.parse(result.stdout)
    .filter((pr) => String(pr.headRefName || "").startsWith("claude/"))
    .map((pr) => pr.number);
}
function runPreflight(skipBackendSmoke) {
  const executable = process.platform === "win32" ? "powershell.exe" : "pwsh";
  const args = ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "scripts/claude/night-preflight.ps1"];
  if (skipBackendSmoke) args.push("-SkipBackendSmoke");
  const result = run(executable, args, { stdio: "inherit", encoding: undefined });
  if (result.status !== 0) throw new Error(`Night preflight failed with exit code ${result.status}`);
}
// Praca workera jest utrwalana zanim cokolwiek ją dotknie. Awaria L26-LIFE-01
// (slice 2/3) pokazała, dlaczego to musi być kod, a nie prośba w prompcie:
// worker zaimplementował slice, uruchomił weryfikację i został przerwany przed
// pierwszym commitem, więc gałąź stała na SHA main, `git ls-remote` nie znał jej
// wcale, a `recovery_attempt: 1` — który wznawia z origin/<branch> — był
// strukturalnie niemożliwy. Instrukcja "commit and push a first checkpoint"
// istniała wtedy w pięciu miejscach czterech plików promptów.
//
// Zwraca listę uratowanych gałęzi. Nigdy nie rzuca: to siatka bezpieczeństwa na
// ścieżce, która i tak już przewraca się na czymś innym.
export function rescueWorktreeWork({
  git = (args) => safeSpawn("git", args),
  prLookup = defaultPrLookup,
  log = console.log,
} = {}) {
  const rescued = [];
  let worktrees = [];
  try {
    worktrees = collectLeftoverWorktrees({ git, prLookup });
  } catch {
    return rescued;
  }

  for (const worktree of worktrees) {
    if (!/^claude\//i.test(String(worktree.branch ?? ""))) continue;
    const actions = [];

    if (worktree.dirty) {
      const add = git(["-C", worktree.path, "add", "-A"]);
      const commit = add.status === 0
        ? git(["-C", worktree.path, "commit", "-q", "-m", "wip: uratowane przez night-loop przed sprzątaniem"])
        : add;
      if (commit.status === 0) actions.push("commit");
    }

    // Dopiero push czyni pracę odzyskiwalną: coordinator wznawia slice wyłącznie
    // z origin/<branch>, więc lokalny commit sam w sobie nie wystarcza.
    const work = git(["-C", worktree.path, "rev-list", "--count", "origin/main..HEAD"]);
    const hasWork = work.status === 0 && Number(String(work.stdout).trim()) > 0;
    // Gałąź nieznana zdalnie: rev-list kończy się błędem i to właśnie jest sygnał,
    // że trzeba pushnąć. Gałąź już wypchnięta nie generuje pustego pusha ani
    // mylącego wpisu RESCUED w porannym logu.
    const unpushed = git(["-C", worktree.path, "rev-list", "--count", `origin/${worktree.branch}..HEAD`]);
    const needsPush = unpushed.status !== 0 || Number(String(unpushed.stdout).trim()) > 0;
    if (hasWork && needsPush) {
      const push = git(["-C", worktree.path, "push", "-u", "origin", worktree.branch]);
      if (push.status === 0) actions.push("push");
    }

    if (actions.length) {
      rescued.push({ branch: worktree.branch, actions });
      log(`RESCUED ${worktree.branch}: ${actions.join(" + ")}`);
    }
  }
  return rescued;
}

// The only deletion path is the audited cleanup script; the runner never removes
// worktrees or branches itself.
export function runManagedCleanup(stage, runner = run) {
  const script = path.join(path.dirname(fileURLToPath(import.meta.url)), "cleanup-agent-worktrees.mjs");
  const result = runner(process.execPath, [script, "--all"], { stdio: "inherit", encoding: undefined });
  return result.status === 0;
}

// Never throws: diagnostics run on an already-failing path and must not hide the
// original session failure behind a spawn error.
function safeSpawn(command, commandArgs) {
  try {
    const result = spawnSync(command, commandArgs, { encoding: "utf8", maxBuffer: 50 * 1024 * 1024 });
    return { status: result.status, stdout: result.stdout ?? "", stderr: result.stderr ?? "" };
  } catch (spawnError) {
    return { status: null, stdout: "", stderr: String(spawnError?.message ?? spawnError) };
  }
}

export function parseWorktreePorcelain(output) {
  const records = [];
  let current = null;
  for (const line of String(output ?? "").split(/\r?\n/)) {
    if (line.startsWith("worktree ")) {
      if (current) records.push(current);
      current = { path: line.slice(9), branch: null };
    } else if (current && line.startsWith("branch refs/heads/")) {
      current.branch = line.slice(18);
    }
  }
  if (current) records.push(current);
  return records;
}

function defaultPrLookup(branch) {
  const result = safeSpawn("gh", ["pr", "list", "--head", branch, "--state", "all", "--limit", "1", "--json", "number"]);
  if (result.status !== 0) return null;
  try {
    const parsed = JSON.parse(result.stdout || "[]");
    return Array.isArray(parsed) && parsed.length ? parsed[0].number : null;
  } catch {
    return null;
  }
}

// A leftover worktree is preserved unless it is provably disposable: readable,
// clean, zero local commits over origin/main and no PR. Anything ambiguous errs
// toward preservation so recoverable work is never silently dropped.
export function classifyLeftoverWorktree({ git, prLookup, worktree }) {
  const status = git(["-C", worktree.path, "status", "--porcelain", "--untracked-files=all"]);
  const readable = status.status === 0;
  const dirty = readable ? Boolean(String(status.stdout).trim()) : true;
  const count = git(["-C", worktree.path, "rev-list", "--count", "origin/main..HEAD"]);
  const localCommits = count.status === 0 ? Number(String(count.stdout).trim()) : null;
  const hasCommits = localCommits === null ? null : localCommits > 0;
  const prNumber = prLookup(worktree.branch);
  const hasPr = prNumber !== null && prNumber !== undefined;
  const empty = readable && !dirty && localCommits === 0 && !hasPr;
  const entry = {
    path: worktree.path, branch: worktree.branch,
    dirty, hasCommits, localCommits, hasPr, prNumber: hasPr ? prNumber : null,
    empty, preserve: !empty,
  };
  entry.recovery = buildRecoveryProcedure(entry);
  return entry;
}

export function buildRecoveryProcedure(entry) {
  const { path: wt, branch, dirty, hasCommits, hasPr, prNumber, empty } = entry;
  if (hasPr) return `PR #${prNumber} istnieje dla ${branch}; przejrzyj i scal go ręcznie. Worktree zachowany: ${wt}.`;
  if (dirty) return `Worktree ma niezacommitowane zmiany. Sprawdź: git -C "${wt}" status; zacommituj lub odrzuć ręcznie, potem utwórz PR.`;
  if (hasCommits) return `Branch ${branch} ma lokalne commity bez PR-a. Sprawdź: git -C "${wt}" log origin/main..HEAD; jeśli wartościowe, utwórz PR: gh pr create --base main --head ${branch}. Worktree zachowany.`;
  if (!empty) return `Nie udało się jednoznacznie ocenić ${branch}; zachowaj worktree ${wt} i sprawdź go ręcznie przed usunięciem.`;
  return `Branch ${branch} jest pusty i czysty, bez PR-a; bezpieczny do sprzątnięcia: node scripts/claude/cleanup-agent-worktrees.mjs --branch ${branch}.`;
}

export function collectLeftoverWorktrees({ git, prLookup }) {
  const list = git(["worktree", "list", "--porcelain"]);
  if (list.status !== 0) return [];
  const marker = path.join(".claude", "worktrees").replace(/\\/g, "/").toLowerCase();
  return parseWorktreePorcelain(list.stdout)
    .filter((w) => w.branch && w.path.replace(/\\/g, "/").toLowerCase().includes(marker))
    .map((worktree) => classifyLeftoverWorktree({ git, prLookup, worktree }));
}

export function formatDiagnosticReport({ fallbackReason, claudeExitCode, created, worktrees, logPath }) {
  const lines = [
    "STOP: nocna sesja zakończyła się bez prawidłowego structured_output.",
    `Powód: ${fallbackReason}`,
    `Kod wyjścia Claude Code: ${claudeExitCode === null ? "nieznany (proces przerwany)" : claudeExitCode}`,
    `Nowe PR-y wykryte w GitHubie: ${created.length ? created.join(", ") : "brak"}`,
    `Diagnostyczny log surowej odpowiedzi: ${logPath}`,
  ];
  if (!worktrees.length) {
    lines.push("Pozostawione worktree agenta: brak.");
  } else {
    lines.push("Pozostawione worktree agenta:");
    for (const w of worktrees) {
      lines.push(`  - branch: ${w.branch}`);
      lines.push(`    worktree: ${w.path}`);
      lines.push(`    lokalne commity: ${w.hasCommits === null ? "nieznane" : w.hasCommits ? `tak (${w.localCommits})` : "nie"}`);
      lines.push(`    brudny: ${w.dirty ? "tak" : "nie"}`);
      lines.push(`    PR: ${w.hasPr ? `#${w.prNumber}` : "brak"}`);
      lines.push(`    stan: ${w.preserve ? "ZACHOWANY (możliwa praca do odzyskania)" : "pusty i bezpieczny do sprzątnięcia"}`);
      lines.push(`    odzyskanie: ${w.recovery}`);
    }
  }
  return lines.join("\n");
}

export function writeDiagnosticLog({ dir, clock, invocation, created, fallbackReason, worktrees, fsImpl = fs }) {
  const timestamp = clock();
  fsImpl.mkdirSync(dir, { recursive: true });
  const logPath = path.join(dir, `night-loop-${timestamp.replace(/[:.]/g, "-")}.json`);
  fsImpl.writeFileSync(logPath, JSON.stringify({
    timestamp,
    fallbackReason,
    claudeExitCode: invocation.status,
    createdPrs: created,
    stdout: sanitizeText(invocation.stdout ?? ""),
    stderr: sanitizeText(invocation.stderr ?? ""),
    worktrees,
  }, null, 2));
  return logPath;
}

export function diagnoseFailedSession({
  invocation, created, fallbackReason,
  git = (args) => safeSpawn("git", args),
  prLookup = defaultPrLookup,
  dir = path.join(process.cwd(), ".claude", "reports", "night-loop"),
  clock = () => new Date().toISOString(),
  fsImpl = fs,
}) {
  const worktrees = collectLeftoverWorktrees({ git, prLookup });
  const logPath = writeDiagnosticLog({ dir, clock, invocation, created, fallbackReason, worktrees, fsImpl });
  return {
    worktrees,
    logPath,
    report: formatDiagnosticReport({ fallbackReason, claudeExitCode: invocation.status, created, worktrees, logPath }),
  };
}

function runClaudeSession({ capacity, trainState, skipped }) {
  return run("claude", [
    "-p", buildTaskPrompt({ capacity, trainState, skipped }),
    "--settings", ".claude/settings.night.json",
    "--agent", "drively-coordinator",
    "--permission-mode", "dontAsk",
    "--output-format", "json",
    "--json-schema", JSON.stringify(taskResultSchema),
    "--no-session-persistence",
    "--exclude-dynamic-system-prompt-sections",
  ]);
}

export function runNightLoop({
  target,
  maxOpen,
  listPrs = listAllAutonomousPrNumbers,
  loadPrs = loadOpenPrs,
  runSession = runClaudeSession,
  cleanup = runManagedCleanup,
  diagnose = diagnoseFailedSession,
  rescue = rescueWorktreeWork,
  log = console.log,
  warn = console.warn,
  error = console.error,
  journal = null,
}) {
  const event = (type, payload) => {
    try {
      journal?.(type, payload);
    } catch { /* journal I/O must never break the run */ }
  };
  let exitCode = 0;
  let cleanupFailed = false;
  const cleanupStage = (stage) => {
    // Utrwal, potem sprzątaj — nigdy odwrotnie.
    const rescued = rescue({ log });
    if (rescued.length) event("work-rescued", { stage, rescued });
    if (cleanup(stage)) return;
    cleanupFailed = true;
    error(`ERROR: sprzątanie zarządzanych worktree (${stage}) nie powiodło się; sprawdź raport cleanupu.`);
  };

  let createdTotal = 0;
  let taskRuns = 0;
  let primaryError = null;
  const maxTaskRuns = target + 5;
  const skipped = [];

  cleanupStage("start");
  try {
    const initialPrs = listPrs();

    while (createdTotal < target && taskRuns < maxTaskRuns) {
      const beforePrs = listPrs();
      const beforeState = buildTrainState(loadPrs());
      if (!beforeState.linear) throw new Error(`Autonomous PR train is inconsistent: ${beforeState.errors.join("; ")}`);
      const capacity = Math.min(target - createdTotal, maxOpen - beforeState.openCount);
      if (capacity < 1) {
        log(`STOP: brak miejsca w kolejce (${beforeState.openCount}/${maxOpen}) lub osiągnięto cel runu.`);
        break;
      }

      taskRuns += 1;
      log(`\n==> Świeża sesja zadania ${taskRuns}; budżet ${capacity} PR; utworzono dotąd ${createdTotal}/${target}`);
      event("session-start", { taskRun: taskRuns, capacity, createdTotal });
      try {
        const invocation = runSession({ capacity, trainState: beforeState, skipped: [...skipped] });
        const afterPrs = listPrs();
        const created = newPrNumbers(beforePrs, afterPrs);
        createdTotal = newPrNumbers(initialPrs, afterPrs).length;
        const afterOpenPrs = loadPrs();
        const afterState = buildTrainState(afterOpenPrs);
        if (!afterState.linear) throw new Error(`Agent left an inconsistent PR train: ${afterState.errors.join("; ")}`);

        let outcome = null;
        let fallbackReason = "Claude Code response has no structured_output";
        if (invocation.status === 0) {
          try {
            outcome = parseStructuredOutput(invocation.stdout);
          } catch (parseError) {
            fallbackReason = parseError.message;
          }
        } else {
          fallbackReason = `Claude Code exited with code ${invocation.status}`;
        }

        let outcomeError = validateOutcome(outcome, created, capacity);
        if (outcomeError) {
          const rejectedReason = outcome ? `structured output rejected: ${outcomeError}` : fallbackReason;
          const inferred = inferCompletedOutcome({ beforeState, afterState, afterOpenPrs, created, capacity });
          if (inferred) {
            warn(`WARN: ${rejectedReason}; ukończenie zadania potwierdzono niezależnie w GitHubie.`);
            outcome = inferred;
            outcomeError = null;
          } else {
            fallbackReason = rejectedReason;
            outcomeError = explainGithubFallbackRejection({ afterState, created });
          }
        }
        if (outcomeError) {
          // Persist the raw session output and classify any leftover worktree so
          // the operator can recover work; never auto-retry a session that may
          // have already produced commits, branches or PRs.
          let diagnostic = null;
          try {
            diagnostic = diagnose({ invocation, created, fallbackReason });
          } catch (diagnoseError) {
            error(`WARN: diagnostyka nieudanej sesji nie powiodła się: ${diagnoseError.message}`);
          }
          if (diagnostic) error(diagnostic.report);
          error(`STOP: ${fallbackReason}; ${outcomeError}.`);
          event("session-failed", {
            taskRun: taskRuns,
            fallbackReason,
            outcomeError,
            created,
            diagnosticLog: diagnostic?.logPath ?? null,
            preservedWorktrees: diagnostic?.worktrees?.filter((w) => w.preserve).length ?? null,
          });
          exitCode = 1;
          break;
        }

        log(`${outcome.status.toUpperCase()} ${outcome.task_id || "bez zadania"}: ${outcome.summary_pl}`);
        log(`PR-y tej sesji: ${created.join(", ") || "brak"}; łącznie w runie: ${createdTotal}/${target}`);
        event("session-result", {
          taskRun: taskRuns,
          status: outcome.status,
          taskId: outcome.task_id,
          taskComplete: outcome.task_complete,
          created,
          createdTotal,
        });
        if (outcome.status === "no_work") break;
        if (outcome.status === "fatal") {
          error(`STOP: ${outcome.incomplete_reason || "Stan repozytorium, GitHuba lub pociągu PR-ów jest niebezpieczny."}`);
          exitCode = 1;
          break;
        }
        if (outcome.status !== "complete" || !outcome.task_complete) {
          // Zablokowane zadanie zatrzymuje run tylko wtedy, gdy zdążyło dołożyć
          // PR do pociągu: każdy następny slice stackowałby się na niezweryfikowanej
          // pracy, więc człowiek nie zmerguje niczego bez odblokowania tego wagonu.
          // Blokada bez PR-a nie zostawia śladu — jedno takie zadanie kasowało
          // dotąd cały budżet 20 PR-ów (L26-LIFE-01: prs_created=0, task_runs=1),
          // mimo 154 pozycji w kolejce.
          if (created.length === 0) {
            const skippedId = outcome.task_id || `sesja-${taskRuns}`;
            skipped.push(skippedId);
            warn(`SKIP ${skippedId}: ${outcome.incomplete_reason || "zadanie zablokowane"}; run kontynuuje kolejnym zadaniem.`);
            event("task-skipped", {
              taskRun: taskRuns,
              taskId: skippedId,
              reason: outcome.incomplete_reason || "",
            });
            continue;
          }
          error(`STOP: zadanie nie jest ukończone i zostawiło w pociągu PR-y ${created.join(", ")}. ${outcome.incomplete_reason || "Brak podanej przyczyny."}`);
          exitCode = 2;
          break;
        }
        if (afterState.tip?.backlogStatus !== "complete" || afterState.tip?.stackId !== outcome.task_id) {
          error("STOP: końcowy PR nie potwierdza kompletnego zadania zgodnego z wynikiem koordynatora.");
          exitCode = 1;
          break;
        }
      } finally {
        cleanupStage("session");
      }
    }

    if (taskRuns >= maxTaskRuns && createdTotal < target && exitCode === 0) {
      error("STOP: osiągnięto bezpiecznik liczby świeżych sesji bez realizacji celu runu.");
      exitCode = 1;
    }
  } catch (loopError) {
    primaryError = loopError;
  } finally {
    cleanupStage("stop");
  }

  // A failed cleanup is reported, never allowed to hide the original failure.
  if (primaryError) throw primaryError;
  if (cleanupFailed && exitCode === 0) exitCode = 1;
  if (skipped.length) log(`Zadania pominięte jako zablokowane: ${skipped.join(", ")}.`);
  log(`\nNIGHT_LOOP_RESULT prs_created=${createdTotal} task_runs=${taskRuns} skipped=${skipped.length} target=${target} exit=${exitCode}`);
  event("run-summary", { prsCreated: createdTotal, taskRuns, target, exitCode, skipped });
  return exitCode;
}

function printHelp() {
  console.log(`Usage: node scripts/claude/night-loop.mjs [options]

Options:
  --target <n>             target nowych PR-ów; domyślnie z .claude/pr-budget.json
  --max-open <n>           limit otwartych PR-ów; domyślnie z konfiguracji
  --skip-backend-smoke     pomiń kontenerowy smoke test w preflight
  --skip-preflight         pomiń pełny preflight (niezalecane)
  --help                   pokaż pomoc`);
}

function main() {
  const args = process.argv.slice(2);
  if (has(args, "--help")) return printHelp();
  const root = run("git", ["rev-parse", "--show-toplevel"]);
  if (root.status !== 0) throw new Error("Run the night loop from the repository");
  process.chdir(root.stdout.trim());

  const budget = JSON.parse(fs.readFileSync(path.join(process.cwd(), ".claude/pr-budget.json"), "utf8"));
  const target = Number(value(args, "--target", budget.targetPrsPerSession));
  const maxOpen = Number(value(args, "--max-open", budget.maxOpenPrs));
  if (!Number.isInteger(target) || target < 1 || !Number.isInteger(maxOpen) || maxOpen < 1) {
    throw new Error("--target and --max-open must be positive integers");
  }

  const repoRoot = process.cwd();
  const runId = newRunId();
  // Exactly one night loop per repository: refuse a second live runner, take
  // over only a provably stale lock (dead PID + old heartbeat).
  const lock = acquireLock({ root: repoRoot, runId });
  if (!lock.ok) {
    throw new Error(`LOCK: ${lock.message}`);
  }
  if (lock.tookOver) {
    console.warn(`WARN: przejęto nieaktywny lock (${lock.tookOver}); poprzedni zachowano: ${lock.preserved}`);
  }
  const pulse = setInterval(() => heartbeat({ root: repoRoot, runId }), HEARTBEAT_INTERVAL_MS);
  pulse.unref();

  createRun({ root: repoRoot, runId, meta: { target, maxOpen, argv: process.argv.slice(2) } });
  console.log(`NIGHT_RUN_ID ${runId}`);
  const journal = (type, payload) => appendEvent({ root: repoRoot, runId, type, payload });

  let exitCode = 1;
  let failure = null;
  try {
    if (!has(args, "--skip-preflight")) runPreflight(has(args, "--skip-backend-smoke"));
    exitCode = runNightLoop({ target, maxOpen, journal });
  } catch (error) {
    failure = error;
    throw error;
  } finally {
    clearInterval(pulse);
    try {
      finishRun({
        root: repoRoot,
        runId,
        status: failure ? "failed" : exitCode === 0 ? "completed" : "stopped",
        summary: { exitCode: failure ? 1 : exitCode, error: failure ? String(failure.message) : null },
      });
    } catch { /* journal must not mask the run outcome */ }
    releaseLock({ root: repoRoot, runId });
  }
  process.exitCode = exitCode;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { main(); } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exitCode = 1;
  }
}
