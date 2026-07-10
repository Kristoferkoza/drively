# Plan majorow zaleznosci (apps/web)

Cztery majory do zrobienia **osobno**, kazdy jako oddzielny, zweryfikowany PR.
Kolejnosc wg rosnacego ryzyka i blast-radius. Wszystkie zaleznosci siedza tylko
w `apps/web/package.json` (nie ma ich w roocie), wiec kazdy PR dotyka wylacznie
frontendu.

`eslint-config-next` (16.2.10) jest juz latest i **nie** dostaje majora - ale to
on wyznacza granice zgodnosci dla bumpow eslinta i typescriptu (patrz nizej).

## Brama weryfikacji (kazdy PR)

```bash
pnpm check    # typecheck + lint (zero-warnings) + format:check
pnpm test     # unit
pnpm build    # produkcyjny build Next 16
```

Dla majorow dotykajacych runtime UI (lucide, recharts) dodatkowo **smoke
manualny** realnego appa (`pnpm dev` na :3001, skill `/run` albo `/verify`) -
typecheck nie wychwyci wizualnych regresji ikon / wykresow.

## Kolejnosc

### 1. lucide-react  `0.511.0` -> `1.24.0`  (ryzyko: NISKIE)

Biblioteka ikon, pre-1.0 -> 1.0 stabilizuje API. Realne ryzyko: pojedyncze ikony
zmienione / usuniete / przemianowane; import `lucide-react` jest tree-shaken wiec
brak ikony wyjdzie jako blad TS/budowania, nie cichy regres.

- **Co sprawdzic:** `pnpm build` + `pnpm typecheck` wylapia usuniete/zmienione nazwy ikon. Przejdz changelog v1 pod katem renamed icons.
- **Smoke:** ekrany ikonozerne (dashboard, sidebar, metrics, `IconText`/`BgIcon`/`Badge`/`Spinner`).
- **Rollback:** trywialny, brak stanu / danych.

### 2. eslint `9.39.4` -> `10.6.0`  +  @eslint/js `9.39.4` -> `10.0.1`  +  eslint-plugin-security `3.0.1` -> `4.0.1`  (ryzyko: SREDNIE)

**STATUS: ZAPARKOWANE (proba 2026-07-10).** Blokuje ekosystem `eslint-config-next`, nie sam eslint 10.

Bumpujemy **razem** - eslint core, jego reguly bazowe i plugin musza pasowac do
tej samej generacji. To dev-tooling: breakage = szum w lincie / CI, nie runtime.

**Dlaczego zaparkowane:** `eslint-config-next@16.2.10` deklaruje wprawdzie peer
`eslint >=9.0.0`, ale ciagnie **tranzytywnie** wtyczki spod eslint 10:
`eslint-plugin-react@7.37.5`, `eslint-plugin-import@2.32.0`,
`eslint-plugin-jsx-a11y@6.10.2` - wszystkie z peer `... ^9` (bez 10). To nie sa
tylko ostrzezenia peer: pod eslint 10 `pnpm lint` **wywala sie w runtime** -
`TypeError: ...getFilename is not a function` w regule `react/display-name`
(eslint 10 usunal `context.getFilename()`, ktore `eslint-plugin-react@7.37.5`
nadal wola). Nie da sie tego obejsc bez ryzykownej chirurgii `overrides` na
wersjach wtyczek zaszytych w config-next.

- **Warunek odparkowania:** nowy `eslint-config-next`, ktorego zaszyte wtyczki wspieraja eslint 10. Sprawdz: `pnpm why eslint-plugin-react` - peer musi obejmowac `^10`. Dopiero wtedy powtorz bump (calej trojki razem).
- **Flat config:** przy powrocie przejrzyj `eslint.config.mjs` (eslint 10 moze zmienic API flat-config / domyslne reguly) oraz ksztalt `security.configs.recommended` w plugin-security 4.
- **Co sprawdzic po odparkowaniu:** `pnpm lint` MUSI byc czysty (polityka zero-warnings), potem `pnpm lint:fix` na ewentualne autofixy. Zadnych zmian w kodzie produkcyjnym poza tym, co wymusza nowy zestaw regul.
- **Rollback:** trywialny (tylko devDeps + config).

### 3. recharts  `2.15.4` -> `3.9.2`  (ryzyko: WYSOKIE, runtime UI)

recharts 3 to duzy przepisany major - zmienione API komponentow / propsow,
inne domyslne zachowania renderowania. Breakage jest **wizualny** i runtime, wiec
najgrozniejszy z UI.

- **Co sprawdzic:** `pnpm typecheck` + `pnpm build`, ale to nie wystarczy - **obejrzyj kazdy wykres** (komponenty w `src/components/metrics/`, dashboardy, statystyki szkoly). Skorzystaj ze skilla `dataviz` przy poprawianiu wygladu.
- **Uwaga:** przejrzyj changelog 2->3 pod katem usunietych/zmienionych propsow osi, tooltipow, legendy.
- **Rollback:** odwrocenie PR-a; brak migracji danych.

### 4. typescript  `5.9.3` -> `7.0.2`  (ryzyko: NAJWYZSZE)

TS 7 to natywny kompilator (port do Go, "tsgo") - nie zwykly bump minor, tylko
reimplementacja toolchainu. Blast-radius obejmuje caly typecheck, build Next,
parser TS eslinta i wsparcie w edytorze.

- **Glowne ryzyko:** zgodnosc ekosystemu z TS 7 - `eslint-config-next` / parser TS, `next build`, transform testow. Zanim wejdziesz: potwierdz, ze Next 16 i config-next oficjalnie wspieraja TS 7. Jesli nie - **odloz** ten PR (nic go nie blokuje, a przedwczesne wejscie zablokuje caly lint/build).
- **Co sprawdzic:** `pnpm typecheck` (moze ujawnic nowe bledy typow przy ostrzejszym / innym checkerze), `pnpm build`, `pnpm check` w calosci, `pnpm test`.
- **Rollback:** trywialny (devDep), ale jesli TS 7 zmieni oczekiwania typow w kodzie, cofniecie moze wymagac cofniecia towarzyszacych poprawek typow - trzymaj je w tym samym PR.

## Uwaga wykonawcza

Targety dokladne (`Latest`) zweryfikuj `pnpm --filter ./apps/web outdated <pkg>` w
momencie robienia PR-a - majory sie przesuwaja. Nie lacz dwoch majorow w jeden
PR: przy regresie nie da sie ich rozdzielic w bisekcji.
