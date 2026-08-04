---
name: drively-qa-session
description: Poprowadź jedną sesję eksploracyjną przeciwko działającemu lokalnie produktowi, obszar po obszarze, gdzie jedynym wynikiem jest zapis w rejestrze pokrycia i ledgerze znalezisk, nigdy naprawa i nigdy pull request z kodem. Użyj, kiedy zadanie brzmi „poszukaj usterek, o których nikt nie zgłosił", „przejdź kolejny obszar z kolejki eksploracji" albo „sprawdź, czy produkt zachowuje się sensownie w nietypowej sytuacji".
allowed-tools: Read, Grep, Glob, Bash, PowerShell, Edit, Write, Agent(drively-scout), Agent(drively-browser-reviewer), mcp__playwright
---
# Drively: sesja QA eksploracyjnego

Metoda mieszka w [`docs/qa/README.md`](../../../docs/qa/README.md) i jest
obowiązkowa: dziesięć praw, filtr trzech zdań, drabina stanów, sześć bramek
falsyfikacji. Ten plik opisuje wyłącznie mechanikę jednej sesji.

## 0. Czego ta sesja nie robi

Nie naprawia kodu. Nie dopisuje wierszy do `docs/backlog/launch-2026.md`. Nie
zmienia testów. Znalezisko z naprawą w tym samym przebiegu jest bezwartościowe,
bo system pod testem przestaje być tym, który dał poprzednie obserwacje.

Nie używa `mcp__claude-in-chrome`. Ten serwer steruje prawdziwą przeglądarką
człowieka, z jego ciasteczkami i zalogowanymi kontami. Sesja QA używa wyłącznie
`mcp__playwright`, który chodzi w trybie `--isolated --headless`.

## 1. Warunki wstępne

Sesja nie startuje, dopóki wszystkie nie są spełnione:

- pętla wdrożeniowa stoi (`.claude/runtime/stop-loop` istnieje albo `gh pr list
  --state open --head 'claude/*'` jest puste i `main` jest czysty). Kod pod
  testem nie może się zmieniać w trakcie;
- jesteś na własnej gałęzi `claude/qa-<data>-<obszar>`. Hook checkpointu
  commituje po każdej edycji, więc sesja przerwana w połowie nie traci zapisu;
- `docs/qa/pokrycie.md` istnieje i ma choć jeden wiersz `[ ]`.

## 2. Wybór obszaru

Są dwa rejestry i sesja pracuje na jednym z nich:

- `docs/qa/pokrycie.md` — web, obszary `S1` do `S12`, sterowane Playwrightem;
- `docs/qa/pokrycie-mobile.md` — aplikacja mobilna, obszary `M1` do `M11`,
  sterowane `scripts/claude/android-drive.mjs` na emulatorze.

Platformę wskazuje człowiek albo zadanie. Bez wskazania bierz **mobilny**: dwa z
siedmiu punktów bramki G1 są mobilne i żadnego nie sprawdzono na urządzeniu.

W wybranym rejestrze bierz **pierwszy wiersz `[ ]`**, idąc od góry. Kolejność w
tych plikach jest rozstrzygnięta i nie wybiera się jej samodzielnie. Wiersz `[~]`
ma pierwszeństwo przed `[ ]`, jeśli poprzednia sesja skończyła się na budżecie.

Rejestr mobilny dokłada własne kryteria głębokości i własną listę artefaktów
środowiska. Przeczytaj je: metoda w `docs/qa/README.md` jest webowa w trzech
punktach (piksele przeglądarki, ścieżka klawiaturą, konsola).

## 3. Start środowiska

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

### Linia mobilna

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
bundla. Pozostałe pułapki środowiska są wypisane w `docs/qa/pokrycie-mobile.md`
i wchodzą do bramki F3.

## 4. Praca

Kolejność jest wiążąca (`docs/qa/README.md` §1):

0. **Weź niedokończone.** Wiersze `⬜` i `🔎` dla tego obszaru z
   `docs/qa/rejestr-narracji.md` idą pierwsze: koszt ich wymyślenia jest już
   zapłacony. Dopiero gdy się skończą, generujesz własne.
1. **Wygeneruj 25 do 30 narracji** dla obszaru z pięciu źródeł, zanim przeczytasz
   kod albo dokumentację tego obszaru. Każda przechodzi filtr trzech zdań.
   **Dopisz je do `docs/qa/rejestr-narracji.md` przed pierwszym testem**, ze
   statusem `⬜`.
