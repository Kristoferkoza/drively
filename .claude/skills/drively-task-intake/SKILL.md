---
name: drively-task-intake
description: Use when selecting or starting a Drively backlog task - checking dependencies and required capabilities, bounding scope and slices, choosing verification gates, and recording why this task and not others.
allowed-tools: Read, Grep, Glob, Bash, PowerShell
---
# Drively task intake

Wykonaj przed pierwszym commitem nowego zadania:

1. Przeczytaj wiersz zadania w `docs/backlog/launch-2026.md` oraz wyłącznie
   dokument wskazany w jego kolumnie `Spec`.
2. **Bramka autonomii — kolumna `N3`.** `nie` = zadanie wymaga decyzji człowieka
   przed startem (ADR, wybór technologii, wybór providera): **nie zaczynaj**,
   zapisz powód i wybierz następne. `częściowo` = zacznij wyłącznie tę część,
   która nie czeka na decyzję, i nazwij granicę w `Next-slice`. `tak` = wolno
   zacząć samodzielnie.
3. Zależności: każdy ID w kolumnie `Depends-on` musi mieć stan ✅ (albo jego
   slice'y muszą być zmergowane — sprawdź `Slice` i numer PR w `Dowód`).
   Niezaspokojona zależność = pomiń zadanie i zapisz powód. `none` znaczy brak
   zależności, nie „nie wiadomo".
4. **`Dowód` nie jest zależnością i odwrotnie.** Komórka `Dowód` opisuje, co jest
   na `main`; jeśli nazywa warunek wstępny („istniejący silnik slotów"), to nie
   jest dowód postępu — traktuj zadanie jako niezaczęte.
5. Capability: `node scripts/claude/required-checks.mjs --task <ID>`.
   Zadanie web wymagające browser QA wybieraj tylko, gdy Playwright działa
   (`node scripts/claude/diagnose-playwright-mcp.mjs` → `status: ok`); brak
   capability = pomiń zadanie, zapisz powód, wybierz następne.
   Komenda kończy się `exit 1`, gdy ID nie ma wiersza — to literówka, nie
   zielone światło.
6. Zakres: wypisz co wchodzi w slice i co jest jawnie poza zakresem
   (oportunistyczne poprawki, refaktory, sąsiednie ekrany). Poza zakresem
   zostaje poza PR-em.
7. Ryzyko: dane szkolne/uprawnienia → `drively-school-permissions`; kontrakt
   API → `drively-api-contract`; migracje → `drively-migrations`; płatności,
   auth, PII → zaplanuj `drively-security-reviewer`.
8. Testy i browser QA: `node scripts/claude/required-checks.mjs --files <planowane pliki>`
   pokazuje minimalne bramki; możesz dodać testy, nie wolno pominąć bramek.
9. Podział: kolumna `Slice` podaje planowaną liczbę slice'ów. Potwierdź ją wobec
   realnego zakresu; jeśli się nie zgadza, **popraw kolejkę w pierwszym PR-ze**,
   zamiast pozwolić totalowi dryfować w locie (`L26-DOC-03` dryfnął z `3/3` na
   `3/4`). Nigdy `n/?`.
10. Każdy slice **zapisuje swój stan w `docs/backlog/launch-2026.md`** — `Stan`,
    `Slice` i `Dowód` (numer zmergowanego PR-a, np. `#238`, nie SHA ani nazwa
    brancha). Numer PR jest znany od `gh pr create`, więc zamykaj wiersz na ✅ w
    tym samym PR-ze (utwórz PR → wpisz `(#N)` w `Dowód` → push → merge), bez
    osobnego PR-a domykającego. To jedyny nośnik postępu, który przeżywa merge;
    `check-pr-content.mjs` odrzuca PR bez tej zmiany.
11. Zapisz w ledgerze sesji: wybrane ID, powód wyboru, powody pominięcia
    kandydatów (max 3), plan slice'ów i bramki.
12. Unikaj konfliktu plików z otwartymi PR-ami stosu:
    `gh pr list --state open --json number,headRefName` + `gh pr view <nr> --json files`.

Rezultat: jedno zadanie z domkniętym zakresem, dokładnym planem slice'ów,
bramkami weryfikacji i udokumentowanym powodem wyboru.
