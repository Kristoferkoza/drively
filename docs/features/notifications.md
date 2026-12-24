# Powiadomienia

Powiadomienia zbierają w jednym miejscu ważne zdarzenia na koncie - płatności,
jazdy i nowości w Strefie kierowcy. Strona: **Powiadomienia**.

## Jakie powiadomienia dostaje użytkownik

- **Płatności** - status płatności, zwrot pieniędzy, sprawy subskrypcji i reklamacji.
- **Przypomnienia o jazdach** - o nadchodzącej jeździe (np. "Twoja jazda rozpocznie się jutro").
- **Przypomnienia o terminach** - prywatne przypomnienia kierowcy, które sam sobie ustawiłeś.
- **Strefa kierowcy - aktualności prawne** - nowe aktualności pasujące do zapisanych powiadomień. Ważne zmiany przychodzą jako pilne, wyróżnione ostrzeżeniem.

Każde powiadomienie ma tytuł i treść, a jeśli jest dokąd przejść - przycisk
prowadzący prosto do sprawy (np. do kursu, aktualności prawnej albo listy przypomnień).
Niektóre pokazują też nazwę szkoły. Powiadomienie o egzaminie otwiera zakładkę
Egzaminy kursu, a decyzja o zgłoszeniu do Strefy kierowcy otwiera opublikowany
materiał albo aktualność; odrzucone lub do poprawy prowadzi do Strefy kierowcy,
bo osobnego ekranu własnych zgłoszeń jeszcze nie ma. Każdy adres, pod który
prowadzi powiadomienie, jest sprawdzany testem wobec stron, które web
faktycznie ma.

## Skrzynka powiadomień

Powiadomienia są pogrupowane wg daty: dzisiaj, wczoraj, ostatnie 7 dni, ostatnie
30 dni i starsze. Gdy jest ich dużo, dzielimy je na strony. Kiedy skrzynka jest
pusta, widać czytelną informację zamiast pustej listy.

Liczba nieprzeczytanych pokazuje się jako plakietka w nawigacji - w bocznym menu
i na dolnym pasku na telefonie. Plakietka aktualizuje się od razu, gdy coś przeczytasz.

## Czytanie i oznaczanie

- Kliknięcie powiadomienia oznacza je jako przeczytane i przenosi do powiązanej sprawy.
  W aplikacji mobilnej kursant trafia na ekran natywny: kurs z jego jazdami,
  wiadomościami i egzaminami, płatność, płatności i preferencje w profilu oraz
  strefę kierowcy (lista, aktualności, wpis). Sprawa, której aplikacja nie ma
  (panel szkoły, kolejka reklamacji, przypomnienia po zdaniu), zostaje kartą bez
  przejścia.
- Jednym przyciskiem można oznaczyć wszystkie jako przeczytane.
- Licznik nieprzeczytanych i plakietka w nawigacji od razu się zerują.

## Czym sterujesz

Część powiadomień zależy od Twoich własnych ustawień:

- **Zapisane aktualności prawne** - powiadomienia o zmianach przychodzą z tematów, które obserwujesz.
- **Prywatne przypomnienia** - sam ustawiasz, o czym i kiedy chcesz dostać przypomnienie.

Sposób dostarczania (e-mail) i ogólne rodzaje powiadomień włączasz
w **Profil > Preferencje**.

## Dostarczanie powiadomień e-mail

Powiadomienie zapisuje się osobno dla każdego kanału. Kanał **platforma** widać
od razu w skrzynce w panelu. Kanał **e-mail** opróżnia zaplanowane zadanie po
stronie serwera - dotąd wpisy e-mailowe czekały w nieskonczonosc, czyli produkt
obiecywał coś, czego nie robił.

Dopóki szkoła nie skonfiguruje dostawcy poczty, produkt **niczego nie wysyła i
mówi o tym wprost**: każdy wpis dostaje status "pominięte" z powodem. Nic nie
jest zepsute i nic nie ginie po cichu - na pytanie "dlaczego kursant tego nie
dostał" zawsze jest odpowiedź.

