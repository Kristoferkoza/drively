---
name: drively-task-intake
description: Use when selecting or starting a Drively task - checking dependencies and required gates, bounding scope, choosing verification, and recording why this task and not others.
allowed-tools: Read, Grep, Glob, Bash, PowerShell
---
# Drively task intake

Wykonaj przed pierwszym commitem nowego zadania:

1. Przeczytaj wiersz zadania w `docs/backlog/zadania.md` oraz wyłącznie
   dokument wskazany w jego kolumnie `Spec`. Kolejność w pliku jest priorytetem,
   więc nie szukaj wiersza „ważniejszego" niż pierwszy niezablokowany.
2. **Bramka autonomii, kolumna `Bez człowieka`.** `nie` = zadanie wymaga decyzji
   człowieka przed startem (wybór dostawcy, ustalenie prawne, zakup):
   **nie zaczynaj bez niego**, zapisz powód i wybierz następne. `częściowo` =
   zacznij wyłącznie tę część, która nie czeka na decyzję, i nazwij granicę.
   `tak` = wolno zacząć samodzielnie.
3. **Zależności czyta się przez nieobecność.** Kolumna `Zależy od` wymienia ID,
   które **wciąż mają swój wiersz**, czyli wciąż są niezrobione. Zadanie z
   niepustą kolumną jest zablokowane. `—` znaczy brak zależności, nie „nie
   wiadomo". Zadanie ukończone znika z pliku razem ze swoim ID w cudzych
   kolumnach `Zależy od`, i to jest jedyny sygnał, że zależność została
   domknięta.
4. Bramki: `node scripts/claude/required-checks.mjs --task <ID>`. Bramki bierze
   z ostatniej kolumny wiersza, nie zgaduje z prefiksu identyfikatora. Zadanie
   wymagające browser QA bierz tylko, gdy Playwright działa
   (`node scripts/claude/diagnose-playwright-mcp.mjs` → `status: ok`); brak
   bramki = pomiń zadanie, zapisz powód, wybierz następne. Komenda kończy się
   `exit 1`, gdy ID nie ma wiersza: to literówka, nie zielone światło.
5. Zakres: wypisz, co wchodzi, i co jest jawnie poza zakresem (oportunistyczne
   poprawki, refaktory, sąsiednie ekrany). Poza zakresem zostaje poza PR-em.
6. **Zadanie dowozi się w całości.** Nie ma licznika slice'ów. Jeśli zakres
   naprawdę zawiera osobne zagadnienia (kontrakt danych przed mutacją, wspólny
   refaktor przed konsumentami), **rozbij wiersz na dwa wiersze w pliku w
   pierwszym PR-ze** i dowieź pierwszy, zamiast dowozić połowę jednego.
7. Ryzyko: dane szkolne i uprawnienia → `drively-school-permissions`; kontrakt
   API → `drively-api-contract`; migracje → `drively-migrations`; auth i PII →
   zaplanuj `drively-security-reviewer`.
8. Testy i browser QA: `node scripts/claude/required-checks.mjs --files <planowane pliki>`
   pokazuje minimalne bramki; możesz dodać testy, nie wolno pominąć bramek.
9. **Ukończone zadanie usuwa się z `docs/backlog/zadania.md`**, razem z jego ID
   w każdej cudzej kolumnie `Zależy od`. Dowodem jest numer pull requesta w
   historii, nie kolumna stanu. Zapominanie o drugiej połowie wywala walidator.
   `check-pr-content.mjs` odrzuca PR ze slice'em, który nie dotyka tego pliku.
10. Unikaj konfliktu plików z otwartymi PR-ami:
    `gh pr list --state open --json number,headRefName` + `gh pr view <nr> --json files`.

Rezultat: jedno zadanie z domkniętym zakresem, bramkami weryfikacji i
udokumentowanym powodem wyboru.
