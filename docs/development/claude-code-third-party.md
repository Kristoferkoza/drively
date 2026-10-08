# Third-party Claude Code components

Do not use moving `@latest` references in the final configuration. Before installation, record an exact release tag or commit SHA.

| Component | Upstream | License | Delivery | Default | Notes |
|---|---|---|---|---|---|
| Ponytail | `DietrichGebert/ponytail` | MIT | plugin marketplace | enabled lite | audited `4.10.0` at `e3ba2aa6f1e6f0bc4d69eb09c9f0d0a93af56156`: Node hooks on SessionStart, UserPromptSubmit and SubagentStart, no network, no child processes; marketplace `autoUpdate: false` in user settings, so an update is a deliberate `/plugin marketplace update` followed by the same review |
| Expo skills | `expo/skills` / official marketplace | upstream license | official plugin | disabled | its hosted MCP and skill-event hook were never needed: mobile work routes to `drively-mobile-parity` and `drively-mobile-animation`, SDK documentation comes through Context7; re-enabling it also brings 7 `eas-*` deployment skills, and deployment is forbidden |
| code-review | Anthropic official | official repo license | official plugin | disabled | its `/code-review` command posts PR comments with an AI attribution footer; the built-in `/code-review` skill covers the review |
| code-simplifier | Anthropic official | official repo license | official plugin | disabled | the built-in `/simplify` covers a readability pass after tests |
| security-guidance | Anthropic official | official repo license | official plugin | disabled | on this Windows machine its Python probe costs 6 to 13 s on every prompt and edit (the `python3` Store alias), and its SessionStart pip-installs `claude-agent-sdk` unpinned; `drively-security-reviewer` and the built-in `/security-review` cover the review |
| frontend-design | Anthropic official | official repo license | user-level skill | enabled, web authoring | the plugin is disabled; `apps/web/CLAUDE.md` routes new substantial UI to the copy in `~/.claude/skills/frontend-design`, which exists on the owner's machine only; `DESIGN.md` wins where they disagree |
| feature-dev | Anthropic official | official repo license | official plugin | disabled | its explorer, architect and reviewer agents duplicate `drively-scout`, `drively-planner` and `drively-reviewer` |
| typescript-lsp | Anthropic official | official repo license | official plugin | enabled | TypeScript language server for `apps/web` and `apps/mobile` |
| pyright-lsp | Anthropic official | official repo license | official plugin | disabled | needs a pyright install this machine does not have |
| superpowers | `obra/superpowers` | MIT | official plugin marketplace | enabled | `brainstorming` and `writing-plans` are the owner's planning process; `skillOverrides` cannot hide a plugin's skills, so the root `CLAUDE.md` gives the `drively-*` skills precedence and names the ones never used here, and the publication guard refuses the local merge into `main` that `finishing-a-development-branch` offers; its `SessionStart` hook loads the skill index into every session, so review the hook and the skill list on every update |
| insecure-defaults | `trailofbits/skills` | CC-BY-SA-4.0 | plugin marketplace, `autoUpdate: false` | enabled, on demand (`/insecure-defaults:audit`) | audited at `82fe8226252622fa807643bdca1710901198553a`: markdown commands, references and an optional Workflow script, no hooks, no MCP; finds fail-open defaults (fallback secrets, `DEBUG`, permissive DRF and CORS); run before the pilot and at milestones, not per slice. The other plugins of that marketplace are not enabled: `differential-review` repeats `drively-security-reviewer`, `supply-chain-risk-auditor` needs `uv` and repeats `validate-dependency-audit` |
| pr-review-toolkit | Anthropic official | official repo license | official plugin | enabled, on the owner's request | markdown agents only; `silent-failure-hunter`, `pr-test-analyzer` and `comment-analyzer` add what `drively-reviewer` does not check. Its agents declare no `tools`, so they inherit every one: the guard holds all `pr-review-toolkit:*` agents to reads in the shell, and settings deny `code-reviewer` and `code-simplifier`, which describe themselves as running unprompted after each change and repeat `drively-reviewer` and `/simplify` |
| claude-security | Anthropic official | official repo license | official plugin | not installed | deep multi-agent scan worth running before the pilot; its hooks call `python3` on every `git push` and `gh pr create`, which on this machine is the Microsoft Store alias (seconds per call), so it waits until the App Execution Aliases for `python.exe` and `python3.exe` are off and a real `python3` is on `PATH` |
| chrome-devtools-mcp | `ChromeDevTools/chrome-devtools-mcp` | Apache-2.0 | MCP server | not registered | Lighthouse, performance traces and Core Web Vitals, which Playwright MCP lacks; a stdio server starts with every session, so it is added only when a performance pass is planned, pinned to an exact version with `--isolated --no-usage-statistics --no-performance-crux` |
| Context7 | `upstash/context7` | MIT | plugin/MCP | enabled | unauthenticated until the owner signs in once through `/mcp`; until then it exposes only its authenticate tools |
| Playwright MCP | `microsoft/playwright-mcp` | Apache-2.0 | plugin/MCP | on demand | pin version; avoid persistent personal profiles |
| design-motion-principles | `kylezantos/design-motion-principles` | MIT | pinned simple skill | web only | latest GitHub release observed `v2.1.0`; upstream changelog also documents unreleased/untagged `2.1.1`; audit install files; no direct RN implementation |
| taste-skill | `Leonxlnx/taste-skill` | MIT | skill | disabled | v2 experimental and GSAP-heavy |
| claude-mem | `thedotmack/claude-mem` | Apache-2.0 | plugin/service | not installed | Bun worker, hooks, SQLite/Chroma; reassess only from measured need |
| gstack | `garrytan/gstack` | MIT | toolkit | not installed | no ship/land/deploy/team/auto-update; methods adapted locally |

