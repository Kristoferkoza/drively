---
name: drively-web
description: Use when building or changing user-facing Drively web features in apps/web - Next.js routes, components, forms, data fetching, or panel views. Enforces the four UI states, responsive behavior, and real in-browser verification.
allowed-tools: Read, Grep, Glob, Bash, PowerShell, Agent(drively-scout)
---
# Drively web

1. Ustal źródło prawdy: kontrakt API (`docs/development/api.md`, Zod schemas
   w `apps/web/src`), wzorce `docs/development/frontend-patterns.md`,
   istniejące podobne trasy w `apps/web/src/app`.
2. Dane: kod serwerowy przez `INTERNAL_API_URL`; walidacja odpowiedzi Zodem na
   granicy feature'u; mutacje przez server actions.
3. Każdy nowy widok/sekcja implementuje cztery stany: loading, empty, error,
   data. Brak uprawnienia ma własny komunikat, nie pusty ekran.
4. Teksty UI po polsku z pełnymi diakrytykami; terminologia z `PRODUCT.md`.
5. Testy logiki czystej w `apps/web/tests/<domena>/` (`node:test`).
6. Bramka: `pnpm nx check web`, `pnpm nx test web`, a przy zmianach routingu,
   renderowania lub konfiguracji także `pnpm nx build web`.
7. Zmiana widoczna dla użytkownika wymaga weryfikacji w działającej
   przeglądarce przez skill `drively-browser-qa` (środowisko przez
   `node scripts/claude/dev-env.mjs start`, smoke `pnpm exec playwright test`,
   eksploracja przez Playwright MCP). Sam typecheck/build nie jest dowodem
   działania UI.

Przykład wejścia: "dodaj filtr statusu do listy kursantów panelu szkoły".
Rezultat: komponent filtra + server action + stany + test parsowania parametrów
+ zrzut z przeglądarki w dowodach weryfikacji PR-a.
