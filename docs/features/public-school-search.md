# Wyszukiwarka szkol jazdy

> **Wyłączone do 2027.** Do końca 2026 nie ma publicznej wyszukiwarki: kursant
> trafia do Drively przez szkołę, która go zapisała, a nie odwrotnie. Trasy
> `/szkoly-jazdy/**` i `/wyszukiwarka/**` (katalog, profil szkoły, oferta i
> checkout) odpowiadają 404 i nie ma ich w mapie witryny ani w nawigacji,
> dopóki wdrożenie nie włączy `NEXT_PUBLIC_FEATURE_MARKETPLACE`. Poniższy opis
> dotyczy kodu, który istnieje i jest zgaszony. Powód i termin powrotu:
> `PRODUCT.md` §13.

Pozwala kursantowi znalezc i porownac szkoly jazdy, obejrzec szczegoly oferty i
przejsc do platnosci. Strona: **Wyszukiwarka > Szkoly**.

## Czego szuka uzytkownik

Wyszukiwarka startuje od **wyboru kategorii prawa jazdy** - bez niej lista nie
pokazuje wynikow (widac zachete do wybrania kategorii). Po wyborze kategorii
mozna zawezac wyniki:

- **nazwa** szkoly i **miasto**,
- **lokalizacja + promien** - po zgodzie na geolokalizacje wyniki sortuja sie wg odleglosci (domyslnie 10 km),

### Promień jest wskazówką, nie deklaracją o podaży

Dzielnica albo punkt odniesienia **porządkuje wyniki, a nie kasuje szkół**.
Z tego wynikają dwie rzeczy, których wcześniej nie było.

**Szkoła bez współrzędnych zostaje na liście.** Wcześniej sam punkt
odniesienia, bez żadnego promienia, wycinał każdą szkołę, której właściciel
nie podał lokalizacji. Ukrywało to realną szkołę z powodu brakujących
metadanych, których kursant nie widzi i o które nie pytał. Teraz taka szkoła
jest na końcu listy, z **jawnie nieznaną odległością** zamiast udawanej.

**Promień, w którym nic nie ma, jest ignorowany.** Jeśli w zadanym promieniu
nie ma żadnej szkoły, a poza nim są, wyszukiwarka pokazuje najbliższe spoza
promienia i **mówi o tym wprost**. Pusta lista w mieście, które
demonstracyjnie ma szkoły, czyta się jak „tu nie ma szkół", a to jedyne
zdanie, którego wyszukiwarka nie może powiedzieć nieprawdziwie. Promień jest
wskazówką kursanta o wygodzie, nie twierdzeniem o podaży.

Ciche rozszerzenie byłoby jednak tym samym kłamstwem w drugą stronę, dlatego
komunikat jest obowiązkowy: wyniki po cichu spoza promienia, który kursant
sam ustawił, to inny rodzaj wprowadzania w błąd.

Rozszerzenia **nie ogłaszamy**, gdy dalszy filtr (np. minimalna zdawalność) i
tak opróżnił listę, komunikat „poszerzyliśmy wyszukiwanie" nad pustką jest
szumem.
- **cena kursu** (od-do) i **raty**,
- **minimalna ocena** szkoly,
- **zdawalnosc** - obliczony procent zdanych egzaminow praktycznych WORD,
- **minimalna liczba godzin praktyki**,
- **tylko zweryfikowane** szkoly (z rejestru),
- **dostepne dla mnie teraz** - tylko kursy, ktore uzytkownik moze rozpoczac zgodnie z wymaganiami kategorii,
- **wariant kursu** - np. standardowy, weekendowy, ekspres, indywidualny, automat, tylko praktyka,
- **sortowanie**: ocena, cena, zdawalnosc albo odleglosc (odleglosc tylko przy wlaczonej lokalizacji).

Podstawowe kontrolki (nazwa, kategoria, wariant, sortowanie) sa zawsze widoczne;
reszta filtrow chowa sie w wysuwanym panelu. Przycisk panelu liczy kazdy
wlaczony filtr z panelu (takze tryb teorii, date startu i weekendy), a
lokalizacje jako jeden. Aktywne filtry pokazuja sie jako
klikalne chipy z opcja usuniecia, jest tez "Wyczysc wszystkie filtry".

## Wyniki

Kazda karta szkoly pokazuje to, co wazne dla filtrow: cene, dostepnosc rat,
liczbe godzin praktyki i procent zdawalnosci WORD, a takze logo i zdjecie szkoly.
Przy wyszukiwaniu z lokalizacja karta pokazuje odleglosc i link do Map Google.
Publicznie pokazujemy tylko procent zdawalnosci, nigdy listy pojedynczych podejsc
do egzaminu.

### Filtry lokalne

Poza cena, ocena i zdawalnoscia lista filtruje sie po czterech rzeczach, ktore
kursant realnie wybiera:

- **raty** - deklaracja szkoly na ofercie;
- **tryb teorii** (zdalna, stacjonarna, bez teorii) - szkola deklaruje tryby jako
  osobne pozycje oferty, wiec filtr czyta fakt, a nie opis;
