---
name: drively-qa-session
description: Poprowadź jedną sesję audytową przeciwko działającemu lokalnie produktowi albo żywemu kodowi, obszar po obszarze, w jednej domenie (funkcjonalnej, design, prawnej, bezpieczeństwa, wydajności, jakości kodu i innych z docs/qa/README.md), gdzie jedynym wynikiem jest zapis w rejestrze pokrycia i ledgerze znalezisk, nigdy naprawa i nigdy pull request z kodem. Użyj, kiedy zadanie brzmi „poszukaj usterek, o których nikt nie zgłosił", „przejdź kolejny obszar z kolejki audytowej" albo „sprawdź zgodność w domenie X".
allowed-tools: Read, Grep, Glob, Bash, PowerShell, Edit, Write, Agent(drively-scout), Agent(drively-browser-reviewer), mcp__playwright
---
# Drively: sesja QA eksploracyjnego

Metoda mieszka w [`docs/qa/README.md`](../../../docs/qa/README.md) i jest
obowiązkowa: dziesięć praw, filtr trzech zdań, drabina stanów, sześć bramek
falsyfikacji. Ten plik opisuje wyłącznie mechanikę jednej sesji.

## 0. Czego ta sesja nie robi

Nie naprawia kodu. Nie zmienia testów. Znalezisko z naprawą w tym samym
przebiegu jest bezwartościowe, bo system pod testem przestaje być tym, który
dał poprzednie obserwacje. W `docs/backlog/launch-2026.md` sesja zmienia
najwyżej **jeden wiersz**, i tylko wtedy, gdy jedno znalezisko awansuje do
kolejki (§6). Awans jest wyjątkiem, nie krokiem każdej sesji.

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

`<obszar>` w nazwie gałęzi to zeslugowana etykieta z kolumny `Obszar`: małe
litery, diakrytyka sprowadzona do gołej litery łacińskiej (`ł`→`l`, `ą`→`a`),
każdy ciąg pozostałych znaków spoza `a-z0-9` zwinięty do jednego łącznika,
łączniki z początku i końca obcięte. „A. Biuro prowadzi kursanta" daje
`a-biuro-prowadzi-kursanta`, „Cały zakres domeny (prawo)" daje
`caly-zakres-domeny-prawo`.

## 1a. Domena

Jak metoda się dopasowuje do domeny inne niż `funkcjonalne-web`/`-mobile`
(`design`, badawczo-adwersaryjne, progowe): przeczytaj
[`references/domeny.md`](references/domeny.md) przed §2. Cztery klasy (§4),
próg dowodu i falsyfikacja (§6) obowiązują bez zmian we wszystkich domenach.

## 2. Wybór obszaru

Jeden rejestr, `docs/qa/pokrycie.md`, kolumna `Domena` rozdziela platformy:

- `funkcjonalne-web`: obszary `S1` do `S12`, sterowane Playwrightem;
- `funkcjonalne-mobile`: obszary `M1` do `M12`, sterowane
  `scripts/claude/android-drive.mjs` na emulatorze.

Platformę wskazuje człowiek albo zadanie. Bez wskazania bierz **mobilny**: dwa z
siedmiu punktów bramki G1 są mobilne i żadnego nie sprawdzono na urządzeniu.

W wybranej domenie bierz **pierwszy wiersz `[ ]`**, idąc od góry. Kolejność w
rejestrze jest rozstrzygnięta i nie wybiera się jej samodzielnie. Wiersz `[~]`
ma pierwszeństwo przed `[ ]`, jeśli poprzednia sesja skończyła się na budżecie.

Ta sekcja rządzi wyłącznie sesją prowadzoną przez człowieka, bez wskazanego
obszaru. Kiedy obszar podaje `drively-qa-next` (sesja bez człowieka), jego
wybór jest wiążący i logika „pierwszy wiersz `[ ]`" nie ma tu zastosowania:
tamten skill pyta rejestr sam, przez `audit-coverage.mjs --next`.

Domena `funkcjonalne-mobile` dokłada własne kryteria głębokości i własną listę
artefaktów środowiska. Przeczytaj je w `docs/qa/README.md`, sekcja „Mobile:
różnice względem weba": metoda jest webowa w trzech punktach (piksele
przeglądarki, ścieżka klawiaturą, konsola).

## 3. Start środowiska

Komendy obu linii, webowej i mobilnej, plus ich pułapki:
[`references/srodowisko.md`](references/srodowisko.md). Praca nie zaczyna się,
dopóki dowód stamtąd nie jest zielony (`HEALTH: OK` plus smoke na webie, ekran
logowania odczytany `android-drive.mjs` na mobile); czerwony dowód to blokada
środowiska, nie znalezisko o produkcie. Domeny bez żywego produktu (`prawo`,
`higiena-zaleznosci`, `dokumentacja-kodu`) pomijają tę sekcję w całości.
**Zapisz `T0`**, datę i godzinę seeda: każda data w przepisie i w znalezisku
jest wyrażona jako `T0 + n dni`, nigdy bezwzględnie.

## 4. Praca

