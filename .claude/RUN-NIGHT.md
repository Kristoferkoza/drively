# Nocna sesja: backlog -> małe stosy PR

## Przed pierwszym uruchomieniem

1. Upewnij się, że Claude Code korzysta z planu Max, a nie z klucza API:

```powershell
Test-Path Env:ANTHROPIC_API_KEY
```

Wynik powinien być `False`. W Claude Code uruchom `/status`; konto powinno wskazywać subskrypcję Claude. `Usage credits` pozostaw wyłączone, jeżeli nie chcesz płatnego przekroczenia limitu.

2. W Claude Code sprawdź `/status`. Normalny runner wykonuje pełny preflight
   automatycznie. Po zmianach konfiguracji możesz uruchomić go osobno w celach
   diagnostycznych:

```powershell
.\scripts\claude\night-preflight.ps1
```

Gdy świadomie chcesz pominąć test kontenerowy, użyj `-SkipBackendSmoke`; nie używaj tej opcji jako stałego ustawienia nocnej pracy.

Sam raport środowiska i capability (bez pełnych testów) uzyskasz przez:

```powershell
node scripts/claude/preflight.mjs
node scripts/claude/preflight.mjs --json
```

Globalny bloker (np. brak autoryzacji GitHub) zatrzymuje cały tryb nocny;
bloker capability (np. brak przeglądarki Playwright) jedynie wyłącza zadania,
które go wymagają — raport wypisuje to jawnie.

