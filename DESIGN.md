# Drively, zasady produktu i interfejsu

**Stan:** obowiązujący kontekst projektowy

**Ostatnia aktualizacja:** 2026-12-24

Ten dokument prowadzi audyty i implementację UI na webie i mobile. Uzupełnia
`PRODUCT.md`; nie zastępuje tokenów ani reguł technicznych opisanych w
`apps/web/CLAUDE.md` i `apps/mobile/CLAUDE.md`.

## 1. Cel doświadczenia

Drively ma redukować niepewność i liczbę telefonów pomiędzy kursantem, szkołą i
instruktorem. Interfejs powinien być:

- zadaniowy, zaczyna od „co użytkownik ma zrobić”, nie od listy modułów;
- spokojny i czytelny, wysoka gęstość informacji bez wizualnego chaosu;
- wiarygodny, źródło, data aktualizacji, status i odpowiedzialność są jawne;
- mobilny w częstych czynnościach, kursant i instruktor nie potrzebują laptopa;
- bezpieczny, destrukcyjne, finansowe i formalne akcje są jednoznaczne;
- dostępny, klawiatura, screen reader, powiększenie i reduced motion są częścią
  definicji gotowości.

## 2. Hierarchia informacji

Na każdym ekranie użytkownik powinien rozpoznać kolejno:

1. gdzie jest i jakiego kursu/szkoły dotyczy ekran;
2. jaki jest bieżący stan;
3. co wymaga reakcji teraz;
4. jaka jest główna bezpieczna akcja;
5. gdzie znaleźć szczegóły i historię.

Nie pokazujemy dashboardu z wieloma równorzędnymi kartami, jeśli jedna sprawa
blokuje dalszy proces. Alert operacyjny i następny krok wyprzedzają statystyki.

## 3. Główne doświadczenia

### Osoba zapisywana na kurs

Kurs sprzedaje szkoła poza Drively, więc pierwszym ekranem kursanta nie jest wynik
wyszukiwania, tylko zaproszenie do konta założonego przez biuro. Kolejność:
zaproszenie, ustawienie hasła, co szkoła już o mnie wie, czego jeszcze ode mnie
potrzebuje, następny krok.

- Kursant widzi uzgodniony harmonogram wpłat i kwoty przyjęte przez szkołę poza
  systemem, a nie „Brak płatności".
- Konto założone przez szkołę nie kończy się ślepym ekranem logowania bez drogi
  do hasła.
- Brak danych, których szkoła jeszcze nie wprowadziła, jest nazwany, a nie
  pokazany jak zero.

Ścieżka zakupowa, od miasta przez wyniki i checkout do statusu płatności, należy do
modułu wyłączonego domyślnie, patrz `PRODUCT.md` §13.

### Kursant

Home jest feedem „Co teraz?”, łączącym formalności, płatności, dokumenty, jazdy,
teorię i egzamin. Zakładki pozostają, ale nie zmuszają użytkownika do samodzielnego
odkrywania zależności.

### Instruktor

Home odpowiada na trzy pytania: co mam dzisiaj, co wymaga domknięcia i co się
zmieniło. Szczegół lekcji umożliwia wykonanie najczęstszych akcji bez powrotu do
listy.

### Sekretariat

Pierwszym ekranem pracy jest skrzynka spraw. Tabele i kalendarz służą do pracy
masowej, a karta kursanta pokazuje pełen kontekst pojedynczej sprawy.

### Właściciel

Dashboard pokazuje tylko metryki prowadzące do działania. Każdy wykres ma
definicję, zakres dat, porównanie i tabelaryczny odpowiednik lub drill-down.

## 4. Responsywność i parytet platform

- Web optymalizuje pracę biura: tabele, multi-select, bulk actions i szeroki
  kalendarz.
- Mobile optymalizuje częste, krótkie akcje: booking, status, dokument, podpis,
  wiadomość i powiadomienie.
- Zachowujemy tę samą terminologię, kolejność stanu i rezultat, ale nie kopiujemy
  desktopowego layoutu do React Native.
