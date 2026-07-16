#!/usr/bin/env node
// Auto-checkpoint po każdej edycji na gałęzi claude/*.
//
// Instrukcja "commituj checkpoint zanim zweryfikujesz" żyła w pięciu miejscach
// czterech plików promptów i nie została wykonana ani razu: worker realizujący
// L26-LIFE-01 slice 2/3 napisał 102 linie, migrację, serwis i testy, po czym
// został przerwany z branchem stojącym na SHA main. Prośba do modelu nie jest
// mechanizmem trwałości; ten hook nim jest.
//
// Warunek gałęzi claude/* wystarcza jako zabezpieczenie: główny checkout stoi na
// main, więc ręczna praca człowieka nigdy nie trafi tu przypadkiem.
import { execFileSync } from "node:child_process";

const input = await readStdin();
const toolName = String(input?.tool_name ?? "");
const cwd = typeof input?.cwd === "string" && input.cwd.trim() ? input.cwd : process.cwd();

if (!["Edit", "Write", "NotebookEdit"].includes(toolName)) process.exit(0);

// Hook diagnostyczny na ścieżce już-działającej sesji: nigdy nie przerywa pracy
// workera, cokolwiek się stanie z gitem.
function git(args) {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
}

try {
  const branch = git(["branch", "--show-current"]);
  if (!/^claude\/[a-z0-9][a-z0-9._/-]*$/i.test(branch)) process.exit(0);
  if (!git(["status", "--porcelain", "--untracked-files=all"])) process.exit(0);

  git(["add", "-A"]);
  git(["commit", "-q", "-m", "wip: auto-checkpoint"]);
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PostToolUse",
      additionalContext: "Auto-checkpoint: praca zacommitowana na gałęzi pakietu. Nie musisz commitować ręcznie przed weryfikacją; przed PR-em złóż normalny commit opisowy.",
    },
  }));
} catch {
  // Brak gita, konflikt indeksu, cokolwiek — checkpoint jest siatką bezpieczeństwa,
  // nie bramką. Runner i tak ratuje brudne worktree przed cleanupem.
}
process.exit(0);

async function readStdin() {
  let data = "";
  for await (const chunk of process.stdin) data += chunk;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}