2. **Testuj po jednej.** Stan buduj najtańszym poziomem drabiny, który wystarcza.
   Każdy zapis z poziomu 3 idzie najpierw do `.claude/runtime/qa/<sesja>/db-writes.log`,
   potem do bazy, a stan potwierdzasz przez produkt (reguła R3). Po teście
   zmieniasz w rejestrze **sam status**, nigdy treść narracji.
3. **Kandydat na znalezisko** dostaje tag prawa z O1 do O10, przechodzi kontrolę
   duplikatu w `znaleziska.md` (szukaj po objawie, nie po swoim sformułowaniu) i
   sześć bramek falsyfikacji. **F1 i F5 robisz sam**: F1 resetuje szkołę demo, na
   której stoją pozostałe narracje sesji, a F5 potrzebuje tokenu i powłoki. F2,
   F3, F4 i F6 zlecasz subagentowi, dając mu **wyłącznie kartę: przepis,
   obserwację i oczekiwanie**. Narracja i hipoteza zostają u Ciebie, inaczej
   próba obalenia jest skażona.
4. **Zapisuj natychmiast** po falsyfikacji, w trybie dopisywania. Utrata kontekstu
   nie może kosztować znaleziska.

Delegacja: `drively-scout` zwraca `plik:linia`, nigdy całe pliki.
`drively-browser-reviewer` odtwarza kroki i zwraca **czystą obserwację bez ocen**,
partiami po najwyżej osiem tras (ma limit tur). Zrzuty ekranu zostają w
`.claude/runtime/playwright/` i nie wracają do kontekstu głównego: w karcie jest
ścieżka, a dowód i tak musi być tekstowy.

## 5. Zapis

Cztery pliki, każdy o innej roli, nic w dwóch miejscach:

- `docs/qa/znaleziska.md`: pełne karty, dopisywane na końcu, numeracja ciągła;
- `docs/qa/rejestr-narracji.md`: treść narracji i jej status. Realna miara
  pokrycia i jedyne, co ratuje następną sesję przed powtórzeniem tej;
- `docs/qa/pokrycie.md`: sam status obszaru, głębokość wg kryteriów z §8 metody,
  oraz nagłówek z licznikiem i następnym obszarem;
- `docs/qa/sesje/<data>-<obszar>.md`: cienki raport, czyli co objęte, jakim
  kontem, na jakim commicie, `T0`, `zgłoszone / potwierdzone` oraz **czego nie
  zdążyłem**.

Nowa świadoma nieobecność, odkryta w trakcie, idzie do `docs/qa/poza-zakresem.md`
razem ze źródłem decyzji. Bez źródła nie wchodzi.

## 6. Koniec

```bash
mcp__playwright: browser_close
git diff --name-only main...HEAD     # MUSI zwrócić wyłącznie docs/qa/**
node scripts/claude/required-checks.mjs --base main
git add docs/qa && git commit -m "docs(qa): exploratory session on <area>"
git push -u origin claude/qa-<data>-<obszar>
node scripts/claude/check-pr-content.mjs --base main --body-file <plik>
gh pr create --base main --head claude/qa-<data>-<obszar> --body-file <plik>
node scripts/claude/dev-env.mjs stop
node scripts/claude/dev-env.mjs status               # dowód: 3001 closed
```

`git diff --name-only` to jedyny twardy dowód, że sesja niczego nie naprawiła.
Hook checkpointu robi `git add -A`, więc przypadkowe dotknięcie kodu weszłoby do
commita po cichu. Body PR-a po polsku, bez metadanych slice'a: sesja nie realizuje
wiersza kolejki, więc `check-pr-content.mjs` klasyfikuje ją jako PR infrastruktury.

## Guardrails

- Nigdy nie kasuj bazy. Reset wyłącznie przez `--reset-demo-school-data`.
  `seed_demo_data` wymaga zaimportowanego katalogu pytań, którego nie ma w repo.
- Nigdy nie drukuj z `manage.py shell` zawartości `os.environ`, `settings` ani
  niczego, co pochodzi z `.env`. Grant na `shell -c` omija `deny Read(**/.env)`,
  więc to jest reguła jawna, a nie założenie.
- Pisz wyłącznie w obrębie szkół demo. Wyjście poza nie zatruwa dane, na których
  stoi cały katalog `e2e/`.
- Przy wątpliwości klasa to `PYTANIE`, nie `BŁĄD`. Właściciel odpowiada po
  powrocie i dopiero wtedy część pytań staje się znaleziskami.
- Sesja kończy się na budżecie narracji, nie na wyczerpaniu obszaru. Falsyfikacji
  nie skraca się nigdy.
