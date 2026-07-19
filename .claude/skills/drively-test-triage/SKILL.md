---
name: drively-test-triage
description: Use when a Drively test run is already red or flaky and the failures need triage - grouping common root causes, distinguishing implementation bugs from stale tests, and re-running the full gate after a fix. For product misbehavior with green tests, use drively-debug-investigate instead.
allowed-tools: Read, Grep, Glob, Bash, PowerShell
---
# Drively test triage

1. Zreprodukuj porażkę najmniejszą możliwą komendą (pojedynczy plik/test),
   zachowując pełny traceback — nie skracaj go przed analizą.
2. Pogrupuj porażki po wspólnej przyczynie (ten sam wyjątek, ten sam helper,
   ta sama fixture), zanim naprawisz pierwszą z brzegu.
3. Rozstrzygnij dla każdej grupy: błąd implementacji, nieaktualny test, czy
   niedeterminizm (czas, kolejność, dane współdzielone). Nieaktualny test
   aktualizujesz tylko wtedy, gdy dokumentacja produktu potwierdza nowe
   zachowanie; inaczej to regresja implementacji.
4. Flaky: znajdź źródło niedeterminizmu (zamrożenie czasu, sortowanie,
   izolacja danych). Nie dodawaj retry ani sleep.
5. Napisz test skupiony odtwarzający błąd, następnie napraw przyczynę.
6. Po poprawce uruchom ponownie pełną bramkę obszaru, nie tylko naprawiony
   test: web `pnpm nx check web` + `pnpm nx test web`; backend wrapper lane
   `check`; mobile `pnpm nx check mobile` + `pnpm --dir apps/mobile test`.
7. W dowodach weryfikacji podaj liczby: ile testów failowało przed, ile
   przechodzi po.

Do błędów produktowych bez czerwonych testów użyj `drively-debug-investigate`;
ten skill dotyczy czerwonych lub niestabilnych testów.