- Rzadkie ustawienia administracyjne mogą otwierać bezpieczny responsywny web,
  jeśli natywny ekran nie jest częścią aktualnej bramki wydania.
- Touch target ma minimum 44×44 px. Krytyczna akcja nie może zależeć od hover.

## 5. System wizualny

### Tożsamość, „Tablica”

**Drively wygląda tak: znaczenie niosą krawędź i kształt, nie wypełnienie i
cień.** Przesłanką jest tablica „L", niebieski kwadrat z białą literą, montowany
na dachu auta szkoleniowego i podświetlany po zmroku. To oznakowanie branży, nie
wybór estetyczny, więc interfejs bierze z niego cztery rzeczy:

1. **Jeden kontener na poziom.** Karta w karcie przestaje być kartą, zostaje
   linia i oddech. Powtórzenie tego samego `rounded-xl border shadow` na kolejnym
   poziomie zagnieżdżenia jest defektem, nie wariantem stylu: skoro każdy poziom
   wygląda tak samo, żaden nie jest ważniejszy.
2. **Marker sekcji.** Pionowy pasek `--primary` na lewej krawędzi karty
   najwyższego poziomu, stałe miejsce, jak znak na dachu. **W motywie ciemnym
   marker jaśnieje, ale nie świeci**: poświata wokół akcentu została usunięta
   decyzją właściciela z 2026-07-27, bo czytała się jako efekt dla efektu i
   psuła spokój narzędzia pracy. Ciemne tło wymaga wyższej jasności, nie blasku.
   W kodzie: prop `marker` prymitywu `Card` (token `--marker`), jedna karta na
   widok, ta, która nazywa obiekt ekranu.
3. **Etykieta mówi wersalikami, treść nie.** Etykieta pola: Archivo, ~10 px,
   rozstrzelona, `--muted-foreground`. Nazwa obiektu, imię kursanta, tytuł
   sekcji, zostaje bohaterem i wersalików nie dostaje.
4. **Cyfry są tabelaryczne.** Kwoty, godziny i liczniki skanuje się w kolumnie,
   a nie czyta.

Kierunek wchodzi przez prymitywy i tokeny, nigdy przez przemalowanie pojedynczego
ekranu, inaczej nie odziedziczy go widok dopisany jutro. Uzasadnienie, odrzucone
warianty i dowód: [`docs/decisions/2026-07-22-kierunek-wizualny.md`](docs/decisions/2026-07-22-kierunek-wizualny.md).

Reguły poniżej są niemal wyłącznie **zakazami** i mają zostać, chronią przed
slopem. Powyższe zdanie pozytywne ich nie znosi: żaden punkt tożsamości nie jest
licencją na hover lift, blur ani gradient jako sposób budowania hierarchii.

### Język ruchu

Ruch ma cztery jawne role i żadnych innych: **wejście** (pojawienie się
warstwy, dialog, sheet, sekcja landingu), **zmiana stanu** (przejścia koloru
i obrysu na interakcjach), **potwierdzenie** (toast po akcji), **błąd**
(nośnikiem jest kolor i tekst, nigdy sama animacja). Zasady:

- Żadna informacja nie istnieje wyłącznie w ruchu; usunięcie animacji nie
  odbiera znaczenia (spinner pod reduced-motion zostaje statycznym glifem,
  a stan ładowania nazywa tekst).
- Ruch nie opóźnia akcji użytkownika, animacja nie blokuje kliknięcia ani
  nawigacji.
- `prefers-reduced-motion` oznacza **pełne wyłączenie** ruchu, nie jego
  skrócenie. Na web egzekwuje to globalna reguła w `globals.css` (zeruje
  animacje i przejścia, również te z tw-animate-css); na mobile jedyny ruch
  to natywne przejścia nawigatora, które respektują ustawienie systemowe,
  każda przyszła animacja Reanimated przechodzi przez skill
  `drively-mobile-animation` z obowiązkiem reduced-motion.