3. Główny checkout musi być czysty. Preflight po `git fetch` sam wykonuje
   fast-forward domyślnej gałęzi do `origin/HEAD`, więc lokalny `main` „behind"
   nie blokuje startu i nie wymaga ręcznego `git pull`. Niewypchnięte lokalne
   commity (`main` „ahead") lub brudny checkout wciąż zatrzymują run. Nowe stosy
   startują z `origin/HEAD`, nie z lokalnego `HEAD`.

## Start

Z katalogu głównego repo:

```powershell
node scripts/claude/night-loop.mjs
```

Runner sam wykonuje preflight, a następnie uruchamia `claude -p` w świeżej sesji
dla każdego pełnego zadania. Domyślny cel i limit kolejki pobiera z
`.claude/pr-budget.json`. Kontenerowy smoke test można świadomie pominąć przez:

```powershell
node scripts/claude/night-loop.mjs --skip-backend-smoke
```

`--skip-preflight` służy wyłącznie do diagnostyki po osobnym, poprawnym preflightcie.

## Jak działa pętla

1. Runner odczytuje limit około 20 nowych PR-ów i liczbę wolnych miejsc w kolejce.
2. Uruchamia świeżego koordynatora dla dokładnie jednego pełnego zadania. Najpierw
   kontynuowany jest aktywny stos, którego ostatni PR zawiera `Next-slice`.
3. Stan stosu trafia do modelu jako mały JSON. Pełne opisy wszystkich PR-ów są
   parsowane poza kontekstem przez `get-agent-train-state.mjs`.
4. Gdy kolejka jest pusta, pierwsza gałąź nocnego ciągu startuje z `origin/HEAD`:
   `claude/DOC-002/01-validator`.
5. Każda następna gałąź startuje z bezpośrednio poprzedniej gałęzi ciągu i ma ją jako bazę PR, nawet gdy zaczyna inne zadanie i rodzic nie został jeszcze zmergowany:
   `claude/DOC-002/02-wiring` -> `claude/DOC-002/01-validator`, a potem np. `claude/AN-005/01-summary` -> `claude/DOC-002/02-wiring`.
6. Agent nie tworzy sibling branchy; PR-y tworzą jeden liniowy ciąg merge'owany od najstarszego do najnowszego.
7. Każdy PR ma docelowo 250-350, a maksymalnie 400 zmienionych niegenerowanych linii razem z testami i dokumentacją.
8. Koordynator kończy wszystkie slice'y jednego zadania, zwraca ustrukturyzowany
   wynik i jest zamykany. Następne zadanie dostaje nowy kontekst tego samego modelu.
9. Zadanie zablokowane decyzją produktową lub błędem bezpieczeństwa **nie kasuje
   całego runu**. Rozstrzyga to, czy zdążyło dołożyć PR do pociągu:
   - **bez PR-a** — nic nie zostało w pociągu, więc run pomija zadanie i bierze
     następne. Pominięte ID trafia do skip-listy kolejnych koordynatorów (nie
     wybiorą go ponownie) i do `NIGHT_LOOP_RESULT skipped=<n>`;
   - **z PR-em** — każdy następny slice stackowałby się na niezweryfikowanej
     pracy i człowiek nie zmergowałby niczego bez odblokowania tego wagonu, więc
     run zatrzymuje się z kodem `2`.
   `fatal` (niespójny pociąg, GitHub, repozytorium) zatrzymuje run zawsze.
10. Maksymalna kolejka to 20 otwartych autonomicznych PR-ów.

## Weryfikacja backendu w worktree

Worker może testować kod z własnej gałęzi, korzystając z Compose i `.env` głównego checkoutu bez odczytywania sekretów:

```powershell
scripts/claude/backend-worktree-check.ps1 test-fast tests/schools/test_example.py
scripts/claude/backend-worktree-check.ps1 check
```

Skrypt ustawia `BACKEND_HOST_PATH` na bieżący worktree. Nie uruchamia migracji ani seedów. Jeśli obraz/kontenery nie są dostępne, worker publikuje draft PR z `Verification: blocked`, zamiast udawać, że testy przeszły.
Test pytest może wewnętrznie wywołać `seed_demo_data` na izolowanej bazie testowej;
jest to dozwolona weryfikacja i nie jest równoznaczne z bezpośrednim seedowaniem
bazy aplikacji. Agent używa wyłącznie wrappera. PR z `Verification: blocked` musi
mieć także `Backlog-status: blocked` i nie pozwala pętli przejść dalej.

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

W aktywnym terminalu użyj Ctrl-C. Runner zatrzymuje się także przy brudnym głównym
checkoutcie, braku dostępu do GitHub, niespójnym stosie, osiągnięciu limitu 20
otwartych PR-ów albo zadaniu zablokowanym po dołożeniu PR-a do pociągu. Blokada,
która nie zostawiła PR-a, jedynie pomija zadanie. Planowy koniec następuje w pobliżu 20
nowych PR-ów, ale na granicy zadania; runner nie uruchamia zadania, którego cały
stos nie mieści się w pozostałym budżecie.

## Trwałość pracy

Praca workera nie zależy od tego, czy model posłucha instrukcji — to mechanizm:

1. **Hook `checkpoint-work.mjs`** (`PostToolUse` na `Edit|Write|NotebookEdit`)
   commituje `wip: auto-checkpoint` po każdej edycji na gałęzi `claude/*`. Poza
   `claude/*` nie robi nic, więc ręczna praca w głównym checkoutcie jest nietknięta.
   Awaria hooka nigdy nie blokuje workera.
2. **`rescueWorktreeWork()` w night-loopie** biegnie **przed każdym** sprzątaniem:
   commituje brudne worktree `claude/*` i pushuje gałęzie mające lokalne commity.
   Dopiero push czyni pracę odzyskiwalną — coordinator wznawia slice wyłącznie
   z `origin/<branch>`, więc lokalny commit sam w sobie nie wystarcza.

Commity `wip:` są zjadane przez squash merge, więc nie zaśmiecają `main`; worker
nie commituje ręcznie i nie traktuje `nothing to commit` jako błędu.

Powód, dla którego to jest kod, a nie zdanie w prompcie: w awarii L26-LIFE-01
(slice 2/3) worker zaimplementował cały slice — 102 linie, migrację, serwis
i testy — uruchomił weryfikację i został przerwany przed pierwszym commitem.
Gałąź stała na SHA `main`, `git ls-remote` nie znał jej wcale, a
`recovery_attempt: 1` był strukturalnie niemożliwy. Instrukcja „commit and push
a first checkpoint" istniała wtedy w pięciu miejscach czterech plików promptów.

## Automatyczne sprzątanie worktree

`scripts/claude/night-loop.mjs` uruchamia audytowany cleanup przed rozpoczęciem pracy, po każdej świeżej sesji zadania (niezależnie od wyniku `complete`, `blocked`, `no_work` lub błędu) i przed zakończeniem procesu. Każde sprzątanie jest poprzedzone ratunkiem pracy opisanym wyżej. Coordinator dodatkowo sprząta na starcie sesji, po każdym workerze i przed normalnym zatrzymaniem. Jedyną dozwoloną komendą kasującą jest:

```powershell
node scripts/claude/cleanup-agent-worktrees.mjs --all
```

O własności worktree decyduje **branch, nie katalog**:

- **zarządzane** (kandydaci do usunięcia): branche `claude/*` i `worktree-agent-*`;
- **obce** (np. `manual-pr-63`, `feature/*`, `fix/*`, detached HEAD): nigdy nie są usuwane, ich branche nie są kasowane, są jedynie raportowane jako `SKIPPED foreign` i nie blokują `--strict`.

Skrypt usuwa wyłącznie czyste, zarządzane worktree, których kod jest opublikowany lub zmergowany, oraz bezpieczne tymczasowe branche `worktree-agent-*`. Zdalne branche i PR-y pozostają bez zmian. Brudny, niewypchnięty lub zablokowany worktree **zarządzany** jest zachowywany, raportowany z zaleceniem naprawy i blokuje `--strict` (kod wyjścia `2`). Skrypt nigdy nie używa wymuszonego usuwania worktree.

`.claude/worktrees` jest katalogiem automatyzacji. Ręczne worktree twórz poza nim (`scripts/claude/new-night-worktree.ps1` zakłada je obok repozytorium na branchu `claude/*`).

Podgląd bez zmian:

```powershell
node scripts/claude/cleanup-agent-worktrees.mjs --all --dry-run
```

Po nagłym przerwaniu procesu (Ctrl-C, SIGTERM) finalne sprzątanie nie wykonuje się — aktywny worktree może wciąż być używany przez proces potomny Claude Code i nie jest usuwany siłą. Cleanup wykonuje się przy następnym starcie runnera.

## Koszt

Tryb nocny nadal używa Sonnet do koordynacji i implementacji oraz Opus tylko do
ryzykownego planowania/security. Jakość modelu nie jest obniżana. Oszczędność
kontekstu pochodzi ze świeżego procesu koordynatora na każde zadanie, świeżego
workera na każdy slice, ograniczenia wyniku terminala do 12000 znaków i
automatycznej kompakcji przy budżecie 150000 tokenów. Pełne logi pozostają w pliku,
jeśli Claude Code przytnie ich podgląd.


## Lock i journal runu

Runner trzyma pojedynczy lease w `.claude/runtime/night-loop.lock.json` (PID,
run ID, heartbeat co minutę). Drugi start jest odmawiany, dopóki pierwszy żyje.
Lock z martwym PID-em i starym heartbeatem jest przejmowany automatycznie, a
jego kopia `*.stale-*.json` zostaje do diagnozy; locka z żywym PID-em nigdy nie
usuwaj ręcznie. Każdy run zapisuje `NIGHT_RUN_ID` oraz katalog
`.claude/runtime/runs/<run-id>/` z manifestem i zdarzeniami sesji
(sanityzowanymi z sekretów). Przegląd:

```powershell
node scripts/claude/night-runs.mjs list
node scripts/claude/night-runs.mjs show <run-id>
node scripts/claude/night-runs.mjs prune
```

Po niejednoznacznym zakończeniu sesji użyj skilla `drively-recovery`.

## Recovery i poranny pomiar

Jeżeli worker zostanie przerwany po wypchnięciu commita lub utworzeniu PR,
coordinator wykonuje najwyżej jedną próbę kontynuacji na tej samej gałęzi. Brak
trwałego commita albo druga porażka zwracają `blocked` i zatrzymują run, aby nie
pozostawić częściowego zadania za stosem nowych funkcji.

Każdy PR zawiera sekcję `Dowody weryfikacji`. Po każdej świeżej sesji runner
porównuje wynik agenta z realnym stanem GitHuba, a na końcu drukuje
`NIGHT_LOOP_RESULT` z liczbą PR-ów, sesji zadań, celem i kodem zakończenia.
Jeśli Claude Code nie zwróci `structured_output`, ale nowo utworzone PR-y tworzą
kompletną, liniową sekwencję slice'ów zakończoną `Backlog-status: complete`, runner
potwierdza wynik z metadanych GitHuba i przechodzi do następnego zadania. Nie uznaje
samej deklaracji tekstowej modelu za dowód ukończenia.
