# Plan majorow zaleznosci (apps/web)

Cztery majory do zrobienia **osobno**, kazdy jako oddzielny, zweryfikowany PR.
Kolejnosc wg rosnacego ryzyka i blast-radius. Wszystkie zaleznosci siedza tylko
w `apps/web/package.json` (nie ma ich w roocie), wiec kazdy PR dotyka wylacznie
frontendu.

`eslint-config-next` (16.2.10) jest juz latest i **nie** dostaje majora - ale to
on wyznacza granice zgodnosci dla bumpow eslinta i typescriptu (patrz nizej).

## Stan (aktualizacja 2026-07-10)

| Major | Stan | Nota |
|---|---|---|
| lucide-react 1.24 | ✅ scalone (`main`) | brama zielona, zero zmian w kodzie |
| recharts 3.9.2 | ✅ scalone (`main`) | retyp `chart.tsx`; **smoke wizualny wykresu finansow do zrobienia recznie** |
| eslint 10 (+@eslint/js 10, +plugin-security 4) | ✅ scalone (`main`) | usunieto `eslint-config-next`, reguly z bezposrednich pluginow (patrz nizej) |
| typescript 7 | ⏸ zaparkowane | wyklucza sie z eslint 10 przez `typescript-eslint` (patrz nizej) |

**eslint 10 i TS 7 wykluczaja sie** - oba przechodza przez `typescript-eslint`.
eslint 10 wymaga `typescript-eslint@8` (dla regul TS-aware), ktory pinuje
`typescript <6.1` i wymusza TS 5. TS 7 wymaga `typescript-eslint` **usunietego**
(zadna wersja ani `canary` nie wspiera natywnego tsgo). Wybralismy eslint 10 +
TS 5.9; TS 7 czeka az `typescript-eslint` doda wsparcie tsgo.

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

**STATUS: SCALONE (2026-07-10, commit `build(web): upgrade to eslint 10`).**

Nie dalo sie zrobic przez zwykly bump, bo `eslint-config-next@16.2.10` ciagnie
**tranzytywnie** wtyczki spod eslint 10: `eslint-plugin-react@7.37.5`,
`eslint-plugin-import@2.32.0`, `eslint-plugin-jsx-a11y@6.10.2` - wszystkie z peer
`... ^9`, bez wersji pod eslint 10 (nawet `eslint-config-next@16.3-canary` dalej
je pakuje). Pod eslint 10 `eslint-plugin-react` wywala sie w runtime
(`context.getFilename()` usuniete).

**Jak zrobione:** usuniety `eslint-config-next`, a `eslint.config.mjs` przepisany
na bezposrednie pluginy:
- `@next/eslint-plugin-next` - reguly Next (`recommended` + `core-web-vitals`),
- `eslint-plugin-react-hooks@7` (`configs.flat['recommended-latest']`),
- `typescript-eslint@8` (`configs.recommendedTypeChecked` + parser z `projectService`) - **wszystkie reguly TS-aware zostaja**,
- `eslint-plugin-security@4` (v3 wolal usuniete `context.getSourceCode()`),
- `eslint` / `@eslint/js` -> 10.

**Utracone reguly:** `eslint-plugin-react` (uzywana byla tylko `react/function-component-definition`) - brak wersji pod eslint 10. Dostępność wróciła 2026-09-29 przez `eslint-plugin-jsx-a11y-x`, utrzymywany fork z obsługą eslint 10. Ta sama wtyczka `eslint-plugin-react` trzyma `apps/mobile` na eslint 9: `eslint-config-expo` ją pakuje, a pod eslint 10 pada na `context.getFilename`.

- **Rollback:** trywialny (devDeps + `eslint.config.mjs`).

### 3. recharts  `2.15.4` -> `3.9.2`  (ryzyko: WYSOKIE, runtime UI)

recharts 3 to duzy przepisany major - zmienione API komponentow / propsow,
inne domyslne zachowania renderowania. Breakage jest **wizualny** i runtime, wiec
najgrozniejszy z UI.

- **Co sprawdzic:** `pnpm typecheck` + `pnpm build`, ale to nie wystarczy - **obejrzyj kazdy wykres** (komponenty w `src/components/metrics/`, dashboardy, statystyki szkoly). Skorzystaj ze skilla `dataviz` przy poprawianiu wygladu.
- **Uwaga:** przejrzyj changelog 2->3 pod katem usunietych/zmienionych propsow osi, tooltipow, legendy.
- **Rollback:** odwrocenie PR-a; brak migracji danych.

### 4. typescript  `5.9.3` -> `7.0.2`  (ryzyko: NAJWYZSZE)

**STATUS: ZAPARKOWANE (proba 2026-07-10).** Blokuje lint (typescript-eslint), nie kod.

TS 7 to natywny kompilator (port do Go, "tsgo") - nie zwykly bump minor, tylko
reimplementacja toolchainu. Blast-radius obejmuje caly typecheck, build Next,
parser TS eslinta i wsparcie w edytorze.

**Wynik proby:** sam kod jest **czysty pod TS 7** - `next typegen` przechodzi, a
`tsc --noEmit` (tsgo) kompiluje caly projekt z **zero bledow**. Blokada nie
siedzi w zrodlach, tylko w **lincie**: `typescript-eslint` (teraz bezposredni
dep, po usunieciu config-next) ma peer `typescript >=4.8.4 <6.1.0`, a pod TS 7
`@typescript-eslint/typescript-estree` **wywala sie twardo w runtime**
(`TypeError: Cannot read properties of undefined (reading 'Cjs')` w
`create-program/shared.js` - czyta enum compiler-API TS, ktory natywny port
przebudowal). Zadna wersja tego nie naprawia - nawet `canary`
(`8.63.1-alpha.8`) dalej pinuje `typescript <6.1.0`; nie ma jeszcze portu na tsgo.

**Wyklucza sie z eslint 10:** eslint 10 (scalone) trzyma `typescript-eslint@8`
dla regul TS-aware, a on wymusza TS 5. TS 7 wymagalby `typescript-eslint`
usunietego - czyli utraty wszystkich regul TS-aware (`no-floating-promises`,
`no-misused-promises`, `consistent-type-imports`, ...). Uznane za zla wymiane:
TS 7 to glownie szybszy kompilator, a to za duzo lintu.

- **Warunek odparkowania:** `typescript-eslint` wydaje wersje wspierajaca natywny TS 7 (`pnpm why @typescript-eslint/typescript-estree` - peer musi obejmowac TS 7). Kod juz jest czysty, wiec sam bump bedzie bezproblemowy.
- **Co sprawdzic po odparkowaniu:** `pnpm check` w calosci (typecheck juz zielony, chodzi o lint), `pnpm build`, `pnpm test`.
- **Rollback:** trywialny (devDep); przy tej probie nie trzeba bylo dotykac typow w kodzie.

## Uwaga wykonawcza

Targety dokladne (`Latest`) zweryfikuj `pnpm --filter ./apps/web outdated <pkg>` w
momencie robienia PR-a - majory sie przesuwaja. Nie lacz dwoch majorow w jeden
PR: przy regresie nie da sie ich rozdzielic w bisekcji.