Twarde ograniczenia (decyzja właściciela 2026-07-16, potwierdzona 2026-07-22):
niebieski zostaje kolorem głównym, oba motywy zostają, to **nie jest** redesign.
Stan faktyczny tokenów jest w plikach wymienionych niżej, a makiety, od których
system się zaczął, w [`docs/design/`](docs/design/system.html).

### Strony publiczne, „jedna lekcja”

Landing, strona dla szkół i egzamin próbny nie są panelem i nie są też broszurą o
funkcjach. Opowiadają **jedną jazdę**: auto z tablicą „L” podjeżdża do krawężnika,
wpis z lekcji pojawia się u instruktora, kursanta i w biurze, a na końcu to samo auto
parkuje.

- **Ruch coś tłumaczy.** Scena ma odpowiadać na pytanie (kto widzi wpis, czego nie
  widać zza ciężarówki, jak zmieścić się w luce), a jej stan wynika z położenia
  przewijania, więc link z menu prowadzi do gotowego widoku.
- **Droga ma własne tokeny**: `--road`, `--road-line`, `--pavement`, `--kerb`. Nie
  wchodzą do panelu.
- **Geometria jest policzona, nie narysowana na oko.** Tor auta i pole widzenia
  liczą `lib/lesson.ts`, `lib/relay.ts` i `lib/parking.ts`, a test pilnuje, że auto
  nie dotyka innych aut ani krawężnika.
- **Ekrany pokazują prawdziwy produkt** i dane z seeda. Bez opinii, liczb klientów i
  obietnic, bo projekt nie ma klientów.
- Przy `prefers-reduced-motion` każda scena stoi w stanie końcowym i nic nie znika.
- Nie używamy siatki jednakowych kart z ikonami, etykiet wersalikami nad każdym
  nagłówkiem, gradientów ani sekcji „dlaczego my”.

### Źródła tokenów

- Web: `apps/web/src/app/globals.css` i komponenty `apps/web/src/components/ui`.
- Mobile: `apps/mobile/src/theme/tokens.json`, `tailwind.config.js` i prymitywy
  `apps/mobile/src/components/ui`.

Nie wprowadzamy lokalnych kolorów, promieni, fontów i cieni bez potrzeby domenowej.
Jeśli token musi powstać, aktualizujemy jego źródło i dokumentujemy semantykę.

### Typografia

- Role krojów (te same nazwy w `apps/web/src/app/globals.css` i
  `apps/mobile/src/theme/tokens.json`): `heading` (Archivo) niesie tytuły
  stron, kart i dialogów oraz etykiety wersalikami, rola `text-label`
  (~10 px, rozstrzelenie 0.11em, wersaliki, zwykle `--muted-foreground`);
  `body` (Manrope, wagi wyłącznie 400/700) niesie całą resztę. Roboto istnieje
  tylko na przyciskach brandowanych social.
- Nagłówek opisuje rezultat lub obiekt, nie nazwę techniczną modułu.
- Tekst pomocniczy nie może zastępować widocznej etykiety pola.
- Liczby finansowe, godziny i statusy muszą być łatwe do skanowania, kwoty,
  godziny i liczniki porównywane w kolumnie renderujemy z `tabular-nums`
  (TableCell i MetricTile mają to w prymitywie).
- Unikamy nadmiaru wielkich nagłówków i wielu wag fontu na jednym ekranie.
- Skala nagłówków ma trzy rozmiary i jedną rodzinę klas (`font-heading
font-bold tracking-tight`): `lg` (`text-2xl`) to tytuł strony, jeden `h1`
  na ekran, w panelu przez `DashboardHeader`; `md` (`text-lg`) to sekcja,
  zwykle `h2`, ten sam rozmiar co `CardTitle`; `sm` (`text-sm`) to
  podsekcja. Etykieta wersalikami (`text-label`, `SectionHeader`) jest
  nierozmiarowym wariantem tej samej rodziny. Każdy nagłówek renderuje
  prymityw `Heading` z `apps/web/src/components/Heading.tsx` (`level`
  wybiera znacznik, `size` rozmiar); poza nim znacznik nagłówka dowolnego
  poziomu piszemy tylko w dokumentach do druku (`*Document.tsx`), a hero
  strony publicznej skaluje `lg` w górę przez `className`. Karty jednej
  strony szczegółów mają jeden rozmiar tytułu (`DetailSectionTitle`).

