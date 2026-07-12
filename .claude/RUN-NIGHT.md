# Uruchamianie nocnej sesji (autonomiczny backlog → PR-y)

## Start (jedna komenda, z katalogu głównego repo)

```powershell
claude --settings .claude/settings.night.json "Rozpocznij pętlę: wybierz jedno bezpieczne zadanie z docs/backlog/, pomijając te z otwartym PR-em claude/*, i deleguj je do drively-night. Potem kolejne."
```

Ustawienie `agent` w `settings.night.json` nadaje sesji tożsamość `drively-coordinator` (opus),
ale **nie startuje pracy sam z siebie** — bez pierwszego promptu sesja tylko czeka.
Weryfikacja: `/agents` w sesji pokazuje aktywnego agenta.

Coordinator w pętli:
1. czyta backlog (`docs/backlog/`) i stan repo (read-only),
2. pomija zadania, które mają już otwarty `claude/*` PR, i wybiera jedno wolne, bezpieczne zadanie,
3. deleguje je do izolowanego workera `drively-night` (sonnet) w worktree na branchu `claude/*` (branch od `main`),
4. worker implementuje, **usuwa zadanie z `docs/backlog/`**, testuje, pushuje `claude/*`, tworzy **PR gotowy do przeglądu** (nie draft),
5. coordinator bierze kolejne zadanie — i tak bez końca.

Dedup działa dwutorowo: przed mergem — pominięcie zadań z otwartym PR-em; po mergu — skurczony backlog na `main` (bo worker usunął pozycję). PR-y są niezależne, mergowane osobno.

Zostaw terminal otwarty. **Zatrzymanie:** Ctrl-C (lub Esc) w oknie sesji.

## Co jest bezpieczne (egzekwowane twardo)

- Commit/push tylko na `claude/*`; `gh pr create/edit` dozwolone.
- **Zablokowane** przez deny-listę + hook `guard-command.mjs`: merge, push na `main`,
  force-push, rebase/pull/cherry-pick, deploy/publish, kasowanie DB/wolumenów, sekrety.
- Tryb `dontAsk`: nie pyta o zgodę; cokolwiek spoza allow-listy jest auto-odrzucane
  (a nie wykonywane). Merge do `main` robisz **tylko Ty**, po przejrzeniu PR.

## Przegląd rano

```powershell
gh pr list --search "head:claude/"      # PR-y do wglądu
```
Każdy worker zostawia też handoff w `.claude/handoffs/<branch>.md`.

## Jeśli worker się „zacina" na legalnej komendzie

`dontAsk` auto-odrzuca komendy spoza allow-listy. Jak zobaczysz, że worker jest
blokowany na czymś sensownym — dopisz wzorzec do `permissions.allow` w
`.claude/settings.json`. Ostrzejsza, ale wygodniejsza alternatywa: zmień
`defaultMode` na `bypassPermissions` (deny-lista i hook nadal chronią) — wymaga
też usunięcia `disableBypassPermissionsMode: "disable"` z `settings.night.json`.