- **kurs startuje do** wskazanej daty - oferta bez podanej daty startu **nie
  jest** dopasowaniem, bo pytania „czy zdazy przed wrzesniem" nie da sie dla niej
  odpowiedziec, a potraktowanie pustej daty jak „dowolna" stawialoby najslabiej
  opisane oferty na poczatku;
- **terminy weekendowe** - liczone z **opublikowanych** slotow w sobote lub
  niedziele, nie z deklaracji. Szkola uczaca w weekendy, ktora nie prowadzi
  grafiku w Drively, w tym filtrze sie nie pojawi, i etykieta filtra mowi to
  wprost.

**Filtr obslugiwanego WORD-u nie istnieje.** Zaden model nie przechowuje, ktory
osrodek egzaminacyjny obsluguje szkola, a checkbox dopasowujacy po cichu
wszystko albo nic jest gorszy niz jego brak. Do wprowadzenia razem z polem na
ofercie lub profilu szkoly, nie wczesniej.

### Wybrane miasto to nie to samo co wpisane

Wyszukiwarka ma dwa filtry miasta i to nie jest dublowanie.

- **`citySlug`** dopasowuje **dokładnie** i jest tym, czego używa wybór miasta
  z listy oraz strona lądowania miasta. Slug nie jest kolumną w bazie:
  serializery liczą go przez `polish_slugify`, więc backend rozwiązuje go z
  powrotem na nazwy miast, zamiast pisać drugą definicję slugu w SQL-u.
- **`city`** dopasowuje przez `icontains` i zostaje dla wywołań, które mają
  tylko wpisaną nazwę. Tego wariantu używa aplikacja mobilna.

Powód rozdzielenia jest konkretny: przy samym `icontains` wybranie „Rudy"
zwracało również szkoły z „Rudy Śląskiej", czyli z innego miasta, co jest błędną
odpowiedzią na pytanie zadane precyzyjnie. Gdy oba parametry przyjdą razem,
wygrywa `citySlug`. Nazwa miasta, której nie ma w indeksie, wraca do
dopasowania luźnego: pół odpowiedzi jest lepsze niż żadna, a niedostępny indeks
miast nie może wyzerować wyników.

### Liczba szkół w mieście liczy to, co pokazuje lista

Nagłówek i tytuł strony lądowania miasta, kafelek miasta w katalogu i pinezka
na mapie pokazują tę samą liczbę - `schoolCount` z indeksu miast. Liczy ona
szkoły, które mają choć jedną aktywną, przyjmującą zapisy ofertę kursu, czyli
dokładnie tę populację, którą pokazuje lista pod nagłówkiem. Szkoła z rejestru
bez oferty ma własną, działającą stronę profilu (bo jest aktywna), ale nie
wchodzi do tej liczby - inaczej nagłówek obiecywałby więcej szkół do
porównania, niż lista rzeczywiście pokazuje.

Miasto zostaje w indeksie nawet przy zerowej liczbie policzonych szkół: jego
strona lądowania nadal istnieje i pokazuje pusty stan „Żadna szkoła w tym
mieście nie przyjmuje teraz zapisów", więc nadal zasługuje na wewnętrzny link
z katalogu.

### Najblizszy wolny termin

Cena mowi, ile kurs kosztuje; nie mowi, czy szkola przyjmie kursanta w tym
miesiacu. Karta odpowiada na to drugie pytanie polem `nearestAvailability`:
najblizszy wolny termin jazdy w oknie **30 dni** wraz z data ostatniej zmiany
grafiku przez szkole.

Trzy zasady wynikaja z danych, nie z UI:

- **Zarezerwowana godzina nie jest wolna.** Rezerwacja nie wygasza wolnego terminu, tylko
  tworzy nachodzaca na niego lekcje, wiec sam `is_active` reklamowalby zajete
  godziny.
- **Brak terminu to normalna odpowiedz, nie blad.** Szkola z importu rejestrowego
  nie ma konta w Drively i nie prowadzi grafiku, wiec `nearestAvailability` jest
  `null`, a karta proponuje kontakt zamiast zmyslonej daty.
- **Data zmiany grafiku jest miara wiarygodnosci** terminu obok niej: grafik
  sprzed miesiaca to zgadywanie, nie informacja.

Okno 30 dni jest celowe. Pierwsza wolna godzina za siedem tygodni nie jest
argumentem przy wyborze szkoly, a kontakt sluzy kursantowi lepiej niz odlegla
data.

## Porownanie szkol

Kursant zaznacza na karcie **Porownaj** i zestawia do trzech szkol obok siebie.
Zestawienie pokazuje cene, godziny teorii i praktyki, raty, zakres ceny,
zdawalnosc, ocene, najblizszy termin, odleglosc i stan weryfikacji oferty.

Zasada, ktora rzadzi tym widokiem: **brak danych nigdy nie wyglada jak dana**.
Zamiast kreski pojawia sie zdanie mowiace, czego brakuje:

- cena bez podanego zrodla nie jest pokazywana jako cena porownywalna;
- zakres nieopisany przez szkole to brak opisu, a nie „nic nie w cenie" -
  pozycja, na ktora szkola nie odpowiedziala, w ogole nie ma wiersza;
