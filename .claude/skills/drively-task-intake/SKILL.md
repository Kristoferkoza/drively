---
name: drively-task-intake
description: Use when selecting or starting a Drively backlog task - checking dependencies and required capabilities, bounding scope and slices, choosing verification gates, and recording why this task and not others.
allowed-tools: Read, Grep, Glob, Bash, PowerShell
---
# Drively task intake

Wykonaj przed pierwszym commitem nowego zadania:

1. Przeczytaj wiersz zadania w `docs/backlog/launch-2026.md` oraz wyłącznie
   te dokumenty szczegółowe, na które wiersz wskazuje.
2. Zależności: każdy ID wymieniony w kolumnie "Zależność / dowód" musi mieć
   stan ✅ (albo jego slice'y muszą być zmergowane). Niezaspokojona zależność
   = pomiń zadanie i zapisz powód.
3. Capability: `node scripts/claude/required-checks.mjs --task <ID>`.
   Zadanie web wymagające browser QA wybieraj tylko, gdy Playwright działa
   (`node scripts/claude/diagnose-playwright-mcp.mjs` → `status: ok`); brak
   capability = pomiń zadanie, zapisz powód, wybierz następne.
4. Zakres: wypisz co wchodzi w slice i co jest jawnie poza zakresem
   (oportunistyczne poprawki, refaktory, sąsiednie ekrany). Poza zakresem
   zostaje poza PR-em.
5. Ryzyko: dane szkolne/uprawnienia → `drively-school-permissions`; kontrakt
   API → `drively-api-contract`; migracje → `drively-migrations`; płatności,
   auth, PII → zaplanuj `drively-security-reviewer`.
6. Testy i browser QA: `node scripts/claude/required-checks.mjs --files <planowane pliki>`
   pokazuje minimalne bramki; możesz dodać testy, nie wolno pominąć bramek.
7. Podział: ustal dokładną liczbę spójnych slice'ów (1-3, bez `n/?`) i zdanie
   `Next-slice` dla każdego pośredniego.
8. Zapisz w ledgerze sesji: wybrane ID, powód wyboru, powody pominięcia
   kandydatów (max 3), plan slice'ów i bramki.
9. Unikaj konfliktu plików z otwartymi PR-ami stosu:
   `node scripts/claude/get-agent-train-state.mjs` + `gh pr view <tip> --json files`.

Rezultat: jedno zadanie z domkniętym zakresem, dokładnym planem slice'ów,
bramkami weryfikacji i udokumentowanym powodem wyboru.
