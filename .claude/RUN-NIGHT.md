# Nocna sesja: backlog -> małe stosy PR

## Przed pierwszym uruchomieniem

1. Upewnij się, że Claude Code korzysta z planu Max, a nie z klucza API:

```powershell
Test-Path Env:ANTHROPIC_API_KEY
```

Wynik powinien być `False`. W Claude Code uruchom `/status`; konto powinno wskazywać subskrypcję Claude. `Usage credits` pozostaw wyłączone, jeżeli nie chcesz płatnego przekroczenia limitu.

2. Sprawdź konfigurację:

```powershell
node scripts/claude/validate-settings.mjs
node .claude/hooks/guard-command.test.mjs
```

3. Główny checkout musi być czysty. Nowe stosy startują z `origin/HEAD`, nie z lokalnego `HEAD`.

## Start

Z katalogu głównego repo:

```powershell
claude --settings .claude/settings.night.json
```

`drively-coordinator` ma `initialPrompt`, więc sesja rozpoczyna pętlę automatycznie. Dodatkowy prompt jest opcjonalny.

## Jak działa pętla

1. Coordinator odświeża stan zdalny i czyta otwarte PR-y `claude/*`.
2. Najpierw kontynuuje aktywny stos, którego ostatni PR zawiera `Next-slice`.
3. Pierwsza gałąź zadania startuje z `origin/HEAD`:
   `claude/DOC-002/01-validator`.
4. Następna gałąź startuje z poprzedniej gałęzi, nawet gdy rodzic nie został jeszcze zmergowany:
   `claude/DOC-002/02-wiring` -> baza PR `claude/DOC-002/01-validator`.
5. Każdy PR ma docelowo 250-350, a maksymalnie 500 zmienionych niegenerowanych linii razem z testami i dokumentacją.
6. Tylko ostatni PR stosu oznacza pozycję backlogu jako zakończoną.
7. Gdy pojedyncze zadanie wymaga decyzji produktowej, autoryzacyjnej, płatniczej lub migracyjnej, worker nie pyta i nie zgaduje. Zwraca status `blocked`, a coordinator przechodzi do niezależnego zadania.
8. Maksymalna kolejka to 8 otwartych autonomicznych PR-ów, aby nocna praca nie tworzyła nieograniczonego długu review.

## Weryfikacja backendu w worktree

Worker może testować kod z własnej gałęzi, korzystając z Compose i `.env` głównego checkoutu bez odczytywania sekretów:

```powershell
scripts/claude/backend-worktree-check.ps1 test-fast tests/schools/test_example.py
scripts/claude/backend-worktree-check.ps1 check
```

Skrypt ustawia `BACKEND_HOST_PATH` na bieżący worktree. Nie uruchamia migracji ani seedów. Jeśli obraz/kontenery nie są dostępne, worker publikuje draft PR z `Verification: blocked`, zamiast udawać, że testy przeszły.

## PR-y i merge

- PR-y stosu merguj od dołu: `01`, potem `02`, potem `03`.
- Worker nie merge'uje, nie rebase'uje i nie force-pushuje.
- Gotowy, zweryfikowany slice tworzy zwykły PR.
- Slice zablokowany wyłącznie przez infrastrukturę tworzy draft PR.
- Metadane `Stack-ID`, `Slice`, `Depends-on`, `Next-slice` i `Verification` w opisie PR są trwałym stanem pętli.

Lista pracy rano:

```powershell
gh pr list --search "head:claude/" --json number,title,headRefName,baseRefName,isDraft,url
```

## Zatrzymanie

W aktywnym terminalu użyj Ctrl-C lub Esc. Pętla zatrzymuje się także przy brudnym głównym checkoutcie, braku dostępu do GitHub, niespójnym repo lub osiągnięciu limitu 8 PR-ów bez możliwego postępu aktywnego stosu.

## Koszt

Tryb nocny używa Sonnet do koordynacji i implementacji, Haiku do krótkiego scoutingu, a Opus tylko do ryzykownego planowania/security. Nie uruchamia planera, reviewera i wielu skilli dla każdego małego zadania. Po zmianie zadania coordinator powinien utrzymywać wyłącznie krótki ledger i okresowo używać `/compact`.
