---
name: drively-recovery
description: Use after an interrupted or failed night session - a leftover worktree, missing structured output, a local commit without a PR, a partial push, or an ambiguous run state that needs safe resumption.
allowed-tools: Read, Grep, Glob, Bash, PowerShell
---
# Drively recovery

Kolejność ustalania stanu (nic nie kasuj przed diagnozą):

1. Ostatni run: `node scripts/claude/night-runs.mjs list`, potem
   `node scripts/claude/night-runs.mjs show <run-id>` — manifest, zdarzenia
   sesji i przyczyna zatrzymania. Surowa odpowiedź nieudanej sesji leży w
   `.claude/reports/night-loop/` (raport diagnostyczny z klasyfikacją
   pozostawionych worktree i procedurą odzyskania per branch).
2. Lock: jeśli `.claude/runtime/night-loop.lock.json` istnieje, sprawdź PID
   i heartbeat. Aktywnego locka nie usuwaj. Martwy lock zostanie przejęty
   automatycznie przy następnym starcie; zachowana kopia `*.stale-*.json`
   służy diagnozie.
3. Stan stosu PR: `node scripts/claude/get-agent-train-state.mjs` — czy tip
   jest spójny (`linear: true`) i jaki jest `Backlog-status`/`Next-slice`.
4. Worktree: `git worktree list --porcelain` i raport z pkt 1. Zasady:
   - worktree z PR-em → przejrzyj PR; po merge cleanup zabierze go sam;
   - brudny worktree → obejrzyj `git -C <path> status`; zdecyduj commit/odrzut
     ręcznie, nigdy skryptem;
   - lokalne commity bez PR-a → `git -C <path> log origin/main..HEAD`; jeśli
     wartościowe, wypchnij branch i utwórz PR zgodnie z raportem;
   - pusty i czysty → `node scripts/claude/cleanup-agent-worktrees.mjs
     --branch <branch>`.
5. Częściowy push / commit bez PR-a na branchu `claude/*`: porównaj
   `git rev-parse origin/<branch>` z lokalnym; brakujący PR utwórz przez
   `gh pr create --base <poprzedni tip>` z metadanymi stosu odtworzonymi
   z commitów.
6. Wznowienie: nocna pętla sama kontynuuje zadanie z tipem
   `Backlog-status: in-progress`; koordynator wykonuje najwyżej jedną próbę
   kontynuacji przerwanego workera (`recovery_attempt: 1`). Nie uruchamiaj
   drugiej ręcznej kontynuacji równolegle.

Zawsze: najpierw dowód (raport, log, stan GitHuba), potem działanie; przy
niejednoznaczności zachowuj pracę i eskaluj do człowieka zamiast kasować.