Wiadomość e-mail niesie to samo, co wpis w skrzynce: tytuł, treść i odnośnik,
dla którego powiadomienie powstało (na przykład do kursu albo do płatności),
jako przycisk i pełny adres strony, w tym samym układzie co wiadomości o
koncie (potwierdzenie adresu, reset hasła). Na końcu jest stopka z odnośnikiem
do Profil > Preferencje, gdzie kanał e-mail można wyłączyć. Każda wiadomość ma
identyfikator (`Message-ID`) na domenie nadawcy, więc serwer odbiorcy nie
dostaje nazwy przypadkowego kontenera.

Statusy dostarczenia:

- **oczekuje** - czeka na najbliższe uruchomienie wysyłki albo, po chwilowym
  błędzie dostawcy, odczekuje przerwę przed kolejną próbą; raport z każdego
  opróżnienia kolejki podaje, ile wiadomości odłożył do ponowienia, ile zostaje
  w kolejce na następny przebieg i ile z nich czeka na kolejną próbę,
- **dostarczono** - dostawca przyjął wiadomość,
- **pominięte** - nic nie próbowano wysłać i wpis mówi dlaczego (brak klucza,
  brak nadawcy, odbiorca bez adresu); to nie jest błąd,
- **błąd** - dostawca odrzucił wiadomość albo był nieosiągalny.

Instrukcja konfiguracji krok po kroku znajduje się w dokumentacji technicznej
(docs/development/email-delivery.md).

### Adresy demonstracyjne

Konta z danych demo maja adresy, których nikt nie czyta. Produkt **nigdy na nie
nie wysyła** - wpis dostaje status "pominięte" z ta informacja. Seria odbić z
fikcyjnych adresów zepsułaby reputacje nadawcy, zanim wyszedłby pierwszy
prawdziwy mail.

### Kanały SMS i push

Model dostarczeń zna te kanały, ale **nic na nich nie wysyła**, więc ekran
preferencji ich nie oferuje. Przełącznik obiecujący kanał, którego nikt nie
obsługuje, jest gorszy niż jego brak - użytkownik jest przekonany, że coś
włączył. Wrócą razem z realną wysyłką.

## Przypomnienia o jazdach

Kursant dostaje przypomnienie o zaplanowanej jeździe na **dobę przed** jej
rozpoczęciem: datę, godzinę i instruktora, z przejściem do szczegółów jazdy.

Przypomnienie powstaje **raz na jazdę**. Zadanie generujące można uruchamiać co
kilka minut - kursant nie dostanie dwunastu wiadomości na godzinę.

Dwa przełączniki w preferencjach znaczą dwie różne rzeczy:

- **Przypomnienia o lekcjach** wyłączone - przypomnienie w ogóle nie powstaje,
- **E-mail** wyłączony przy włączonych przypomnieniach - przypomnienie trafia do
  skrzynki w aplikacji, ale nie na pocztę.

Przypomnień nie dostaje się o jazdach **odwołanych i zakończonych** ani o takich,
które zaczynają się za chwilę - wiadomość, która przychodzi, gdy kursant już
wyjechał z domu, jest szumem, nie pomocą.

## Szablony komunikatów szkoły

Szkoła może napisać własną treść przypomnienia - wiadomość wychodzi pod jej
nazwa, nie nasza. Ustawienia komunikatów prowadzi ta sama osoba, która zarządza
ogłoszeniami, bo to ta sama praca: decydowanie, co szkoła mówi kursantom.

Szablon **nie jest dowolna interpolacja**. Każdy typ komunikatu ma **zamknięte
listy zmiennych** (dla przypomnienia: imię, data, godzina, instruktor, szkoła),
a wpisanie czegokolwiek innego jest odrzucane **w chwili zapisu**, z informacja,
co jest dozwolone. Literówka psuje się wtedy, gdy kierownik ją pisze, a nie po
cichu o trzeciej w nocy, gdy wychodzi przypomnienie.

Gdy zmienna nie ma wartości, w treści pojawia się pusty ciąg zamiast błędu.
Wiadomość krótszą o jedno słowo jest warta więcej niż wiadomość, która nie
wyszła.

Szkoła, która nic nie napisała, używa **naszej domyślnej treści** - i panel mówi
to wprost, zamiast udawać, że to jej szablon.
