---
paths:
  - "apps/web/**"
---
# Web (Next.js 16 / React 19)

- Dev server: `pnpm nx serve web` → `next dev --turbopack -p 3001`. Kod
  serwerowy łączy się z backendem przez `INTERNAL_API_URL`
  (`apps/web/src/server/env.ts`); nie hardkoduj adresów backendu.
- Każdy ekran i sekcja obsługuje cztery stany: loading, empty, error, data
  (`DESIGN.md`). Brak uprawnienia to nie jest empty state; błąd sieci to nie
  jest pusty wynik.
- Odpowiedzi backendu waliduj Zodem na granicy feature'u
  (`docs/development/api.md`); formularze i mutacje przez server actions według
  `docs/development/frontend-patterns.md`.
- Teksty UI po polsku (z diakrytykami); identyfikatory kodu po angielsku.
- Testy jednostkowe: `node:test` w `apps/web/tests/**`, uruchamiane przez
  `pnpm nx test web`. Lint z `--max-warnings=0` w `pnpm nx check web`.
- Zmiana widoczna dla użytkownika nie jest zweryfikowana samym
  check/test/build — wymaga obejrzenia działającej strony w przeglądarce
  (stany, responsywność, konsola bez błędów).
- Akcje destrukcyjne i finansowe: CTA nazywa skutek, wymagane potwierdzenie,
  bez optimistic update dla nieodwracalnych statusów.
