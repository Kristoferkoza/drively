# ADR: Kierunek wizualny Drively, „Tablica”

Data: 2026-07-22. Status: przyjęte, **częściowo nadpisane 2026-07-27**.
Backlog: `L26-DS-01`.

> **Nadpisane w dwóch punktach.** Poświata akcentu została wycofana: marker
> jaśnieje w motywie ciemnym, ale nie świeci, tokenu `--accent-glow` nie ma
> w kodzie i pilnuje tego test `identity-signature.test.ts`. Promień
> powierzchni sekcji to 16 px, nie 4 px (właściciel odrzucił 4 px w audycie
> Fazy 7, uwaga 2). Obowiązuje `DESIGN.md` §5. Reszta dokumentu stoi.

## Kontekst

Właściciel zgłosił, że style komponentów są **bardzo generyczne**, przy dwóch
twardych ograniczeniach (2026-07-16, potwierdzone 2026-07-22): niebieski zostaje
kolorem głównym, oba motywy zostają, **to nie jest redesign**, strona „nie
wygląda źle”.

Rozpoznanie z tamtej sesji wykluczyło najbardziej naturalną hipotezę.
System tokenów istnieje i jest dobry: Tailwind v4,
pełna paleta OKLCH, kompletne light i dark, trzy kroje, 37 prymitywów, parytet
hexów z mobile. Generyczność bierze się stąd, że `DESIGN.md` §5 składał się
niemal wyłącznie z zakazów, definiował jakość, nie tożsamość.

Audyt ekranu referencyjnego (karta kursanta,
`/szkoly/[uuid]/kursanci/[courseuuid]`) pokazał konkretny mechanizm, przez który
ta luka staje się widoczna:

**ten sam kontener `rounded-xl border shadow-sm` jest powtórzony na trzech
poziomach zagnieżdżenia**, karta sekcji, kafel pola wewnątrz niej i karta
wewnątrz karty wyglądają identycznie. Skoro każdy poziom wygląda tak samo, żaden
nie jest ważniejszy od pozostałych, a hierarchię trzeba odtwarzać z treści.
To jest źródło wrażenia „dowolny panel SaaS”, nie paleta i nie brak ozdobników.

## Rozważane warianty

Trzy warianty na jednym ekranie referencyjnym, te same dane, ten sam
`--blue-600`, oba motywy. Różniły się **głosem**, nie paletą. Prototypy powstały
jako warstwa `data-voice` nad istniejącymi tokenami, żeby porównać je w jednym
buildzie; nie były kodem produkcyjnym i zostały usunięte po decyzji.

### A, „Tablica” (wybrany)

Znaczenie niosą **krawędź i kształt**, nie wypełnienie i cień. Pudełko jest
jedno na poziom; wewnątrz pracują linie, wersaliki i kwadratowy marker.

### B, „Kokpit” (odrzucony)

Liczba jest bohaterem; hierarchię niesie wyłącznie skala typografii i stopień
powierzchni, ramki wewnętrzne znikają całkiem. Wartość rośnie do 26 px Archivo,
podpis schodzi do 10 px wersalików.

**Powód odrzucenia:** czytelny i spokojny, ale „duża wartość + mały podpis nad
nią” to najczęstszy domyślny wygląd dashboardu. Wariant rozwiązywał problem
hierarchii, nie rozwiązując problemu rozpoznawalności, generyczność wracała inną
drogą.

### C, „Trasa” (odrzucony)

Kurs jest sekwencją etapów i to sekwencja organizuje ekran: pionowa oś z
kwadratowymi markerami-przystankami. Najmocniej trafiał w domenę, bo postęp kursu
jest centralnym przeżyciem kursanta.

**Powód odrzucenia:** oś wymaga przebudowy struktury ekranów, a nie tylko
warstwy stylów, prototyp oddał ten kierunek najwyżej w połowie i nie dało się go
uczciwie ocenić bez kosztu, którego to zadanie nie miało ponieść. Teza pozostaje
wartościowa i wraca w `L26-DS-03` jako traktowanie postępu kursu.

## Decyzja

Kierunkiem Drively jest **„Tablica”**. Wybór właściciela z 2026-07-22, bez
zastrzeżeń do przedstawionego prototypu.

Przesłanka nie jest estetyczna. Tablica **„L”** to niebieski kwadrat 30×30 cm z
białą literą, montowany obowiązkowo na dachu pojazdu szkoleniowego i
**podświetlany** przy słabej widoczności. Każde auto OSK w Polsce fizycznie nosi
ten znak. To daje cztery cechy, które przekładamy na interfejs:

| Cecha tablicy                    | Przełożenie na UI                                                                                                       |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| kwadrat, nie owal                | promień maleje w głąb: powierzchnia sekcji 16 px, wnętrze 8 px, wiersz i komórka bez promienia (skorygowane 2026-07-27) |
| kontrast biało-niebieski         | marker `--primary` na krawędzi, nie wypełnienie tła                                                                     |
| **świeci w ciemności**           | w motywie ciemnym marker jaśnieje, nie przygasa (poświata wycofana 2026-07-27)                                          |
| jest na dachu, widoczna z daleka | znak jest na krawędzi sekcji, w stałym miejscu, a nie rozproszony po ekranie                                            |

Konsekwencje dla warstwy wizualnej:

1. **Jeden kontener na poziom.** Karta w karcie przestaje być kartą: zostaje
   linia i oddech. Zagnieżdżone pudełko to defekt, nie wariant stylu.
2. **Marker sekcji.** Pionowy pasek `--primary` na lewej krawędzi karty
   najwyższego poziomu. W dark: `oklch(0.68 0.145 254.4)`, bez poświaty
   (wycofana 2026-07-27).
3. **Etykieta pola mówi wersalikami.** Archivo, ~10 px, `letter-spacing: 0.11em`,
   kolor `--muted-foreground`. Nazwa obiektu (imię kursanta, tytuł sekcji)
   **zostaje bohaterem** i wersalików nie dostaje, wersaliki są dla etykiet, nie
   dla treści.
4. **Cyfry są tabelaryczne.** Kwoty, godziny i liczniki skanuje się w kolumnie.
5. **Cień nie buduje hierarchii.** Robi to krawędź, marker i odstęp.

## Skutki

- Zmiana wchodzi przez **prymitywy** (`components/ui/card.tsx`, `badge.tsx`) i
  tokeny, nie przez przemalowanie ekranów, inaczej panel budowany później jej
  nie odziedziczy.
- `DESIGN.md` §5 dostaje **regułę pozytywną** („Drively wygląda tak: …”) w
  miejsce świadomej luki. Zakazy zostają.
- `L26-DS-02` (typografia) i `L26-DS-03` (motyw sygnaturowy) mają teraz punkt
  odniesienia: rolę Archivo definiuje punkt 3, a `SignTile` jest gotowym nośnikiem
  kwadratu i podświetlenia.
- Nie zmienia się: `--blue-600`, żaden token palety, żaden layout tras.

## Dowód

![Wariant „Tablica”, motyw jasny](assets/2026-07-22-kierunek-tablica-light.png)

![Wariant „Tablica”, motyw ciemny](assets/2026-07-22-kierunek-tablica-dark.png)