Kolejność jest wiążąca (`docs/qa/README.md` §1). Od 2026-08-19 sesja pisze
wyłącznie do swojego pliku `docs/qa/sesje/<data>-<domena>-<obszar>.md`
(format: `docs/qa/README.md`, sekcja „Format pliku sesji"); żaden z poniższych
punktów nie dopisuje już bezpośrednio do `rejestr-narracji.md` ani
`znaleziska.md`.

0. **Weź niedokończone.** Wiersze `⬜` i `🔎` dla tego obszaru z
   `docs/qa/rejestr-narracji.md` **i** z każdego jeszcze nieskonsolidowanego
   `docs/qa/sesje/*-<domena>-<obszar-slug>.md` (brak nagłówka
   `**Konsolidacja:**` wypełnionego datą) idą pierwsze: koszt ich wymyślenia
   jest już zapłacony. Skopiuj ich treść do sekcji „Wpisy rejestru narracji"
   własnego pliku, zachowując tekst dosłownie; numerację `N…` kontynuuj lokalnie
   od tego pliku. Dopiero gdy się skończą, generujesz własne.
1. **Wygeneruj 25 do 30 narracji** dla obszaru z pięciu źródeł, zanim przeczytasz
   kod albo dokumentację tego obszaru. Każda przechodzi filtr trzech zdań.
   **Dopisz je do sekcji „Wpisy rejestru narracji" własnego pliku sesji przed
   pierwszym testem**, ze statusem `⬜`.
2. **Testuj po jednej.** Stan buduj najtańszym poziomem drabiny, który wystarcza.
   Każdy zapis z poziomu 3 idzie najpierw do `.claude/runtime/qa/<sesja>/db-writes.log`,
   potem do bazy, a stan potwierdzasz przez produkt (reguła R3). Po teście
   zmieniasz we własnym pliku sesji **sam status**, nigdy treść narracji.
3. **Kandydat na znalezisko** dostaje tag prawa z O1 do O10, przechodzi kontrolę
   duplikatu w `znaleziska.md` **oraz w każdym nieskonsolidowanym pliku sesji tej
   domeny** (szukaj po objawie, nie po swoim sformułowaniu) i sześć bramek
   falsyfikacji. **F1 i F5 robisz sam**: F1 resetuje szkołę demo, na
   której stoją pozostałe narracje sesji, a F5 potrzebuje tokenu i powłoki. F2,
   F3, F4 i F6 zlecasz subagentowi, dając mu **wyłącznie kartę: przepis,
   obserwację i oczekiwanie**. Narracja i hipoteza zostają u Ciebie, inaczej
   próba obalenia jest skażona.
4. **Zapisuj natychmiast** po falsyfikacji, w trybie dopisywania do sekcji
   „Karty znalezisk" własnego pliku sesji, z **tymczasowym** ID
   (`QA-<PREFIKS>-#1`, `#2`, …, rosnące lokalnie w tym pliku; konsolidacja
   przydzieli prawdziwy numer). Utrata kontekstu nie może kosztować znaleziska.

Delegacja: `drively-scout` zwraca `plik:linia`, nigdy całe pliki.
`drively-browser-reviewer` odtwarza kroki i zwraca **czystą obserwację bez ocen**,
partiami po najwyżej osiem tras (ma limit tur). Zrzuty ekranu zostają w
`.claude/runtime/playwright/` i nie wracają do kontekstu głównego: w karcie jest
ścieżka, a dowód i tak musi być tekstowy.

## 5. Zapis

Jeden plik, który ta sesja edytuje: `docs/qa/sesje/<data>-<domena>-<obszar>.md`,
w formacie ze `docs/qa/README.md`, sekcja „Format pliku sesji". Wszystko, co
wcześniej szło do czterech osobnych plików, idzie teraz do sekcji tego jednego:
karty znalezisk (ID tymczasowe), wpisy rejestru narracji i ich status, delta
wiersza pokrycia (nowa głębokość, `Ostatnio sprawdzone` na bieżący commit i
dzisiejszą datę), nowe świadome nieobecności w formacie `poza-zakresem.md`, i
cienki raport (co objęte, jakim kontem, `T0`, zgłoszone/przetrwało, czego nie
zdążyłem). `docs/qa/znaleziska.md`, `rejestr-narracji.md`, `pokrycie.md` i
`poza-zakresem.md` zostają nietknięte: rozdziela do nich treść wyłącznie
konsolidacja (`drively-qa-consolidate`), nigdy ta sesja.

## 6. Koniec

```bash
mcp__playwright: browser_close
git diff --name-only origin/main...HEAD   # dokładnie jeden plik sesji + najwyżej 1 wiersz kolejki
node scripts/claude/required-checks.mjs --base main
git add docs/qa/sesje                     # przy awansie także docs/backlog/launch-2026.md
git commit -m "docs(qa): exploratory session on <area>"
git push -u origin claude/qa-<data>-<obszar>
node scripts/claude/check-pr-content.mjs --base main --body-file <plik>
gh pr create --base main --head claude/qa-<data>-<obszar> --body-file <plik>
node scripts/claude/dev-env.mjs stop
node scripts/claude/dev-env.mjs status               # dowód: 3001 closed
```

Diff to jedyny twardy dowód, że sesja niczego nie naprawiła i nie zbiła się z
inną równoległą sesją. Dozwolony jest dokładnie ten sesji własny plik
`docs/qa/sesje/<data>-<domena>-<obszar>.md` oraz, przy awansie znaleziska,
**jeden zmieniony wiersz** `docs/backlog/launch-2026.md`. Nic więcej, w
szczególności żaden inny plik pod `docs/qa/`: hook checkpointu robi
`git add -A`, więc przypadkowe dotknięcie kodu albo cudzego pliku sesji
weszłoby do commita po cichu. Ten sam, węższy zakres sprawdza maszynowo
`scripts/claude/check-audit-pr-scope.mjs`, uruchamiany przez `drively-qa-next`
już po wypchnięciu gałęzi. Baza to `origin/main`, nie lokalny `main`, bo w
worktree lokalny `main` bywa zastany. Body PR-a po polsku, bez metadanych
slice'a: sesja nie realizuje wiersza kolejki, więc `check-pr-content.mjs`
klasyfikuje ją jako PR infrastruktury.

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
