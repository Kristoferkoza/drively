---
name: drively-qa-consolidate
description: Fold every merged, not-yet-consolidated docs/qa/sesje/ session file into the shared audit registry (pokrycie.md, znaleziska.md, rejestr-narracji.md, poza-zakresem.md). Run this after a batch of parallel or sequential drively-qa-session turns, never in the middle of one. Use when the task is "consolidate the audit sessions", "fold the audit findings into the registry", or a session file has sat unconsolidated for a while.
allowed-tools: Read, Grep, Glob, Bash, PowerShell, Edit, Write
---
# Drively QA: konsolidacja sesji

Sesje (`drively-qa-session`) piszą wyłącznie do własnego pliku
`docs/qa/sesje/<data>-<domena>-<obszar>.md` (`docs/qa/README.md`, „Format
pliku sesji"), właśnie po to, żeby N sesji równoległych mogło scalić PR-y w
dowolnej kolejności bez konfliktu. Ten skill jest jedynym miejscem, które
potem rozdziela tę treść do czterech wspólnych plików. Uruchamiaj go po
serii sesji, nigdy w trakcie: konsolidacja w trakcie czytałaby niekompletny
plik i przydzieliłaby ID znalezisku, które sesja jeszcze dopisuje.

## 1. Warunki wstępne

- `main` jest czysty i jesteś na `main` (albo świeżej gałęzi z niego).
- `gh pr list --state open --json headRefName --jq '[.[] | select(.headRefName | startswith("claude/qa-"))] | length'`
  jest `0`: żadna sesja nie ma otwartego, niezmergowanego PR-a. Konsolidacja
  czyta tylko to, co już wylądowało na `main`.

## 2. Znajdź niescalone pliki sesji

```bash
ls docs/qa/sesje/*.md
```

Każdy plik, który tam leży, czeka na konsolidację: skonsolidowany znika w kroku
3. Pusty katalog: nic do zrobienia, zakończ i powiedz to w jednym zdaniu, nie
zaczynaj gałęzi.

Grupuj wynik po domenie (prefiks nazwy pliku `<data>-<domena>-`): każda domena
konsoliduje się osobno, bo licznik ID jest per domena.

## 3. Dla każdej domeny, po kolei

Nigdy równolegle między domenami w tym kroku: to jest właśnie ten jeden,
sekwencyjny punkt, który usprawiedliwia, że sesje mogły biec równolegle.

1. **Przeczytaj cały plik sesji.** Sekcje: nagłówek, „Delta pokrycia",
   „Wpisy rejestru narracji" (jeśli domena narracyjna), „Karty znalezisk"
   (ID tymczasowe `#1`, `#2`, …), „Poza zakres", „Podsumowanie".
2. **Ustal aktualny licznik domeny**, ostatni użyty numer w `znaleziska.md`
   dla prefiksu tej domeny (`docs/qa/README.md`, „Prefiks ID znaleziska").
   Zero wpisów tej domeny zaczyna od `001`.
3. **Kontrola duplikatu między sesjami tej domeny.** Jeśli dwie sesje w tym
   samym batchu (różne obszary tej domeny, albo dwa pliki tego samego obszaru
   z kolejnych tur) zgłosiły ten sam objaw, dopisz do `znaleziska.md` jedną
   kartę, nie dwie. W pliku sesji, którego karta nie weszła, zaznacz w jego
   `**Konsolidacja:**` „zduplikowane z QA-<PREFIKS>-NNN, nie dopisane
   osobno" zamiast zakresu ID.
4. **Dopisz karty do `docs/qa/znaleziska.md`**, w trybie dopisywania, z
   podmienionym `#N` na prawdziwy, kolejny numer. Treść karty poza nagłówkiem
   nie zmienia się.
5. **Dopisz wpisy narracji do `docs/qa/rejestr-narracji.md`**, pod właściwy
   obszar. Jeśli ten sam tekst narracji (skopiowany naprzód z wcześniejszej,
   niescalonej sesji tego samego obszaru, `drively-qa-session` §4 pkt 0) trafił
   do dwóch plików sesji, wejdzie **raz**, z najpóźniejszym statusem.
6. **Zaktualizuj wiersz w `docs/qa/pokrycie.md`** dla obszaru tej sesji: nowa
   głębokość, `Ostatnio sprawdzone`, nota. Kilka sesji na tym samym obszarze w
   jednym batchu (dokończenie z budżetu): zastosuj je w kolejności dat plików,
   ostatnia wygrywa.
7. **Dopisz nowe świadome nieobecności do `docs/qa/poza-zakresem.md`**, jeśli
   sesja jakieś odkryła.
8. **Usuń plik sesji** (`git rm`). Jego treść jest już rozdzielona do czterech
   plików wyżej i to one obowiązują; zostawiony plik byłby drugą kopią tych
   samych kart, rozjeżdżającą się przy każdej zmianie `Stan`. Historia gita
   trzyma pełny zapis tury, a numer PR-a konsolidacji wskazuje commit, spod
   którego `git show <sha>:docs/qa/sesje/<plik>` go wydobędzie. Zakres
   przydzielonych ID wpisz do opisu PR-a, jeden wiersz na plik
   (`2026-08-19-design-a → QA-DESIGN-011 do QA-DESIGN-013`, albo „brak
   znalezisk", albo notatka o duplikacie z kroku 3).

## 4. Zamknięcie

```bash
git checkout -b claude/qa-konsolidacja-<data>
git add docs/qa/pokrycie.md docs/qa/znaleziska.md docs/qa/rejestr-narracji.md docs/qa/poza-zakresem.md docs/qa/sesje
node scripts/claude/required-checks.mjs --base main
git commit -m "docs(qa): consolidate <N> session files into the registry"
git push -u origin claude/qa-konsolidacja-<data>
node scripts/claude/check-pr-content.mjs --base main --body-file <plik>
gh pr create --base main --head claude/qa-konsolidacja-<data> --body-file <plik>
```

Diff dozwolony: dokładnie `docs/qa/pokrycie.md`, `docs/qa/znaleziska.md`,
`docs/qa/rejestr-narracji.md`, `docs/qa/poza-zakresem.md`, i wyłącznie
usunięcia tych plików `docs/qa/sesje/*.md`, które właśnie skonsolidowano. Zero
nowych plików sesji, zero zmian w `docs/backlog/launch-2026.md`: awans
znaleziska do kolejki jest decyzją sesji, nie konsolidacji, i dzieje się w
PR-ze tamtej sesji.

**Merge tego PR-a nie jest objęty wyjątkiem bez nadzoru z `CLAUDE.md`.** W
odróżnieniu od `drively-qa-next`, konsolidacja dopisuje do wspólnego, trwałego
ledgera znalezisk, więc zostaje otwarta dla człowieka, chyba że konkretna
sesja robocza dostała jawną, bieżącą zgodę na samodzielny merge.

## Guardrails

- Nigdy nie edytuj treści karty znaleziska poza nagłówkiem (ID). Treść jest
  obserwacją z konkretnej chwili, konsolidacja tylko ją przenosi.
- Nigdy nie usuwaj pliku sesji, którego jeszcze nie przeczytałeś do końca i nie
  rozdzieliłeś. Usunięcie jest ostatnim krokiem kroku 3, nie pierwszym: plik
  niescalony jest jedynym zapisem tego, co ta tura zrobiła.
- Dwie domeny w jednym kroku 3 na raz to błąd konsolidacji: liczniki ID
  kolidowałyby dokładnie tak, jak miały kolidować sesje przed tą zmianą.
- Jeśli plik sesji jest strukturalnie złamany (brakuje sekcji, których nagłówek
  wymaga), zostaw go niescalonym i zgłoś to jako pytanie do sesji, która go
  napisała, zamiast zgadywać treść.
