# Report and finding format

The report is for the owner, so it is Polish, like `docs/audits/uwagi-wlasciciela.md`.
It is written to `docs/audits/<RRRR-MM-DD>-audyt-ux-<zakres>.md` only in the
synthesis phase; during the run everything stays under
`.claude/runtime/ux-audit/<run>/`.

## Writing rules

- One problem per finding. The title states the problem, not the fix.
- Quote screen text exactly, with its diacritics, in Polish quotation marks.
- No long dashes anywhere (`validate-no-em-dash.mjs` fails the PR): use a comma,
  a colon, parentheses or a new sentence.
- Never write the demo password. Name the constant.
- The key is stable across runs: `page:<route pattern>[#tab]|<aspect slug>|<slug>`
  or `overlay:<component file under apps/web/src>|<aspect slug>|<slug>`, where the
  last slug is two to four English kebab words naming the element
  (`assign-or-propose`). Personas are never part of the key.
- IDs are `UX-<RRRRMMDD>-<NN>`, numbered in report order: area by `DESIGN.md` §12,
  then severity.
- `P3` findings go only into the table at the end, one line each.
- Every link has the click path next to it: uuids change with every reseed.

## Report skeleton

```markdown
# Audyt UX: <zakres>, <RRRR-MM-DD>

- Commit `<sha>`, seed z <znacznik>, build produkcyjny z flagami pilota
- Zakres: <pilot | pełny | obszary | persony>; porcje: <n>; persony: <lista>
- Przebieg `<run>`: pakiety, surowe wyniki i zrzuty leżą lokalnie w
  `.claude/runtime/ux-audit/<run>/` i `.claude/runtime/playwright/mcp-output/`

## Jak zobaczyć znaleziska samemu

1. Backend: `node scripts/claude/dev-env.mjs start --backend-only`, potem
   `node scripts/claude/dev-env.mjs health`.
2. Dane (lokalna baza), dwie komendy po kolei:
   `podman compose --project-directory apps/backend -f apps/backend/docker-compose.yml run --rm backend python manage.py seed_demo_data --reset-demo-school-data`
   `podman compose --project-directory apps/backend -f apps/backend/docker-compose.yml run --rm backend python manage.py seed_demo_data --with-synthetic-school-data --with-synthetic-reviews`
3. Web: `node scripts/claude/web-e2e.mjs --serve-only --port 3001`, adres
   http://localhost:3001 (nie 127.0.0.1, bo strona się wtedy nie uruchamia).
4. Konta: klucz persony + `@` + domena demo; hasło to stała `DEMO_PASSWORD`
   w `apps/backend/apps/common/demo_seed/constants.py`.

Linki z identyfikatorem działają tylko dla seeda z nagłówka. Po nowym seedzie
idź ścieżką kliknięć z kroków.

## Podsumowanie

| Waga | Usterka | Niejasność | Decyzja właściciela |
|---|---|---|---|
| P0 | | | |
| P1 | | | |
| P2 | | | |

Najważniejsze (do 10): `UX-...` tytuł, `UX-...` tytuł

| Aspekt | Znaleziska |
|---|---|

## Pokrycie

| Obszar | Widoki (odwiedzone/plan) | Nakładki (otwarte/plan) | Persony | Nieosiągnięte i powód |
|---|---|---|---|---|

## Znaleziska

### <obszar>

<znaleziska w formacie niżej>

## Wzorce przekrojowe

- <wzorzec>: `UX-...`, `UX-...`; wspólna przyczyna; jedna zmiana, która zamyka wszystkie

## Słownik pojęć

| Pojęcie | Warianty spotkane w UI | Gdzie |
|---|---|---|

## Do rozstrzygnięcia przez właściciela

- `UX-...`: pytanie; wariant A i jego koszt; wariant B i jego koszt

## Drobne (P3)

| ID | Widok | Co | Propozycja |
|---|---|---|---|

## Porównanie z poprzednim audytem

- Nowe: ...
- Nadal obecne: ...
- Zniknęły: ...

## Ograniczenia audytu

- <czego nie sprawdzono i dlaczego: flagi, dane seeda, tylko web, nieosiągnięte przekazania>

## Ocena właściciela

Przy każdym ID wpisz „trafne”, „fałszywe” albo „gust”. Oceny „fałszywe” i
„gust” trafiają do listy znanych fałszywych alarmów przed kolejnym przebiegiem.
```

## Finding

```markdown
#### UX-<RRRRMMDD>-<NN> <tytuł: jedno zdanie o problemie>

- **Typ:** Usterka | Niejasność | Decyzja właściciela
- **Aspekt:** <nazwa>
- **Waga:** P0 | P1 | P2
- **Pewność:** potwierdzone przez sceptyka | potwierdzone i odtworzone z samych kroków
- **Persony:** `<klucz>`, `<klucz>`
- **Widok:** <nazwa widoku>, `<wzorzec trasy>`, dialog „<tytuł>” (jeśli dotyczy)
- **Klucz:** `<klucz stabilny>`

**Co widać.** <obserwacja, z dokładnym cytatem tekstu z ekranu>. Zrzut: `<plik>.png`.

**Dlaczego to problem.** <kto, w jakim zadaniu, jaki skutek>. Podstawa:
<PRODUCT.md §n, DESIGN.md §n albo docs/features/<plik>.md, sekcja>.

**Propozycja.** <konkretna zmiana w UI albo w zachowaniu>. Wariant B: <jeśli
istnieje realna alternatywa>.

**Jak zobaczyć samemu.**
1. Zaloguj się jako `<klucz>` (sekcja „Jak zobaczyć znaleziska samemu”).
2. Otwórz http://localhost:3001<adres bez identyfikatora>.
3. <kliknięcie z nazwą rekordu, np. wiersz kursanta „<imię i nazwisko>”>.
4. <co zobaczysz>.

Link dla seeda <znacznik>: http://localhost:3001/<pełny adres>

**Kryterium akceptacji.** <jedno sprawdzalne zdanie>.
```
