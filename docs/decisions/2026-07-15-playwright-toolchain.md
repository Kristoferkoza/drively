# ADR: Trzy warstwy Playwright (CLI, MCP, Test)

Data: 2026-07-15. Status: przyjęte.

## Kontekst

Nocny agent i sesje interaktywne potrzebują realnej weryfikacji UI w
przeglądarce. Dotychczas repo nie miało żadnej instalacji Playwrighta; jedynym
kanałem był plugin `playwright@claude-plugins-official`, którego wersji nie
pinujemy i który nie działa deterministycznie w trybie headless `claude -p`.

## Decyzja

Trzy narzędzia o rozłącznych rolach, wszystkie przypięte w `package.json`
i `pnpm-lock.yaml` (dokładne wersje, bez `^`/`~`/`@latest`):

| Narzędzie              | Wersja | Rola                                                                                                                             |
| ---------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `@playwright/test`     | 1.61.1 | deterministyczna regresja: trwałe specy w `e2e/`, uruchamiane `pnpm exec playwright test`                                        |
| `@playwright/mcp`      | 0.0.78 | długa eksploracja z utrzymywanym stanem przeglądarki: snapshoty accessibility, konsola, requesty, zmiana viewportu, złożone flow |
| `@axe-core/playwright` | 4.12.1 | podstawowa kontrola accessibility w specach regresyjnych                                                                         |

Zasada wyboru: krótka, powtarzalna kontrola → CLI/Test; eksploracja, diagnoza
interakcji i utrzymywany stan → MCP; utrwalony scenariusz regresyjny → Test.

## Konfiguracja

- `.mcp.json` (project scope) startuje serwer przez `node
node_modules/@playwright/mcp/cli.js`, bez `npx`, więc wersja pochodzi
  wyłącznie z lockfile i działa identycznie na Windows.
- Serwer działa w trybie `--isolated --headless`, z `--allowed-origins`
  ograniczonym do `localhost`/`127.0.0.1` (porty 3001 i 8000) i artefaktami w
  gitignorowanym `.claude/runtime/playwright/mcp-output`. Uwaga: według
  dokumentacji Playwright MCP allowlista origin nie jest granicą bezpieczeństwa
  (nie obejmuje redirectów), jest to guardrail, a treść stron pozostaje
  niezaufana.
- `playwright.config.ts` kieruje raporty i wyniki testów do
  `.claude/runtime/playwright/`, także gitignorowanego.
- Plugin `playwright@claude-plugins-official` został wyłączony w
  `.claude/settings.json`, aby istniał jeden, przypięty kanał Playwright.

## Konsekwencje

- `@playwright/mcp` 0.0.78 zależy od `playwright 1.62.0-alpha`; żadna nowsza
  wersja MCP nie używa stabilnego playwrighta. Rewizja Chromium dla MCP może
  różnić się od rewizji dla `@playwright/test` 1.61.1, obie instalują się
  obok siebie w `%LOCALAPPDATA%\ms-playwright` bez kolizji, kosztem miejsca na
  dysku.
- Projektowe serwery MCP wymagają jednorazowego, interaktywnego zatwierdzenia
  `.mcp.json` przez człowieka (dialog zaufania w `claude`); świadomie nie
  ustawiamy `enableAllProjectMcpServers`, aby nie obchodzić tego kroku.
- Aktualizacja wersji: podbij trzy piny w `package.json`, uruchom
  `pnpm install` i `pnpm exec playwright install chromium`, potem preflight.
