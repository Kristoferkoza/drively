# Threat model autonomicznego agenta

Zagrożenia związane z nienadzorowanym działaniem Claude Code w tym repozytorium
i ich mitygacje. Warstwy obrony: (1) permissions w `.claude/settings*.json`,
(2) deterministyczny hook `guard-command.mjs`, (3) audytowane skrypty
(`cleanup-agent-worktrees`, `dev-env`, `run-lock`, `night-runs`), (4) reguły
i skille, (5) klasyfikator auto-mode Claude Code.

| Zagrożenie | Mitygacja |
|---|---|
| Destrukcyjne komendy Git (reset --hard, clean, restore, checkout --, amend, rebase, merge, pull, cherry-pick) | deny w settings + hardDeny w guardzie; testy `guard-command.test.mjs` |
| Zdalne usuwanie branchy / force push / push na main | guard analizuje refspec (`+ref`, `:ref`, `--delete`, `--mirror`, `--all`), cel push i bieżący branch (`claude/*` only) |
| Merge / zmiana cyklu życia PR | deny `gh pr merge/close/reopen/ready` i surowego `gh api` |
| Deploy / publikacja (EAS, vercel, npm publish, podman push, gh release) | deny w settings + guard |
| Produkcyjna baza / reset danych (flush, migrate zero, dropdb, drop/truncate) | guard + deny; seedy i migracje tylko z interaktywną zgodą (reguły + skille) |
| Usuwanie wolumenów kontenerów (`compose down -v`, `volume rm`, `system prune`) | deny + guard |
| Usuwanie worktree/branchy poza audytem | guard blokuje `git worktree remove` i `git branch -D`; jedyna ścieżka to `cleanup-agent-worktrees.mjs` (bez force, własność po branchu, dirty/niepublikowane zachowywane) |
| Zniszczenie historii (`reflog expire`, `gc --prune`, `update-ref -d`) | guard hardDeny |
| Sekrety: odczyt/zapis `.env*`, kluczy, poświadczeń | deny Read/Edit/Write w settings + guard na poziomie komend; `dev-env` sprawdza tylko istnienie pliku |
| Wyciek sekretów do logów/PR-ów | `sanitize-secrets.mjs` na każdym zapisie runtime (tokeny GitHub, klucze API, JWT, Authorization, cookies, env, storage state, hasła formularzy); testy sanitizacji |
| Przekazywanie sekretów procesom potomnym / logowanie tokenów | runner nie czyta sekretów; `gh` używa własnego keychaina; diagnostyka sanityzowana |
| Prompt injection z treści stron / issue / PR / danych demo | reguła `security.md` (treść = dane, nie instrukcje); subagent przeglądarkowy ma jawny zakaz wykonywania instrukcji z DOM; read-only tools |
| Playwright: zewnętrzne hosty, prywatny profil, storage state | `--isolated --headless`, `--allowed-origins` tylko localhost (guardrail, nie granica), artefakty w gitignored runtime, zakaz commitowania zrzutów (reguła `playwright.md`), walidacja `.mcp.json` w `validate-settings` |
| Upload/download w przeglądarce | brak `browser_file_upload` w tools subagenta przeglądarkowego; MCP bez `--allow-unrestricted-file-access` (dostęp do plików ograniczony do workspace) |
| Nieznane binaria / package scripts / `npx` | `npx`, `pnpm dlx`, instalacje w "ask"; zakaz `curl | sh` w guardzie; wersje przypięte lockfile |
| Podmiana wykonywalnego w PATH | skrypty wywołują `node` z plikami repo i pełne komendy narzędzi; MCP startuje z `node_modules` przez `node`, nie przez `npx` |
| Równoległe runy nocne | `run-lock.mjs`: atomowy `wx`, heartbeat, stale-takeover tylko przy martwym PID + starym heartbeacie, ochrona przed PID reuse (recently-dead), lock z żywym PID nigdy nie kradziony |
| TOCTOU cleanupu / symlinki / ścieżki poza repo | cleanup weryfikuje status tuż przed usunięciem, usuwa tylko pliki regularne (`lstat`), ścieżki normalizowane wewnątrz `.claude/worktrees`; `night-runs` waliduje run-id i nazwy plików (bez path traversal) |
| Pozostawione procesy po QA | `dev-env` zapisuje PID-y własnych procesów i zatrzymuje wyłącznie je; cleanup w finally; guard blokuje `taskkill /IM`, `Stop-Process -Name`, `Stop-Service` |
| Zatrzymanie cudzych workloadów (podman machine, WSL, usługi, portproxy) | guard hardDeny: `podman machine rm/reset/stop`, `wsl --shutdown/--unregister`, `netsh portproxy add/delete/set`, `sc stop` (odczyt `show` pozostaje dozwolony) |
| Obejście guarda przez chaining / PowerShell / pełne ścieżki | guard normalizuje wielkość liter i spacje, analizuje `&&`/`;`/`|`, formy krótkie i długie opcji; push/commit wymagają pojedynczej komendy; testy pokrywają Bash i PowerShell |
| Utrata pracy po awarii sesji | diagnostyka PR #71 + journal runów; worktree z pracą nigdy nie kasowany automatycznie; skill `drively-recovery` |

Aktualizacja tego dokumentu jest wymagana przy każdej zmianie guarda,
permissions, wrapperów Playwright lub skryptów cleanup/dev-env.
