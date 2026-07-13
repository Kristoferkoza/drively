# Nocna sesja: backlog -> małe stosy PR

## Przed pierwszym uruchomieniem

1. Upewnij się, że Claude Code korzysta z planu Max, a nie z klucza API:

```powershell
Test-Path Env:ANTHROPIC_API_KEY
```

Wynik powinien być `False`. W Claude Code uruchom `/status`; konto powinno wskazywać subskrypcję Claude. `Usage credits` pozostaw wyłączone, jeżeli nie chcesz płatnego przekroczenia limitu.

2. W Claude Code sprawdź `/status`, a następnie uruchom pełny preflight (czysty i zsynchronizowany branch główny, logowanie GitHub, brak klucza API, limity PR, polityki, hooki, Podman i mały test backendu):

```powershell
.\scripts\claude\night-preflight.ps1
```

Gdy świadomie chcesz pominąć test kontenerowy, użyj `-SkipBackendSmoke`; nie używaj tej opcji jako stałego ustawienia nocnej pracy.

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
3. Gdy kolejka jest pusta, pierwsza gałąź nocnego ciągu startuje z `origin/HEAD`:
   `claude/DOC-002/01-validator`.
4. Każda następna gałąź startuje z bezpośrednio poprzedniej gałęzi ciągu i ma ją jako bazę PR, nawet gdy zaczyna inne zadanie i rodzic nie został jeszcze zmergowany:
   `claude/DOC-002/02-wiring` -> `claude/DOC-002/01-validator`, a potem np. `claude/AN-005/01-summary` -> `claude/DOC-002/02-wiring`.
5. Agent nie tworzy równoległych sibling branchy z tej samej bazy; nocne PR-y tworzą jeden liniowy ciąg merge'owany od najstarszego do najnowszego.
6. Każdy PR i odpowiadający mu code review ma docelowo 250-350, a maksymalnie 400 zmienionych niegenerowanych linii razem z testami i dokumentacją.
7. Tylko ostatni PR stosu oznacza pozycję backlogu jako zakończoną.
8. Gdy pojedyncze zadanie wymaga decyzji produktowej, autoryzacyjnej, płatniczej lub migracyjnej, worker nie pyta i nie zgaduje. Zwraca status `blocked`, a coordinator przechodzi do niezależnego zadania.
9. Maksymalna kolejka to 20 otwartych autonomicznych PR-ów, aby nocna praca nie tworzyła nieograniczonego długu review.
10. Jedna sesja koordynatora planuje około 20 nowych PR-ów. Przed rozpoczęciem
    zadania coordinator ustala pełną liczbę slice'ów i sprawdza, czy wszystkie
    zmieszczą się w pozostałym budżecie sesji oraz kolejki. Gdy miejsca brakuje,
    kończy sesję na poprzednim, ukończonym zadaniu zamiast publikować `1/3`.
11. Po rozpoczęciu zadania normalny limit sesji nie jest powodem przerwania stosu.
    Coordinator kończy wszystkie zaplanowane slice'y zadania. Wyjątkiem jest jawne
    zatrzymanie przez użytkownika, warunek bezpieczeństwa lub rzeczywisty bloker.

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
- Opis PR-a i jego nagłówki narracyjne są po polsku; techniczne klucze metadanych
  oraz ich wymagane wartości pozostają bez zmian.
- Commity i PR-y nie zawierają `Co-Authored-By` ani innego dopisku o
  współautorstwie AI.
- Metadane `Stack-ID`, `Slice`, `Depends-on`, `Next-slice`, `Verification`, `Changed-lines`, `Recovery-attempt` i `Subagents-used` w opisie PR są trwałym stanem pętli.

Lista pracy rano:

```powershell
gh pr list --search "head:claude/" --json number,title,headRefName,baseRefName,isDraft,url
```

## Zatrzymanie

W aktywnym terminalu użyj Ctrl-C lub Esc. Pętla zatrzymuje się także przy brudnym głównym checkoutcie, braku dostępu do GitHub, niespójnym repo lub osiągnięciu limitu 20 otwartych PR-ów. Planowy koniec sesji następuje w pobliżu 20 nowych PR-ów, ale wyłącznie po ukończeniu aktywnego zadania; agent nie rozpoczyna zadania, na którego cały stos nie ma już miejsca.

## Automatyczne sprzątanie worktree

Coordinator sprząta bezpieczne lokalne pozostałości na starcie sesji, po każdym opublikowanym PR-ze i przed normalnym zatrzymaniem:

```powershell
node scripts/claude/cleanup-agent-worktrees.mjs --all
```

Skrypt usuwa wyłącznie czyste worktree z `.claude/worktrees`, lokalne branche `claude/*`, których kod jest opublikowany lub zmergowany i ma PR, oraz bezpieczne tymczasowe branche `worktree-agent-*`. Zdalne branche i PR-y pozostają bez zmian. Brudne, niewypchnięte, zablokowane lub wymagające recovery worktree są zachowywane i raportowane. Skrypt nigdy nie używa wymuszonego usuwania worktree.

Podgląd bez zmian:

```powershell
node scripts/claude/cleanup-agent-worktrees.mjs --all --dry-run
```

Po nagłym przerwaniu procesu finalne sprzątanie może się nie wykonać; następny start sesji ponawia bezpieczny cleanup.

## Koszt

Tryb nocny używa Sonnet do koordynacji i implementacji, Haiku do krótkiego scoutingu, a Opus tylko do ryzykownego planowania/security. Nie uruchamia planera, reviewera i wielu skilli dla każdego małego zadania. Po zmianie zadania coordinator powinien utrzymywać wyłącznie krótki ledger i okresowo używać `/compact`.


## Recovery i poranny pomiar

Jeżeli worker zostanie przerwany po wypchnięciu commita lub utworzeniu PR, coordinator wykonuje najwyżej jedną próbę kontynuacji na tej samej gałęzi. Próba nie powtarza szerokiego scoutingu ani planowania. Brak trwałego commita albo druga porażka kończą tylko ten slice, nie całą pętlę.

Każdy PR zawiera sekcję `Dowody weryfikacji` z dokładnymi komendami i zaobserwowanymi wynikami. Po zatrzymaniu coordinator drukuje `RUN_METRICS`; przez pierwsze 2-3 noce porównuj liczbę PR-ów, średni rozmiar, wyniki weryfikacji, recovery, blokady produktowe i przerwane workery.
