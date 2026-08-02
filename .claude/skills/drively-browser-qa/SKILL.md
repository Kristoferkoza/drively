---
name: drively-browser-qa
description: Use after any user-visible web change to verify it in a real browser - starting the local environment, choosing between Playwright Test, CLI, and MCP, checking viewports, console, network, states, and accessibility, and reporting evidence to the PR.
allowed-tools: Read, Grep, Glob, Bash, PowerShell, Agent(drively-browser-reviewer)
---
# Drively browser QA

## Środowisko

1. `node scripts/claude/dev-env.mjs diagnose` — wykryj konflikty portów i braki.
2. `node scripts/claude/dev-env.mjs start --backend-only` — backend przez
   compose; port 3001 zostaje wolny dla builda produkcyjnego.
3. `node scripts/claude/web-e2e.mjs --serve-only --port 3001` — build
   produkcyjny na porcie, który zna `.mcp.json` i domyślny `baseURL`
   Playwrighta. Serwer zostaje w tle, PID trafia do stanu `dev-env`.
4. `node scripts/claude/dev-env.mjs health` — oczekiwane `HEALTH: OK`.
5. Po zakończeniu QA: `node scripts/claude/dev-env.mjs stop` — zatrzymuje
   wyłącznie procesy uruchomione przez dev-env, w tym ten serwer.

**Dev server na maszynie referencyjnej renderuje, ale nie hydratuje**: strona
się pokazuje, a kliknięcie nic nie robi. To nie jest błąd produktu, tylko powód,
dla którego QA idzie przez build produkcyjny
(`docs/development/browser-qa.md`). `dev-env start` bez `--backend-only` podnosi
`next dev` i nadaje się wyłącznie do kontroli niezależnych od hydratacji.

## Wybór narzędzia

- **Playwright Test** (`node scripts/claude/web-e2e.mjs [spec…]`):
  deterministyczna regresja — specy w `e2e/` (smoke publiczny, flow
  zalogowanego kursanta demo). Uruchamiaj zawsze przy zmianach web. Bez
  `--serve-only` skrypt buduje, serwuje na losowym porcie, odpala Playwrighta
  i sprząta po sobie; `pnpm exec playwright test` wprost ma sens tylko wtedy,
  gdy serwer już stoi na 3001.
- **Playwright MCP** (serwer `playwright` z `.mcp.json`): eksploracja zmienionych
  tras z utrzymywanym stanem — snapshot accessibility, konsola, requesty,
  zmiana viewportu, diagnoza interakcji. Deleguj do `drively-browser-reviewer`.
- Szczegóły decyzji: `docs/decisions/2026-07-15-playwright-toolchain.md`.

## Zakres kontroli zmienionej trasy

Viewporty dobieraj do zmiany (minimum: ~390 px i ~1440 px; pełna lista
reprezentatywna: 360/390/768/1280/1440/1920). Sprawdź:
biały ekran, błędy hydratacji i konsoli, requesty 4xx/5xx, nieskończony
loading, brak empty/error state, poziomy overflow, ucięty tekst, kontrolki
poza viewportem, focus i obsługę klawiatury, dostępne nazwy kontrolek.

Kanoniczne flow (`PRODUCT.md`/`DESIGN.md`): publiczny (miasto → wyniki →
profil szkoły → oferta), kursant („Co teraz?" po zalogowaniu), instruktor
(dzień + szczegół lekcji), sekretariat/właściciel (skrzynka spraw, karta
kursanta, dashboard). Używaj wyłącznie kont demo z seedu
(`.claude/rules/demo-data.md`).

## Artefakty i raport

- Artefakty (screenshoty, trace, snapshoty, logi) trafiają wyłącznie do
  gitignorowanego `.claude/runtime/playwright/`; nigdy do commita.
- Przy awarii zapisz: screenshot, snapshot accessibility, log konsoli i
  requestów, viewport, rolę użytkownika, trasę, kroki reprodukcji.
- W sekcji `## Dowody weryfikacji` PR-a podaj: uruchomione komendy, trasy i
  viewporty, wynik (liczby testów), ścieżkę artefaktów.
- Odróżniaj istniejący baseline (np. znane naruszenia axe o niższym impakcie)
  od regresji wprowadzonej przez PR; blokują tylko regresje i naruszenia
  krytyczne.
- Playwright nie weryfikuje natywnego UI aplikacji mobilnej (Expo) — do tego
  służą Jest i ręczny przegląd; nie raportuj browser QA jako dowodu mobile.