### Kolor i status

- Kolor nigdy nie jest jedynym nośnikiem statusu.
- Ten sam status ma ten sam label, ikonę i ton na webie i mobile. Mapa
  ton→glif żyje w `Badge` obu platform (web `BADGE_VARIANT_ICON`, mobile
  `VARIANTS`): success = ✓ w kółku, warning = trójkąt ostrzegawczy,
  danger = ✗ w kółku, pending = zegar; jedna rodzina ikon (lucide) na obu
  platformach. Etykiety domenowe bierze się z web `lib/status/*`: mobile
  ich nie wymyśla po swojemu.
- Status domenowy nie może być zgadywany przez frontend na podstawie daty, jeśli
  backend może dostarczyć prawdziwy stan.
- Czerwony jest zarezerwowany dla błędu, ryzyka i destrukcji, nie dekoracji.
- Plakietki mają jedną skalę tintów: neutralna (`default`), informacja i
  oczekiwanie (`pending`), zrobione (`success`), uwaga (`warning`), alarm
  (`destructive`). Stan, który wymaga działania, nigdy nie jest cichszy od
  stanu w porządku, a jeden ton nie niesie dwóch znaczeń: cecha rekordu
  („Osobno”, „Zapisy”) jest neutralna, nie informacyjna. Wypełnia tylko marka
  (`primary`: liczniki, kategorie).

### Karty i powierzchnie

- Karta grupuje jeden obiekt lub jedną decyzję.
- Nie zagnieżdżamy kart wyłącznie dla efektu wizualnego.
- Nie używamy hover lift, blur ani mocnych gradientów jako domyślnego sposobu
  budowania hierarchii.
- Tabela jest lepsza od siatki kart dla wielu rekordów porównywanych po tych
  samych polach.
- **Promień wynika z zagnieżdżenia, nie z gustu.** Są dwa stopnie niosące
  znaczenie: `md` 8 px dla wszystkiego wewnątrz powierzchni (kontrolki, pola,
  wewnętrzne ramki) i `lg` 16 px dla samej powierzchni (karty, dialogi,
  popovery, sheety). Ramka, która czyta się jak wiersz albo komórka swojej
  karty, nie dostaje promienia wcale, brak zaokrąglenia jest pełnoprawnym
  wyborem i daje kontrast wobec karty. Stopień `sm` 4 px zostaje wyłącznie dla
  kształtów mniejszych niż promień, który by dostały (checkbox 16 px, próbka
  legendy 8 px, strzałka dymka); nie jest stopniem dla powierzchni. `xl` 24 px
  nie istnieje: był pomyślany dla warstw unoszonych, a wszystkie 111 użyć
  okazało się ramkami w potoku strony, więc dziecko bywało bardziej zaokrąglone
  niż karta, w której siedziało. Namespace Tailwinda jest wyzerowany, więc
  nazwa spoza skali nie wygeneruje CSS-u i wyjdzie na lincie. Skala jest ta sama
  w `apps/mobile` (`src/theme/tokens.json`).
- **Elewacja ma dwa poziomy**: brak cienia dla wszystkiego, co stoi w potoku
  strony (powierzchnie oddziela krawędź), i jeden cień dla warstw unoszonych nad
  treścią, popover, dialog, sheet, toast. Cień nie jest sposobem na hierarchię
  w płaskim układzie i w ciemnym motywie i tak jej nie niesie.
- **Kolor jest sygnałem, nie dekoracją.** Moduł, kafel ani nagłówek nie dostają
  własnej barwy „dla urozmaicenia": kolorowana jest liczba, która oznacza
  kłopot, i stan, który wymaga reakcji. Ikona nagłówka jest monochromatyczna,
  bez podkładki w tincie.

### Gramatyka mobilna

