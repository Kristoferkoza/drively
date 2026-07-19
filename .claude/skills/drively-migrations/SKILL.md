---
name: drively-migrations
description: Use when a Django model change requires generating, merging, or reviewing database migrations, or when makemigrations reports conflicts or model-state drift in apps/backend.
allowed-tools: Read, Grep, Glob, Bash, PowerShell
---
# Migracje Drively

1. Po zmianie modelu wygeneruj migrację w kontenerze:
   `pnpm nx makemigrations backend`. Jeśli migracji nie da się wygenerować
   (brak kontenera, brak zgody na operację), zatrzymaj slice na
   `Verification: blocked` i otwórz PR jako draft — zmiana modelu bez migracji
   nie jest kompletna.
2. Zawsze sprawdź spójność stanu przez szybką linię wrappera — pytest wykonuje
   migracje na izolowanej bazie i wykryje rozjazd:
   `scripts/claude/backend-worktree-check.ps1 test-fast <test dotkniętego obszaru>`.
3. Konflikt numeracji między branchami: nie zmieniaj numerów ręcznie; użyj
   `makemigrations --merge` i przeczytaj wygenerowany plan.
4. Migracja danych: `RunPython` z funkcją odwrotną, modele wyłącznie przez
   `apps.get_model`, test na danych odzwierciedlających produkcyjne przypadki
   brzegowe (rekordy niepełne, historyczne statusy).
5. Przed PR-em przejrzyj wygenerowany SQL pod kątem operacji blokujących
   (pełne przepisanie tabeli, NOT NULL bez default) i opisz je w sekcji
   `## Ryzyka i ograniczenia`.
6. Nigdy nie edytuj migracji już obecnej na `origin/main`; twórz następczą.

Przykład wejścia: dwa branche dodały `0042_*` równolegle.
Rezultat: migracja merge `0043_merge_*`, zielony `test-fast`, opis ryzyka w PR.
