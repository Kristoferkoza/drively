# Granice modułów Nx (do włączenia przy pierwszej libs/shared/*)

Dziś monorepo ma dwa projekty aplikacyjne i **zero bibliotek**, więc nie ma
czego pilnować między modułami. Fundament już jednak stoi - oba appy są
otagowane:

- `apps/web/project.json` -> `["scope:web", "type:app"]`
- `apps/backend/project.json` -> `["scope:backend", "type:app"]`

**Wyzwalacz:** w chwili gdy powstanie pierwsza `libs/shared/*` (cokolwiek
współdzielonego między web a przyszłymi bibliotekami TS), włączamy egzekwowanie
granic, żeby graf zależności nie zdegenerował się w splątaną kulę.

## Zakres: tylko graf TS/JS

`@nx/enforce-module-boundaries` działa na grafie importów **TypeScript/JS**.
Backend jest w Pythonie (Django) - `@nx/eslint` go nie lintuje, więc tag
`scope:backend` służy grafowi / `nx affected`, a **nie** egzekwowaniu importów.
Realne pilnowanie granic = `web` + przyszłe biblioteki TS.

## Kroki (gdy powstaje pierwsza lib)

1. **Otaguj bibliotekę** w jej `project.json`, np. wspólne utilsy:
   ```jsonc
   "tags": ["scope:shared", "type:util"]
   ```
   Konwencja tagów: `scope:*` = obszar własności (`web`, `backend`, `shared`);
   `type:*` = rodzaj (`app`, `feature`, `ui`, `data-access`, `util`).

2. **Dodaj plugin i regułę** do flat-config eslinta web (`apps/web/eslint.config.mjs`):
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
   Reguły czytaj tak: `scope:web` może sięgać po siebie i `scope:shared`;
   `scope:shared` **nie** może importować z `scope:web` (jednokierunkowo).
   `type:*` wymusza kierunek warstw (app -> feature -> ui/util, util na dnie).

3. **Zweryfikuj, że reguła gryzie:** dodaj celowo import łamiący granice
   (np. z `scope:shared` do czegoś w `scope:web`), uruchom `pnpm lint`, potwierdź
   błąd, usuń import. Bez tego kroku nie wiadomo, czy reguła w ogóle działa.

4. **Zero-warnings:** projekt ma politykę zero-warnings, więc granice ustaw jako
   `error` od razu - inaczej ostrzeżenia i tak wywrócą `pnpm check`.

## Czego NIE robić teraz

Nie dodawaj pustego `libs/` ani reguły "na zapas" - bez realnej biblioteki
reguła nie ma czego pilnować, a `@nx/eslint-plugin` to kolejna dev-zależność do
utrzymania. Włączamy dokładnie wtedy, gdy pierwszy współdzielony kod tego
zażąda.