Decyzja właściciela z 2026-08-28: **mobile ma własną gramatykę wizualną, a nie
parytet z webem.** Role tokenów pozostają wspólne (`primary`, `surface`,
`muted` i reszta), wartości mogą się różnić. Powód jest konkretny: płaskość,
którą na webie czyta się jako spokój narzędzia pracy, na ekranie 390 dp czyta
się jako brak decyzji, bo wszystko stoi w jednej kolumnie i nic nie jest
ważniejsze od reszty. Test `L26-DS-08` pilnuje odtąd zgodności **ról**, a każda
zamierzona rozbieżność wartości ma wpisany powód w `PARITY`.

- **Nagłówek to „Tablica”.** Ekran nazywa swój obiekt na niebieskiej tablicy
  z białym znakiem, tej z dachu auta szkoleniowego, i stawia obok niej tę jedną
  liczbę, która na tym ekranie znaczy najwięcej. Każdy ekran ma obiekt, także
  ten, który wygląda jakby nie miał: na feedzie kursanta jest nim kurs, więc
  tablica niesie kategorię i przejechane godziny. W kodzie: `ScreenHeader`.
- **Dane to wiersze, karta jest wyjątkiem.** Sekcja danych to grupa wierszy
  z cienkim separatorem i etykietą wersalikami (`Group`, `Row`), nie karta.
  Sekcja zamknięta w karcie zjada ekran na sam padding, a karta obok karty
  odbiera znaczenie obu. Karta zostaje dla obiektu i dla decyzji, w trzech
  wagach: `hero` (marker i elewacja), `plain` (krawędź), `quiet` (samo tło).
- **Ikona stoi sama, bez tarczy.** Ikona w wypełnionym kółku to firmowy styl
  każdego gotowego zestawu komponentów, czyli dokładnie ten wygląd, od którego
  ta aplikacja odchodzi. W wierszu ikona jest gołym znakiem w kolorze akcentu,
  wyrównanym do etykiety, a nie do opisu, który potrafi mieć trzy linie.
  Strukturę niesie krawędź, nie wypełnienie.
- **Do `refreshControl` idzie element, nigdy komponent.** `ScrollView` na
  Androidzie klonuje to, co dostanie w tym propsie, i przekazuje przewijaną
  treść jako `children` sklonowanego elementu. Własne opakowanie, które
  `children` ignoruje, wygasza cały ekran: bez wyjątku, bez ostrzeżenia, przy
  wciąż widocznym pasku zakładek. Renderer testowy tego klonowania nie robi,
  więc bramka świeci na zielono, a aplikacja jest pusta. Dlatego `Screen`
  trzyma stan odświeżania u siebie i podaje gotowy `<RefreshControl />`.
- **Elewacja ma dwa mechanizmy, po jednym na motyw.** W jasnym podnosi cień,
  w ciemnym jaśniejsza powierzchnia, bo czarny cień na prawie czarnym tle nie
  niesie hierarchii. Oba kryje `useElevation`. Uwaga praktyczna: cień **nie
  działa przez klasę** `shadow-*`, bo `react-native-css-interop` odrzuca cienie
  wielowarstwowe i mapuje `spread` na `shadowRadius`. Elewacja jedzie przez
  `style`.
- **Interlinia zależy od roli tekstu.** Tekst czytany dostaje 1,5, dane
  skanowane w kolumnie 1,33. Role (`display`, `title`, `section`, `body`,
  `dense`, `caption`, `label`) niosą to same, więc rozmiar przestaje być
  swobodnym wyborem autora ekranu.
- **Odstępy są w dp, nie w `rem`.** NativeWind liczy `rem` względem 14, więc
  dziedziczona skala Tailwinda dawała `p-6` równe 21 dp zamiast 24. Skala
  mobilna jest podana wprost w `tokens.json`.
- **Haptyka wzmacnia komunikat i nigdy go nie niesie.** Ta sama zasada co przy
  kolorze: wyłączenie wibracji nie może odebrać znaczenia. Role są semantyczne
  (`select`, `confirm`, `reject`, `press`) i nie opisują siły.