## Ocena 2026-07-19, kandydaci proponowani spoza projektu

Zweryfikowane przez rozpoznanie (źródła pierwotne). Żadnego nie zaadoptowano do
monorepo; werdykty zapisane, by nie wracać do tematu. Zasada: MCP i pluginy z
hookami wykonują kod na maszynie (ryzyko supply-chain) i wymagają jawnej zgody;
nadmiar nakładających się skilli psuje trafność wyboru modelu; skille treściowe
nie należą do workspace'u kodu.

| Kandydat | Upstream | Licencja | Werdykt | Powód |
|---|---|---|---|---|
| RTK (Rust Token Killer) | `rtk-ai/rtk` (stable v0.43.0) | Apache-2.0 | odrzucony na natywnym Windows | auto-rewrite hook `PreToolUse` wymaga powłoki Unix; na natywnym Windows spada do miękkiej iniekcji CLAUDE.md (bez przechwytywania komend, ~70–80%). Do tego binarium niepodpisane (tylko checksumy) i `rtk init -g` łata GLOBALNY `~/.claude`. Zysk tokenowy tu się nie materializuje, ewentualnie tylko w WSL |
| Ruflo | `ruvnet/ruflo` | MIT | odrzucony | audyt zewn.: ~290/300 narzędzi MCP to stuby, +15–25k tokenów narzutu/sesję |
| Impeccable | `pbakaus/impeccable` | Apache-2.0 | usunięty 2026-08-06 | zwendorowany 2026-07-12 i ani razu nieużyty; audyt dokumentacji znalazł w nim co najmniej siedem reguł sprzecznych z DESIGN.md par. 5 (hover lift, cień i poświata jako narzędzia domyślne). Opis skilla ładował się do każdej sesji, więc koszt nie był odroczony do pilota |
| find-skills | `vercel-labs/skills` | MIT | odrzucony | jego cel to dokładanie kolejnych skilli, przeciw kuratorowanej minimalnej liście |
| Perplexity MCP | `perplexityai/modelcontextprotocol` | MIT | odrzucony | dubluje darmowy wbudowany WebSearch; płatny klucz API + dodatkowy lokalny proces |
| Everything Claude Code | `worldflowai/everything-claude-code` | MIT | odrzucony | do 183 skilli + auto-wykonujące hooki shell od pojedynczego autora, wprost przeciw cięciu bloatu |
| humanizer | `blader/humanizer` | MIT | odrzucony dla PL | wzorce „AI-tells" są angielskie, nie przenoszą się na polski; lepszy redaktor PL |
| SlopMonster | `ItsssssJack/SlopMonster` | MIT | rejected for Polish (2026-10-08) | reviewed at `3fc9787d9337b57c599a80afbefbbb3be5a8eb0b`: `tools/deslop.py` imports only `html`, `re`, `sys`; its rules are English regexes, so Polish copy always scores 5/5; `tools/cleanse.sh` sends the whole draft to `codex exec` (OpenAI) as an argument. Its editing principles became the Polish catalogue `.claude/skills/drively-ux-audit/references/copy-pl.md` |
| marketing-skills (seo-audit, ai-seo, mktg-psychology, social) | `coreyhaines31/marketingskills` | MIT | osobny workspace treści | frameworki OK, ale w repo kodu psują routing skilli; EN, brak local-SEO PL |
| claude-seo | `AgricIDaniel/claude-seo` | MIT | pilotaż w osobnym workspace | ma warstwę local-SEO (Wizytówka/Mapy), ale wykonuje Python/Playwright, zgoda + zależności |
| claude-for-legal | `anthropics/claude-for-legal` | Apache-2.0 | odrzucony do porad | oficjalny Anthropic, ale prawo US; brak prawa PL / RODO-PL / przepisów OSK → polski radca prawny |

Not enabled for the project: `skill-creator` and `claude-code-setup` (official,
absent from `enabledPlugins` in `.claude/settings.json`). Enabling one adds its
key there and gets a row in the table above; on a machine that has not
downloaded it, that is an install and needs the owner's approval.

## Update record template

```text
Component:
Previous ref:
New ref:
Upstream URL:
License changed: yes/no
Manifest/commands changed:
Hooks changed:
MCP/process/dependency changed:
Windows behavior checked:
Diff reviewed by:
Representative tests:
Rollback ref:
Date:
```
