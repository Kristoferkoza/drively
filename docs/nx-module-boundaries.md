# Granice modulow Nx (do wlaczenia przy pierwszej libs/shared/*)

Dzis monorepo ma dwa projekty aplikacyjne i **zero bibliotek**, wiec nie ma
czego pilnowac miedzy modulami. Fundament juz jednak stoi - oba appy sa
otagowane:

- `apps/web/project.json` -> `["scope:web", "type:app"]`
- `apps/backend/project.json` -> `["scope:backend", "type:app"]`

**Wyzwalacz:** w chwili gdy powstanie pierwsza `libs/shared/*` (cokolwiek
wspoldzielonego miedzy web a przyszlymi bibliotekami TS), wlaczamy egzekwowanie
granic, zeby graf zaleznosci nie zdegenerowal sie w splatana kule.

## Zakres: tylko graf TS/JS

`@nx/enforce-module-boundaries` dziala na grafie importow **TypeScript/JS**.
Backend jest w Pythonie (Django) - `@nx/eslint` go nie lintuje, wiec tag
`scope:backend` sluzy grafowi / `nx affected`, a **nie** egzekwowaniu importow.
Realne pilnowanie granic = `web` + przyszle biblioteki TS.

## Kroki (gdy powstaje pierwsza lib)

1. **Otaguj biblioteke** w jej `project.json`, np. wspolne utilsy:
   ```jsonc
   "tags": ["scope:shared", "type:util"]
   ```
   Konwencja tagow: `scope:*` = obszar wlasnosci (`web`, `backend`, `shared`);
   `type:*` = rodzaj (`app`, `feature`, `ui`, `data-access`, `util`).

2. **Dodaj plugin i regule** do flat-config eslinta web (`apps/web/eslint.config.mjs`):
   ```bash
   pnpm --filter ./apps/web add -D @nx/eslint-plugin
   ```
   ```js
   import nx from '@nx/eslint-plugin';

   export default [
     // ...istniejaca konfiguracja...
     {
       files: ['**/*.ts', '**/*.tsx'],
       plugins: { '@nx': nx },
       rules: {
         '@nx/enforce-module-boundaries': ['error', {
           allow: [],
           depConstraints: [
             { sourceTag: 'scope:web',    onlyDependOnLibsWithTags: ['scope:web', 'scope:shared'] },
             { sourceTag: 'scope:shared', onlyDependOnLibsWithTags: ['scope:shared'] },
             { sourceTag: 'type:app',     onlyDependOnLibsWithTags: ['type:feature', 'type:ui', 'type:util', 'type:data-access'] },
             { sourceTag: 'type:feature', onlyDependOnLibsWithTags: ['type:ui', 'type:util', 'type:data-access'] },
             { sourceTag: 'type:ui',      onlyDependOnLibsWithTags: ['type:ui', 'type:util'] },
             { sourceTag: 'type:util',    onlyDependOnLibsWithTags: ['type:util'] },
           ],
         }],
       },
     },
   ];
   ```
   Reguly czytaj tak: `scope:web` moze siegac po siebie i `scope:shared`;
   `scope:shared` **nie** moze importowac z `scope:web` (jednokierunkowo).
   `type:*` wymusza kierunek warstw (app -> feature -> ui/util, util na dnie).

3. **Zweryfikuj, ze regula gryzie:** dodaj celowo import lamiacy granice
   (np. z `scope:shared` do czegos w `scope:web`), uruchom `pnpm lint`, potwierdz
   blad, usun import. Bez tego kroku nie wiadomo, czy regula w ogole dziala.

4. **Zero-warnings:** projekt ma polityke zero-warnings, wiec granice ustaw jako
   `error` od razu - inaczej ostrzezenia i tak wywroca `pnpm check`.

## Czego NIE robic teraz

Nie dodawaj pustego `libs/` ani reguly "na zapas" - bez realnej biblioteki
regula nie ma czego pilnowac, a `@nx/eslint-plugin` to kolejna dev-zaleznosc do
utrzymania. Wlaczamy dokladnie wtedy, gdy pierwszy wspoldzielony kod tego
zazada.