- **Domyślny kolor w prymitywie blokuje nadpisanie.** NativeWind rozstrzyga
  konflikt tej samej właściwości kolejnością reguł w wygenerowanym arkuszu, nie
  kolejnością klas w `className`. Prymitywy tekstu wstrzymują własny kolor,
  kiedy wywołanie nazywa swój; nie przywracaj domyślnej klasy koloru bez tej
  bramki, bo przez nią `text-destructive` nie docierał na ekran w 52 miejscach.
- **Marka wypełnia, `link` się czyta.** `primary` jest przede wszystkim
  powierzchnią: siedzi na nim biały `primary-foreground`, więc rozjaśnienie go
  pod ciemny motyw psuje nagłówek, tablicę i każdy wypełniony przycisk. Słowo,
  które ktoś czyta, bierze `link`: ta sama marka w jasnym motywie, jaśniejszy
  odcień w ciemnym. Odwrotna para (marka na białym, czyli tablica) zostaje na
  `primary`, bo tam jaśniejszy niebieski spada do około 2,6:1. Obie strony
  pilnuje `src/theme/contrast.test.ts`.
- **Paleta jest zapisana dwa razy i musi się zgadzać.** Klasa
  (`text-warning`) czyta zmienne z `global.css`, a props, którego prymityw RN
  nie przyjmie jako klasy (`tintColor`, wypełnienie wykresu), czyta hex
  z `tokens.json`. Poprawka kontrastu wpisana tylko do JSON-a nie dociera na
  ekran, a test kontrastu mierzy plik, którego klasy nigdy nie otwierają.
  `src/theme/tokensCss.test.ts` porównuje oba pliki w obie strony.
- **Kreskę pod wierszem maluje wiersz, nie odstępnik.** `Row` i `NavRow`
  przyjmują `last` i same rysują linię; grupa zamyka się własnym
  `border-y`. Kiedy wiersz tego nie umiał, każde wywołanie wymyślało regułę
  po swojemu, aż aplikacja pisała ją na cztery sposoby, łącznie z grupą czterech
  celów dotyku bez żadnej linii między nimi.
- **Długa lista jedzie na liście wirtualizowanej.** `<Screen scroll>` plus
  `items.map(...)` montuje wszystkie wiersze naraz, więc nadaje się do
  kilkunastu pozycji, a nie do strony po sto wierszy ani do końcówki bez
  paginacji. Chrome zostaje nad listą, gest odświeżania siada na liście (czyli
  wewnątrz `SchoolGate`), a licznik obcięcia jest jej stopką.

## 6. Wzorce interakcji

### Formularze

- Etykieta, wartość, błąd i pomoc są powiązane dostępnościowo.
- Walidacja po stronie klienta poprawia UX, ale backend jest źródłem prawdy.
- Po błędzie nie czyścimy poprawnie wpisanych danych.
- Upload pokazuje typ, limit, postęp, błąd, skan/status i możliwość bezpiecznej
  wymiany.
- Formularz finansowy lub formalny pokazuje podsumowanie przed zatwierdzeniem.

### Akcje destrukcyjne i finansowe

- CTA nazywa skutek: „Odwołaj jazdę”, „Zwróć 120 zł”, nie „Potwierdź”.
- Modal potwierdzenia jest wymagany, gdy skutku nie można łatwo odwrócić.
- Wypełniona czerwień jest tylko na przycisku zatwierdzającym w oknie
  potwierdzenia. Przycisk destrukcyjny poza oknem, także ten, który okno
  otwiera, ma czerwony obrys (`destructive-outline`), żeby rzadka akcja nie
  była najgłośniejszym elementem ekranu.
- Po akcji pokazujemy prawdziwy stan serwera oraz identyfikowalny błąd/retry.
- Nie stosujemy optimistic update do nieodwracalnego statusu płatności,
  dokumentu lub lekcji bez jawnej strategii rollback.

### Loading, empty, error, data

Każdy ekran i każda niezależna sekcja obsługuje cztery stany:

