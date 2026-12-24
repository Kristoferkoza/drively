# Drively, lista zadań

**Stan:** kolejka pusta, projekt zakończony

**Ostatnia aktualizacja:** 2026-12-24

Przez ten plik przechodziła cała praca nad Drively: jeden wiersz, jeden pull
request, potem wiersz znikał. Zostaje, bo czytają go skrypty z `scripts/claude` i
skille z `.claude/skills`, a kto chciałby projekt wznowić, zaczyna od dopisania
wiersza poniżej. Czego brakuje do wersji produkcyjnej, mówi
[`docs/ograniczenia.md`](../ograniczenia.md).

## Jak z tego korzystać

1. **Kolejność w pliku jest priorytetem.** Bierzesz pierwsze zadanie od góry,
   które nie jest zablokowane i którego zależności są zamknięte. Nie ma kolumny
   priorytetu, bo druga kolumna mówiąca to samo co kolejność wierszy tylko się
   z nią rozjeżdża. Rozstrzyga `node scripts/claude/validate-backlog.mjs --next`.
2. **Zadanie ukończone usuwasz z pliku**, zamiast oznaczać. Dowodem jest numer
   pull requesta w historii. Plik ma zawierać wyłącznie pracę niewykonaną.
3. **Sesja bez człowieka** wybiera przez `--next --autonomiczne` i tylko przez
   nie. Flaga odrzuca wiersze z `Bez człowieka: nie` i `częściowo`.
4. **Powiedz, co masz do uruchomienia.** `--bramki podman,playwright` wymienia
   środowisko, którym sesja naprawdę dysponuje, a `--bez-bramek` mówi, że nie ma
   żadnego. Bez jednej z tych flag selektor poda wiersz wymagający środowiska,
   którego sesja nie postawi, i tura skończy się zgłoszeniem blokady zamiast
   pracą. Sesja w worktree jest bez środowiska: porty i baza należą do sesji na
   głównym checkoucie.
5. **Przed kodem potwierdź stan w kodzie.** Lista może się zestarzeć.
6. **W tym samym pull requeście, w którym kończysz zadanie, usuń jego wiersz.**
   `check-pr-content.mjs` odrzuca pull request ze slice'em, który nie dotyka
   tego pliku.

## Legenda

| Kolumna | Znaczenie |
|---|---|
| `ID` | Identyfikator zadania. Prefiks mówi o obszarze, numer nie mówi o kolejności |
| `Stan` | `⬜` do zrobienia, `🟡` w toku, `⛔` zablokowane. Nie ma stanu ukończonego, bo ukończone znika |
| `Zadanie i kryterium ukończenia` | Co ma być prawdą, żeby zadanie zamknąć. Sprawdzalne, nie opisowe |
| `Zależy od` | Pełne ID albo `—` |
| `Spec` | Ścieżka względem `docs/backlog/` albo `—`. Agent otwiera tylko ten plik |
| `Bez człowieka` | `tak`, `częściowo`, `nie`. Czy sesja bez człowieka może to domknąć |
| `Bramki` | Wymagane środowisko: `podman`, `playwright`, `mobile-toolchain` |

## Zadania

| ID | Stan | Zadanie i kryterium ukończenia | Zależy od | Spec | Bez człowieka | Bramki |
|---|---|---|---|---|---|---|