- zdawalnosc policzona z mniej niz pieciu podejsc jest ukryta razem z powodem,
  bo 100 procent z dwoch podejsc i 78 z dziewiecdziesieciu to nie jest to samo
  twierdzenie. Procent zawsze idzie z liczba podejsc;
- ocena bez ani jednej opinii nie jest pokazywana.

Gdy zadna z wybranych ofert nie jest zweryfikowana i opisana, widok mowi to
wprost, zamiast pokazywac dziesiec wierszy „brak danych" - takie zestawienie
sugerowaloby, ze szkoly sa podobne, podczas gdy prawda jest, ze nie wiemy nic o
zadnej z nich.

**Zawezenie wynikow nie zaweza porownania.** Wybor trzyma dane szkoly, a nie sam
identyfikator, wiec zmiana promienia, miasta czy filtrow nie usuwa po cichu
szkoly z zestawienia, ktore kursant sam zlozyl.

## Szczegoly szkoly

Profil szkoly pokazuje oferty kursow, opinie i uslugi do samodzielnego zakupu.

### Telefon, e-mail i strona szkoły nie są publiczne

Karta obok profilu nazywa się **„Adres i godziny"** i mówi tylko, gdzie szkoła
jest i kiedy jest otwarta. Nie ma w niej numeru telefonu, adresu e-mail ani
adresu strony internetowej, i nie ma ich też w odpowiedzi API ani w danych
strukturalnych dla wyszukiwarek (rozstrzygnięcia właściciela z 01.08.2026
i 06.08.2026).

Adres WWW dołączył do tamtych dwóch później, bo sam w sobie był najsłabszym
z trzech: strona szkoły zwykle drukuje ten sam numer, więc ukrywanie numeru
przy jednoczesnym linkowaniu do strony, która go publikuje, nie ukrywało nic.

Powód jest wprost handlowy. Drively bierze prowizję od ceny kursu, a numer na
publicznym profilu jest zaproszeniem do ominięcia platformy przez obie strony
naraz. To ta sama konstrukcja, którą KPPJ zapisało w regulaminie współpracy.

**Ścieżka kontaktu przed transakcją to formularz „Zapytaj o kurs"**, ten sam na
profilu publicznym i w wyszukiwarce po zalogowaniu. Szkoła odpowiada kanałem,
który kursant sam zostawił, więc kontakt nie znika, tylko przestaje być
jednostronną publikacją.

**Po zakupie kursant kontaktuje się ze szkołą** przez wiadomości swojego kursu
(„Moje kursy"), a e-mail i telefon szkoły zostają dla kursu, którego wątek jest
tylko do odczytu. Wtedy strony mają już relację i nie ma czego chronić.

- **Dostepnosc ofert** - kursy niedostepne dla danego uzytkownika zostaja widoczne, ale wyszarzone, z wyjasnieniem dlaczego (np. za wczesnie, brak daty urodzenia, wymagana inna kategoria, szkoła nie może jeszcze przyjmować płatności bo jej konto rozliczeniowe czeka na weryfikację). Ta sama zasada obowiazuje przy przejsciu do platnosci - zapisu na niedostepny kurs nie da sie obejsc. Powód niedostępności widać już na ofercie, przed wyborem wariantu i dodatków, a nie dopiero po ostatnim kliknięciu płatności.
- **Wariant i teoria** - przy kursie uzytkownik wybiera wariant (zakres i tempo) oraz osobno sposob realizacji teorii: online, stacjonarnie albo bez teorii. Teoria moze miec doplate lub rabat.
- **Dodatki** - do kursu mozna dokupic uslugi (np. jazdy doszkalajace, badanie lekarskie, wynajem auta na egzamin) z iloscia i progami rabatowymi. Darmowe dodatki sa oznaczone jako "darmowe".
- **Uslugi samodzielne** - szkola moze oferowac uslugi do kupienia niezaleznie od zapisu na kurs. Dziala to jak koszyk: uzytkownik zaznacza uslugi, ustawia ilosci, widzi sume i placi jedna platnoscia. Zalogowany kursant szkoly moze dostac nizsza cene kursanta.

### Profil otwarty spoza aplikacji, który akurat się nie wczyta

Na telefonie profil bywa otwierany linkiem spoza aplikacji (reklama, zapisany
link, powiadomienie), co czyni go korzeniem stosu nawigacji, bez strzałki
powrotu. Gdy szkoła akurat nie istnieje albo wczytanie się nie powiedzie,
ekran błędu obok „Spróbuj ponownie" pokazuje też „Wróć do wyszukiwarki" -
retry nigdy się nie powiedzie dla naprawdę usuniętego rekordu, więc wyjście z
błędu nie może zależeć wyłącznie od niego.

## Opinie

Na profilu jest krotki podglad opinii; pelna lista jest pod "Opinie". Mozna
filtrowac po ocenie (1-5 gwiazdek), kategorii i frazie oraz sortowac po dacie i
ocenie. Nad lista jest wykres rozkladu ocen (5-1 gwiazdek) - klikniecie slupka
filtruje liste po tej ocenie.