- loading bez skakania layoutu;
- empty z wyjaśnieniem i właściwą akcją;
- error z bezpiecznym retry i komunikatem bez technicznego żargonu;
- data z uwzględnieniem długich nazw, dużej liczby rekordów i braków danych.

Brak uprawnienia nie jest empty state. Brak danych nie jest wartością zero.

Pusta lista ma dwie różne przyczyny i ekran mówi, którą ma przed sobą. „Nic tu
jeszcze nie ma" zaprasza do pierwszego wpisu i prowadzi do akcji, która go
tworzy. „Filtr niczego nie znalazł" nazywa filtr i prowadzi do jego wyczyszczenia.
Wypisanie drugiego, gdy żaden filtr nie jest ustawiony, wysyła świeże konto na
poszukiwanie ustawienia, którego nie ma. Sortowanie nie jest filtrem: zmienia
kolejność, nigdy nie usuwa wiersza, więc nie liczy się do tego rozróżnienia.
Ikona lupy z krzyżykiem należy tylko do drugiego przypadku; pusta lista bez
filtra pokazuje ikonę swojej dziedziny.

#### Czym jest ekran ładowania (decyzja właściciela, 2026-08-09)

Produkt ma **dwa** ekrany ładowania i jest to podział celowy, nie niedokończona
migracja. Nie ujednolicaj go bez nowej decyzji.

- **Panel szkoły, 10 modułów** (`kursanci`, `lekcje`, `finanse`, `operacje`,
  `opinie`, `pojazdy`, `pracownicy`, `szkola`, `analityka`, `wiadomosci`):
  **szkielet w kształcie swojej treści**, przez `loading.tsx` modułu i prymitywy
  z `components/ui/skeleton.tsx`. Osiem z dziesięciu rysuje nagłówek i zakładki
  wewnątrz strony, więc szkielet rezerwuje ich wysokość. Zmierzone CLS przy
  nawigacji: 0 dla analityki, 0,016 dla listy kursantów.
- **Pozostałe obszary panelu** (wejście do panelu, strona główna kursanta, moje
  kursy, teoria, Strefa Kierowcy, profil, płatności, wyszukiwarka, kalendarz):
  **ilustracja auta** z `(dashboard)/loading.tsx`. Ich układy różnią się na tyle,
  że jeden szkielet i tak by nie pasował, a ilustracja niesie charakter marki.

Trzy wymagania obowiązują oba: czekanie **nazywa tekst** (`role="status"` plus
zdanie), same bloki są ukryte przed czytnikiem ekranu, a puls gaśnie pod
`prefers-reduced-motion`, bo informacja nigdy nie żyje w samym ruchu (§5).

Pilnuje tego `apps/web/tests/components/panel-loading.test.ts`: moduł panelu bez
własnego `loading.tsx` wraca do ilustracji, a wtedy test pada.

## 7. Kalendarz

Kalendarz jest narzędziem pracy, nie dekoracyjnym widokiem. Jego audyt i zmiany
muszą obejmować:

1. jednoznaczne rozróżnienie lekcji, wolnego slotu, propozycji, nieobecności i
   konfliktu bez polegania tylko na kolorze;
2. czytelną gęstość przy realnym, wypełnionym dniu;
3. stabilną skalę czasu i widoczny aktualny czas;
4. czytelne stany drag, resize, collision, saving, success i rollback;
5. filtrowanie bez ukrycia aktywnych ograniczeń;
6. agenda/list fallback na małym ekranie;
7. klawiaturę, screen reader, powiększenie i reduced motion;
8. podgląd szczegółów bez zasłaniania kontekstu dnia.

Redesign dzielimy na: event card, nagłówek/nawigację, legendę+filtry, konflikty,
mobile agenda i dopiero integracyjny polish.

## 8. Dokumenty i raporty

- Dokument regulowany zachowuje układ wymaganego wzoru, wersję, źródło danych i
  snapshot.
- Roboczy podgląd jest wyraźnie odróżniony od kompletnego dokumentu.
- Brak danych jest listą konkretnych błędów przed wygenerowaniem.
- Eksport tabelaryczny to CSV/XLSX. PDF służy do czytania, archiwizacji lub
  urzędowego wzoru.
