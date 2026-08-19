---
name: drively-qa-parallel
description: Run N drively-qa-session audits at once, one obszar per parallel agent in its own worktree, then fold everything with drively-qa-consolidate. Use when the task is "audit several areas at once", "run the audit in parallel", or "speed up the audit backlog"; for a single obszar or an unattended one-at-a-time loop, use drively-qa-session or drively-qa-next instead.
allowed-tools: Read, Grep, Glob, Bash, PowerShell, Workflow, Skill
---
# Drively QA: batch równoległy

Bezpieczne od 2026-08-19, bo sesje piszą wyłącznie do własnego pliku
`docs/qa/sesje/<data>-<domena>-<obszar>.md` (`docs/qa/README.md`, „Praca
równoległa między domenami"). N sesji, N różnych plików, PR-y scalają się w
dowolnej kolejności. To ten fakt czyni ten skill bezpiecznym; bez niego byłby
dokładnie tym antywzorcem, przed którym ostrzega `README.md`.

## 1. Rozmiar batcha

Zapytaj o `N`, jeśli zadanie go nie podaje. Górna granica praktyczna to
liczba domen z niepustym `[ ]`/`[~]`/`[!]` w `pokrycie.md`: więcej agentów niż
obszarów do zrobienia nie przyspiesza niczego. Domeny wymagające żywego
produktu (`funkcjonalne-web`, `funkcjonalne-mobile`, `design`) współdzielą
jeden backend/bazę: przy nich `N` w praktyce ogranicza liczba osobnych szkół
demo, które da się bezpiecznie przydzielić bez kolizji (25 w seedzie, patrz
krok 3).

## 2. Wybierz obszary

```bash
node scripts/claude/audit-coverage.mjs --next --count <N> --json
```

Wynik: do `N` wierszy, ranking identyczny z `drively-qa-next`. Mniej niż `N`
oznacza, że rejestr nie ma więcej pracy: zmniejsz batch, nie wymyślaj obszaru.
Zero wyników: zakończ, rejestr jest wyczerpany.

## 3. Odpal równolegle przez `Workflow`

Jeden agent na wiersz, `isolation: 'worktree'` (sesje piszą różne pliki, ale
mogą jednocześnie budować stan produktu, patrz niżej), `opts.phase` per
domena dla czytelnego postępu. Każdy dispatch dostaje: `domena`, `obszar`
dosłownie z wiersza, i (dla `funkcjonalne-web`/`funkcjonalne-mobile`/`design`)
**osobną szkołę demo** przydzieloną z listy 25, żeby reset bazy jednego agenta
(bramka F1) nie unieważnił stanu budowanego przez innego. Domeny bez żywego
produktu nie potrzebują przydziału szkoły.

Treść promptu dla każdego agenta: „Przeczytaj i wykonaj
`.claude/skills/drively-qa-session/SKILL.md` dla domena=<domena>
obszar=\"<obszar>\"" plus, jeśli dotyczy, „użyj szkoły demo `<slug>`
wszędzie tam, gdzie metoda wymaga persony/konta". Dopisz zawsze też: serwer
`mcp__playwright` jest jeden na sesję, nie jeden na agenta batcha (dowód:
`README.md` §7); agent prowadzi własną, izolowaną instancję Playwrighta
(`@playwright/test`, `headless`, świeży kontekst), nigdy współdzielony
`mcp__playwright`. Agent kończy dokładnie tak,
jak `drively-qa-session` §6 każe: własna gałąź, własny plik sesji, własny PR,
bez merge'a (merge tej fazy nie jest objęty żadnym wyjątkiem bez nadzoru,
zostaje dla `drively-qa-next`-owego kroku 4. albo dla człowieka, per PR).

Czekaj na wszystkie: to bariera z założenia, konsolidacja (krok 5) potrzebuje
całego batcha naraz, nie pojedynczych sesji z osobna.

## 4. Zbierz wynik batcha

Dla każdego dispatchu: numer PR-a (albo powód braku, jeśli agent nie
skończył), obszar, i licznik znalezisk zgłoszonych w jego pliku sesji.
Agent, który zwrócił `null` (odrzucony w trakcie albo padł na terminalny błąd
API), zostaje pominięty w raporcie, nie traktowany jako sukces.

Jeśli merge PR-ów tej fazy nie jest jeszcze objęty stojącą zgodą sesji
bieżącej: zapytaj o zgodę na `gh pr merge <N> --squash` dla każdego PR-a z
batcha teraz, zbiorczo, zamiast po jednym.

## 5. Konsoliduj

Dopiero po zmergowaniu (albo zostawieniu, jeśli tak zdecydowano) wszystkich
PR-ów z batcha: `drively-qa-consolidate`. Jeden krok, sekwencyjny, na cały
batch naraz, nie jeden na sesję: konsolidacja per domena już sama grupuje
wewnątrz siebie (`drively-qa-consolidate` §3).

## Guardrails

- Nigdy nie odpalaj dwóch sesji na ten sam wiersz `pokrycie.md`: `--count`
  już zwraca same różne wiersze, nie obchodź tego ręcznym powtórzeniem.
- Nigdy nie konsoliduj w trakcie, zanim wszystkie PR-y batcha wylądowały:
  `drively-qa-consolidate` §1 tego pilnuje, ale ten skill nie próbuje go
  wywołać wcześniej.
- Domena bez żywego produktu (`prawo`, `higiena-zaleznosci`,
  `dokumentacja-kodu`, …) nie dostaje przydziału szkoły demo; przydzielenie
  jednej byłoby pracą bez odbiorcy.
- Rozmiar batcha, który przekracza liczbę wolnych szkół demo dla domen
  środowiskowych, jest błędem tego skilla, nie powodem do współdzielenia
  jednej szkoły między dwoma agentami.
- `seed_demo_data --demo-school` zasila danymi wolumenowymi tylko jedną
  szkołę (`README.md` §7): przydział „jedna szkoła demo na agenta" nie daje
  izolacji danych, tylko izolacji zapisu. Agent bez danych w swojej szkole
  albo pracuje wyłącznie do odczytu na tej jednej w pełni zaseedowanej
  szkole, albo buduje stan minimalny poziomem 3 we własnej; nigdy pełnym
  `seed_demo_data`, bo to zresetowałoby pozostałych agentów batcha.
