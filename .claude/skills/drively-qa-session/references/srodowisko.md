# Start środowiska sesji QA

Czytane raz, na początku sesji. Kolejność jest wiążąca: sesja nie zaczyna
pracy, dopóki dowód z ostatniego kroku nie jest zielony.

## Linia webowa

```bash
node scripts/claude/dev-env.mjs diagnose            # BLOCKER kończy sesję
node scripts/claude/dev-env.mjs start --backend-only
pnpm nx run backend:migrate
podman compose --project-directory apps/backend -f apps/backend/docker-compose.yml \
  run --rm backend python manage.py seed_demo_data \
  --with-synthetic-school-data --with-synthetic-reviews
node scripts/claude/web-e2e.mjs --serve-only --port 3001
node scripts/claude/dev-env.mjs health              # oczekiwane HEALTH: OK
git rev-parse --short HEAD
```

Migracje wyłącznie w postaci `pnpm nx run backend:migrate`. Skrót
`pnpm nx migrate <projekt>` uruchamia własną komendę Nx do podbijania paczek,
kończy się zielonym `No updates were applied` i **nie stosuje ani jednej migracji
Django**. Sesja ruszyłaby wtedy na schemacie starszym niż kod. Pilnuje tego
`scripts/claude/validate-skills.mjs`, więc ta pułapka nie wróci po cichu.

Obie flagi seeda są potrzebne: bez `--with-synthetic-reviews` nie ma ani jednej
opinii, więc obszar S12 nie ma na czym stanąć.

**Zapisz `T0`**, czyli datę i godzinę seeda, do dziennika sesji. Cały seed jest
względem tej chwili, więc każda data w każdym przepisie i znalezisku jest
wyrażona jako `T0 + n dni`.

Dowód, że środowisko naprawdę wstało, a nie tylko odpowiada port:

```bash
DRIVELY_WEB_URL=http://127.0.0.1:3001 \
  pnpm exec playwright test e2e/logged-in-smoke.spec.ts --reporter=line
```

Playwright wprost, a nie `web-e2e.mjs --skip-build`: ten drugi postawiłby drugi
serwer na losowym porcie i po drodze nadpisałby katalog `standalone`, z którego
serwuje ten już działający.

Ten spec przechodzi przez `/logowanie` do `/strona-glowna`, więc jednocześnie
dowodzi hydratacji, żywego backendu, zaaplikowanych migracji i zaseedowanych
kont. Czerwony smoke to problem środowiska, nie produktu: sesja się nie zaczyna,
tylko raportuje blokadę.

## Linia mobilna

Sesja mobilna nie potrzebuje serwera webowego, potrzebuje emulatora i Metro:

```bash
"$LOCALAPPDATA/Android/Sdk/emulator/emulator.exe" -avd drively -no-snapshot-save -no-boot-anim &
cd apps/mobile && pnpm exec expo start
export MSYS_NO_PATHCONV=1
node scripts/claude/android-drive.mjs open "/"
node scripts/claude/android-drive.mjs texts        # dowód: ekran logowania
```

`cd apps/mobile` przed `pnpm exec` jest wiążące. `pnpm --dir apps/mobile exec`
ustawia rozdzielczość pakietów, ale nie katalog roboczy, więc Metro startuje z
korzeniem monorepo i odpowiada `UnableToResolveError: ./index` na każde żądanie
bundla. Pozostałe pułapki środowiska są wypisane w `docs/qa/README.md`, sekcja
„Mobile: różnice względem weba", i wchodzą do bramki F3.
