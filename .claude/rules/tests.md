---
paths:
  - "apps/web/tests/**"
  - "apps/backend/tests/**"
  - "apps/mobile/**/*.test.*"
  - "scripts/claude/**/*.test.mjs"
  - ".claude/hooks/**/*.test.mjs"
---
# Testy

- Nigdy nie osłabiaj asercji ani nie usuwaj testu po to, by przeszedł;
  regresja zakodowana w teście nie unieważnia udokumentowanej intencji
  produktu — najpierw wyjaśnij konflikt.
- Najpierw najmniejszy test celowany w zmianę, potem pełna bramka danej
  aplikacji; nie raportuj testu jako zaliczonego bez obserwacji jego wyniku.
- Web: `node:test`, katalog `apps/web/tests/**` per domena, bez testów
  komponentów renderowanych — logika czysta (buildery URL, formatowanie,
  parsowanie, przejścia stanu).
- Backend: pytest per obszar w `apps/backend/tests/<area>/`, helpery w
  `tests/helpers/`; szybka linia SQLite (`test-fast`), pełna linia PostgreSQL
  (`test`) przed merge zmian dotykających zapytań lub migracji.
- Testy automatyzacji agenta (`scripts/claude/*.test.mjs`,
  `.claude/hooks/*.test.mjs`) to zwykłe skrypty Node bez frameworka:
  deterministyczne przypadki PASS/FAIL i niezerowy kod wyjścia przy porażce.
- Testy flaky diagnozuj przez `drively-test-triage`; nie dodawaj retry ani
  sleep, znajdź niedeterminizm.
