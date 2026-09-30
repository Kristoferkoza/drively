# Powiadomienia

Powiadomienia zbieraja w jednym miejscu wazne zdarzenia na koncie - platnosci,
jazdy i nowosci w Strefie kierowcy. Strona: **Powiadomienia**.

## Jakie powiadomienia dostaje uzytkownik

- **Platnosci** - status platnosci, zwrot pieniedzy, sprawy subskrypcji i reklamacji.
- **Przypomnienia o jazdach** - o nadchodzacej jezdzie (np. "Twoja jazda rozpocznie sie jutro").
- **Przypomnienia o terminach** - prywatne przypomnienia kierowcy, ktore sam sobie ustawiles.
- **Strefa kierowcy - aktualnosci prawne** - nowe aktualnosci pasujace do zapisanych powiadomien. Wazne zmiany przychodza jako pilne, wyroznione ostrzezeniem.

Kazde powiadomienie ma tytul i tresc, a jesli jest dokad przejsc - przycisk
prowadzacy prosto do sprawy (np. do kursu, aktualnosci prawnej albo listy przypomnien).
Niektore pokazuja tez nazwe szkoly. Powiadomienie o egzaminie otwiera zakladke
Egzaminy kursu, a decyzja o zgloszeniu do Strefy kierowcy otwiera opublikowany
material albo aktualnosc; odrzucone lub do poprawy prowadzi do Strefy kierowcy,
bo osobnego ekranu wlasnych zgloszen jeszcze nie ma. Kazdy adres, pod ktory
prowadzi powiadomienie, jest sprawdzany testem wobec stron, ktore web
faktycznie ma.

## Skrzynka powiadomien

Powiadomienia sa pogrupowane wg daty: dzisiaj, wczoraj, ostatnie 7 dni, ostatnie
30 dni i starsze. Gdy jest ich duzo, dzielimy je na strony. Kiedy skrzynka jest
pusta, widac czytelna informacje zamiast pustej listy.

Liczba nieprzeczytanych pokazuje sie jako plakietka w nawigacji - w bocznym menu
i na dolnym pasku na telefonie. Plakietka aktualizuje sie od razu, gdy cos przeczytasz.

## Czytanie i oznaczanie

- Klikniecie powiadomienia oznacza je jako przeczytane i przenosi do powiazanej sprawy.
  W aplikacji mobilnej kursant trafia na ekran natywny: kurs z jego jazdami,
  wiadomosciami i egzaminami, platnosc, platnosci i preferencje w profilu oraz
  strefe kierowcy (lista, aktualnosci, wpis). Sprawa, ktorej aplikacja nie ma
  (panel szkoly, kolejka reklamacji, przypomnienia po zdaniu), zostaje karta bez
  przejscia.
- Jednym przyciskiem mozna oznaczyc wszystkie jako przeczytane.
- Licznik nieprzeczytanych i plakietka w nawigacji od razu sie zeruja.

## Czym sterujesz

Czesc powiadomien zalezy od Twoich wlasnych ustawien:

- **Zapisane aktualnosci prawne** - powiadomienia o zmianach przychodza z tematow, ktore obserwujesz.
- **Prywatne przypomnienia** - sam ustawiasz, o czym i kiedy chcesz dostac przypomnienie.

Sposob dostarczania (e-mail) i ogolne rodzaje powiadomien wlaczasz
w **Profil > Preferencje**.

## Dostarczanie powiadomien e-mail

Powiadomienie zapisuje sie osobno dla kazdego kanalu. Kanal **platforma** widac
od razu w skrzynce w panelu. Kanal **e-mail** oproznia zaplanowane zadanie po
stronie serwera - dotad wpisy e-mailowe czekaly w nieskonczonosc, czyli produkt
obiecywal cos, czego nie robil.

Dopoki szkola nie skonfiguruje dostawcy poczty, produkt **niczego nie wysyla i
mowi o tym wprost**: kazdy wpis dostaje status "pominiete" z powodem. Nic nie
jest zepsute i nic nie ginie po cichu - na pytanie "dlaczego kursant tego nie
dostal" zawsze jest odpowiedz.

