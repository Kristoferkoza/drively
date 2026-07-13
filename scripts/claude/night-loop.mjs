#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { buildTrainState, loadOpenPrs } from "./get-agent-train-state.mjs";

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

export function buildTaskPrompt({ capacity, trainState }) {
  const compactState = {
    openCount: trainState.openCount,
    linear: trainState.linear,
    errors: trainState.errors,
    tip: trainState.tip,
  };
  return `To jest świeża, jednorazowa sesja koordynatora dla dokładnie jednego pełnego zadania backlogu.

Dostępny budżet tej iteracji: maksymalnie ${capacity} nowych PR-ów.
Minimalny stan autonomicznego stosu: ${JSON.stringify(compactState)}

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
  if (!payload.structured_output) throw new Error("Claude Code response has no structured_output");
  return payload.structured_output;
}

export function newPrNumbers(before, after) {
  const known = new Set(before);
  return [...new Set(after)].filter((number) => !known.has(number)).sort((a, b) => a - b);
}

export function validateOutcome(outcome, created, capacity) {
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

function value(args, name, fallback) {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : fallback;
}
function has(args, name) { return args.includes(name); }
function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    encoding: "utf8",
    maxBuffer: 50 * 1024 * 1024,
    ...options,
  });
  if (result.error) throw result.error;
  return result;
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
  if (!has(args, "--skip-preflight")) runPreflight(has(args, "--skip-backend-smoke"));

  const initialPrs = listAllAutonomousPrNumbers();
  let createdTotal = 0;
  let taskRuns = 0;
  let exitCode = 0;
  const maxTaskRuns = target + 5;

  while (createdTotal < target && taskRuns < maxTaskRuns) {
    const beforePrs = listAllAutonomousPrNumbers();
    const beforeState = buildTrainState(loadOpenPrs());
    if (!beforeState.linear) throw new Error(`Autonomous PR train is inconsistent: ${beforeState.errors.join("; ")}`);
    const capacity = Math.min(target - createdTotal, maxOpen - beforeState.openCount);
    if (capacity < 1) {
      console.log(`STOP: brak miejsca w kolejce (${beforeState.openCount}/${maxOpen}) lub osiągnięto cel runu.`);
      break;
    }

    taskRuns += 1;
    console.log(`\n==> Świeża sesja zadania ${taskRuns}; budżet ${capacity} PR; utworzono dotąd ${createdTotal}/${target}`);
    const prompt = buildTaskPrompt({ capacity, trainState: beforeState });
    const claudeArgs = [
      "-p", prompt,
      "--settings", ".claude/settings.night.json",
      "--agent", "drively-coordinator",
      "--permission-mode", "dontAsk",
      "--output-format", "json",
      "--json-schema", JSON.stringify(taskResultSchema),
      "--no-session-persistence",
      "--exclude-dynamic-system-prompt-sections",
    ];
    const invocation = run("claude", claudeArgs);
    const afterPrs = listAllAutonomousPrNumbers();
    const created = newPrNumbers(beforePrs, afterPrs);
    createdTotal = newPrNumbers(initialPrs, afterPrs).length;

    if (invocation.status !== 0) {
      console.error(invocation.stderr.trim() || invocation.stdout.trim());
      console.error(`STOP: świeża sesja Claude zakończyła się kodem ${invocation.status}; nowe PR-y: ${created.join(", ") || "brak"}.`);
      exitCode = 1;
      break;
    }

    const outcome = parseStructuredOutput(invocation.stdout);
    console.log(`${outcome.status.toUpperCase()} ${outcome.task_id || "bez zadania"}: ${outcome.summary_pl}`);
    console.log(`PR-y tej sesji: ${created.join(", ") || "brak"}; łącznie w runie: ${createdTotal}/${target}`);
    const outcomeError = validateOutcome(outcome, created, capacity);
    if (outcomeError) {
      console.error(`STOP: ${outcomeError}.`);
      exitCode = 1;
      break;
    }

    const afterState = buildTrainState(loadOpenPrs());
    if (!afterState.linear) throw new Error(`Agent left an inconsistent PR train: ${afterState.errors.join("; ")}`);
    if (outcome.status === "no_work") break;
    if (outcome.status !== "complete" || !outcome.task_complete) {
      console.error(`STOP: zadanie nie jest ukończone. ${outcome.incomplete_reason || "Brak podanej przyczyny."}`);
      exitCode = outcome.status === "fatal" ? 1 : 2;
      break;
    }
    if (afterState.tip?.backlogStatus !== "complete" || afterState.tip?.stackId !== outcome.task_id) {
      console.error("STOP: końcowy PR nie potwierdza kompletnego zadania zgodnego z wynikiem koordynatora.");
      exitCode = 1;
      break;
    }
  }

  if (taskRuns >= maxTaskRuns && createdTotal < target && exitCode === 0) {
    console.error("STOP: osiągnięto bezpiecznik liczby świeżych sesji bez realizacji celu runu.");
    exitCode = 1;
  }

  console.log(`\nNIGHT_LOOP_RESULT prs_created=${createdTotal} task_runs=${taskRuns} target=${target} exit=${exitCode}`);
  process.exitCode = exitCode;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { main(); } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exitCode = 1;
  }
}
