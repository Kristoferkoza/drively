# Kategorie prawa jazdy

Każdy kurs w aplikacji jest przypisany do kategorii prawa jazdy. Kategoria
decyduje, jakie szkoły i kursy widzi użytkownik oraz jakie wymagania (wiek,
wcześniejsze uprawnienia, dokumenty) trzeba spełnić, zanim zacznie się szkolenie.

## Dostępne kategorie

Użytkownik wybiera spośród kategorii używanych w Polsce, pogrupowanych wg
rodzaju pojazdu:

- **motorowery i motocykle** - AM, A1, A2, A,
- **samochody osobowe** - B1, B,
- **pojazdy ciężarowe** - C1, C,
- **autobusy** - D1, D,
- **ciągniki i pojazdy wolnobieżne** - T,
- **tramwaj** - PT (pozwolenie, nie kategoria; ten sam kod, którym ministerialna baza pytań oznacza pytania na pozwolenie),
- **zespoły pojazdów z przyczepą** - B+E, C1+E, C+E, D1+E, D+E.

Każda kategoria ma krótki opis i ikonę rodzaju pojazdu oraz widoczny minimalny
wiek („od X lat").

## Wybór kategorii

> **Ta strona działa razem z wyszukiwarką**, domyślnie wyłączoną (`PRODUCT.md` §13). Bez
> niej kategoria jest etykietą: nie jest odnośnikiem i nigdzie sama nie
> prowadzi. Opis niżej to zachowanie ekranu wyboru, a nie domyślna droga.

Wyszukiwanie szkoły zaczyna się od strony wyboru kategorii - dopóki użytkownik
jej nie wskaże, lista szkół nie pokazuje wyników. Każda kategoria to osobna
karta:

- **kategorie dostępne dla użytkownika** zaznacza się kliknięciem i tak wybrana
  kategoria zostaje podświetlona; dalej prowadzi dopiero przycisk „Szukaj szkół
  jazdy" pod listą, a nie sama karta,
- **kategorie niedostępne** są wyszarzone, ale nadal widoczne i możliwe do
  zaznaczenia; po najechaniu pokazują powód, dlaczego nie można ich teraz wybrać.

Powód niedostępności zależy od sytuacji użytkownika:

- brak daty urodzenia w profilu - prośba o jej uzupełnienie,
- wymagana wcześniejsza kategoria - informacja, jaką kategorię (i od ilu lat)
  trzeba mieć,
- za wcześnie - data, od której można rozpocząć kurs,
- inne wymagania formalne - ogólny komunikat.

## Wymagania kursu

Na stronie kursu jest karta „Wymagania prawne" z aktualnym statusem, np. „Możesz
rozpocząć kurs", „Możesz zacząć kurs za zgodą opiekuna", „Jeszcze nie możesz
rozpocząć kursu" albo „Wymagana wcześniejsza kategoria". Karta pokazuje:

- **minimalny wiek** dla kategorii,
- **datę startu kursu** - kurs można rozpocząć najwcześniej 3 miesiące przed
  osiągnięciem wymaganego wieku,
- **zgodę opiekuna** - wymagana dla osób niepełnoletnich,
- **wymaganą wcześniejszą kategorię** - jeśli dana kategoria jej wymaga,
- **dokumenty i formalności** - m.in. wniosek o prawo jazdy, orzeczenie
  lekarskie, zdjęcie, dowód lub paszport i numer PKK; dla kategorii zawodowych
  dochodzi orzeczenie psychologiczne, a dla kategorii z wymaganą wcześniejszą -
  kopia dotychczasowego prawa jazdy.

Niektóre kategorie mają niższy próg wieku, jeśli użytkownik ma już określoną
wcześniejszą kategorię (np. A przy posiadanej A2). Przy kategoriach z przyczepą
(B+E, C+E i podobnych) szkolenie można zacząć bez kategorii bazowej, ale jest
ona wymagana do uzyskania uprawnień.

## Progi wieku po nowelizacji z 2025 r.

Ustawa z 17 października 2025 r. (Dz.U. 2025 poz. 1676) obniżyła próg do 17 lat
**tylko dla kategorii B**. Pozostałe kategorie z dotychczasowego art. 8 ust. 1
pkt 3, czyli A2, B+E, C1 i C1+E, przeniesiono do nowego pkt 3a i zostawiono na
18 latach. Katalog kategorii miał je przez chwilę wszystkie na 17, więc
aplikacja obiecywała siedemnastolatkowi kategorię C1. Tylko kategoria B ma
`allowsUnderageLicense` i notę o ograniczeniach dla niepełnoletnich, bo art. 8a
dotyczy wyłącznie jej.

Dla autobusów obowiązują dwa progi naraz: ogólny z art. 8 (D1 od 21 lat, D od
24 lat) oraz obniżony z art. 9 ust. 1 dla kierowcy zawodowego z kwalifikacją
wstępną, stosowany od 3 września 2026 r. (18 lat dla D i D+E na liniach
regularnych do 50 km na terytorium RP, 18 lat dla D1 i D1+E w przewozach
krajowych, 20 lat dla D i D+E w przewozach krajowych, 21 lat poza tymi
przypadkami). Karta pokazuje próg ogólny, a próg zawodowy nazywa w nocie: model
kategorii wiąże obniżkę z posiadaną kategorią, a nie z rodzajem wykonywanego
przewozu, więc policzyć jej nie potrafi.

## Dostępność a zapis

Kategoria i jej wymagania działają spójnie w całej aplikacji: kursy, których
użytkownik nie może jeszcze rozpocząć, pozostają widoczne, ale wyszarzone, a
zapisu na niedostępny kurs nie da się obejść.