Wiadomość e-mail niesie to samo, co wpis w skrzynce: tytuł, treść i odnośnik,
dla którego powiadomienie powstało (na przykład do kursu albo do płatności),
jako przycisk i pełny adres strony, w tym samym układzie co wiadomości o
koncie (potwierdzenie adresu, reset hasła). Na końcu jest stopka z odnośnikiem
do Profil > Preferencje, gdzie kanał e-mail można wyłączyć. Każda wiadomość ma
identyfikator (`Message-ID`) na domenie nadawcy, więc serwer odbiorcy nie
dostaje nazwy przypadkowego kontenera.

Statusy dostarczenia:

- **oczekuje** - czeka na najblizsze uruchomienie wysylki albo, po chwilowym
  błędzie dostawcy, odczekuje przerwę przed kolejną próbą; raport z każdego
  opróżnienia kolejki podaje, ile wiadomości odłożył do ponowienia, ile zostaje
  w kolejce na następny przebieg i ile z nich czeka na kolejną próbę,
- **dostarczono** - dostawca przyjal wiadomosc,
- **pominiete** - nic nie probowano wyslac i wpis mowi dlaczego (brak klucza,
  brak nadawcy, odbiorca bez adresu); to nie jest blad,
- **blad** - dostawca odrzucil wiadomosc albo byl nieosiagalny.

Instrukcja konfiguracji krok po kroku znajduje sie w dokumentacji technicznej
(docs/development/email-delivery.md).

### Adresy demonstracyjne

Konta z danych demo maja adresy, ktorych nikt nie czyta. Produkt **nigdy na nie
nie wysyla** - wpis dostaje status "pominiete" z ta informacja. Seria odbic z
fikcyjnych adresow zepsulaby reputacje nadawcy, zanim wyszedlby pierwszy
prawdziwy mail.

### Kanaly SMS i push

Model dostarczen zna te kanaly, ale **nic na nich nie wysyla**, wiec ekran
preferencji ich nie oferuje. Przelacznik obiecujacy kanal, ktorego nikt nie
obsluguje, jest gorszy niz jego brak - uzytkownik jest przekonany, ze cos
wlaczyl. Wroca razem z realna wysylka.

## Przypomnienia o jazdach

Kursant dostaje przypomnienie o zaplanowanej jezdzie na **dobe przed** jej
rozpoczeciem: date, godzine i instruktora, z przejsciem do szczegolow jazdy.

Przypomnienie powstaje **raz na jazde**. Zadanie generujace mozna uruchamiac co
kilka minut - kursant nie dostanie dwunastu wiadomosci na godzine.

Dwa przelaczniki w preferencjach znacza dwie rozne rzeczy:

- **Przypomnienia o lekcjach** wylaczone - przypomnienie w ogole nie powstaje,
- **E-mail** wylaczony przy wlaczonych przypomnieniach - przypomnienie trafia do
  skrzynki w aplikacji, ale nie na pocztę.

Przypomnien nie dostaje sie o jazdach **odwolanych i zakonczonych** ani o takich,
ktore zaczynaja sie za chwile - wiadomosc, ktora przychodzi, gdy kursant juz
wyjechal z domu, jest szumem, nie pomoca.

## Szablony komunikatow szkoly

Szkola moze napisac wlasna tresc przypomnienia - wiadomosc wychodzi pod jej
nazwa, nie nasza. Ustawienia komunikatow prowadzi ta sama osoba, ktora zarzadza
ogloszeniami, bo to ta sama praca: decydowanie, co szkola mowi kursantom.

Szablon **nie jest dowolna interpolacja**. Kazdy typ komunikatu ma **zamkniete
listy zmiennych** (dla przypomnienia: imie, data, godzina, instruktor, szkola),
a wpisanie czegokolwiek innego jest odrzucane **w chwili zapisu**, z informacja,
co jest dozwolone. Literowka psuje sie wtedy, gdy kierownik ja pisze, a nie po
cichu o trzeciej w nocy, gdy wychodzi przypomnienie.

Gdy zmienna nie ma wartosci, w tresci pojawia sie pusty ciag zamiast bledu.
Wiadomosc krotsza o jedno slowo jest warta wiecej niz wiadomosc, ktora nie
wyszla.

Szkola, ktora nic nie napisala, uzywa **naszej domyslnej tresci** - i panel mowi
to wprost, zamiast udawac, ze to jej szablon.