- Wykres ma tekstowe podsumowanie i dostęp do danych źródłowych.

## 9. Język produktu

- UI jest po polsku; identyfikatory kodu pozostają po angielsku.
- Używamy języka użytkownika: „jazda”, „kursant”, „szkoła”, „środki szkoły”,
  „konto rozliczeniowe”, „wymaga uzupełnienia”.
- Nie używamy nazw implementacyjnych typu provider event, entitlement albo
  settlement w zwykłym UI.
- Komunikat błędu mówi: co się stało, co zachowaliśmy i co można zrobić dalej.
- Tekst nie obiecuje „zgodności”, „aktualności” ani „zweryfikowania” bez dowodu i
  daty.

## 10. Dostępność

Minimum dla każdej zmiany UI:

- poprawna struktura nagłówków i landmarks na webie;
- widoczny focus i logiczna kolejność klawiatury; pierścień jest nieprzezroczysty
  i pochodzi z jednej receptury (`.focus-ring`), wariant z alfą gubił się na
  kartach i w ciemnym motywie schodził poniżej progu 3:1 (WCAG 1.4.11);
- tytuł karty jest prawdziwym nagłówkiem (`CardTitle` renderuje `h2`), więc
  konspekt strony nie zmienia się razem z danymi;
- motyw przy pierwszym wejściu idzie za ustawieniem systemu, a przełącznik ma
  dwa stany, jasny i ciemny (decyzja właściciela z 2026-07-28, uwaga 31 Fazy 7):
  zgodność z systemem jest wartością domyślną, nie trzecią opcją do wybrania;
- nazwy dostępności dla ikon i kontrolek bez tekstu;
- kontrast zgodny co najmniej z WCAG AA;
- status i błąd odczytywany przez technologie asystujące;
- brak akcji wymagającej precyzyjnego gestu bez alternatywy;
- wykres dostępny jako tabela lub lista;
- test przy 200% zoom web i większym systemowym tekście mobile.

## 11. Proces audytu i użycie skilli

1. Przed audytem przeczytaj `PRODUCT.md`, `DESIGN.md`, właściwy wiersz
   `docs/backlog/zadania.md` i najbliższy `CLAUDE.md`.
2. Zbierz screenshoty krytycznych breakpointów oraz loading/empty/error/data.
3. Najpierw wykonaj audyt bez zmian: problem, użytkownik, dowód, skutek,
   rekomendacja i kryterium akceptacji.
4. Paleta i typografia wynikają z tego dokumentu i z tokenów, nie z
   zewnętrznego katalogu wzorców.
5. Własny skill przeglądu Drively pilnuje zgodności z systemem i domeną.
6. Nie wykonuj jednego globalnego PR-a „redesign aplikacji”. Jedna ścieżka lub
   jeden wzorzec na PR, z porównaniem przed/po.

## 12. Priorytet audytów

1. dzień instruktora i dokumentowanie lekcji, bo tam panel zastępuje papier albo nie;
2. kursanckie „Co teraz?” i formalności;
3. karta kursanta i dokument PDF;
4. booking i zmiana jazdy;
5. skrzynka operacyjna szkoły;
6. kalendarz;
7. dashboard/analityka;
8. ustawienia i powierzchnie rzadko używane.

Zakup kursu i status płatności należą do modułu wyłączonego domyślnie, więc nie ma
ich na tej liście, patrz `PRODUCT.md` §13.

## 13. Definition of Done UI

Zmiana UI jest gotowa, gdy:

- realizuje kryterium użytkownika z backlogu;
- używa istniejących tokenów i prymitywów;
- ma loading/empty/error/data oraz brak uprawnienia, jeśli dotyczy;
- działa w wymaganych breakpointach i przy długich danych;
- przeszła keyboard/a11y checks adekwatne do platformy;
- ma test zachowania, a dla krytycznej ścieżki także screenshot/manual QA;
- nie tworzy nowego martwego końca;
- aktualizuje dokumentację i status jednego kanonicznego ID.
