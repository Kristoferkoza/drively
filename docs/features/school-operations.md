# Operacje szkoly

> **Sekcja działa, dwa wyjątki do 2027.** Obie karmi profil publiczny, którego
> nie ma (`PRODUCT.md` §13). Lejek pozyskania liczy wyświetlenia w wyszukiwarce
> i na profilu, a na końcu opłacone zapisy, więc nie ma skąd brać danych.
> Zakładka Zapytania jest kolejką pytań wysyłanych z tego profilu, więc nic do
> niej nie wpada. Dlatego przy wyłączonym marketplace zakładki nie ma w
> operacjach, a jej adres odpowiada jak inne wyłączone trasy pilota; sama
> obsługa kolejki działa i wraca razem z wejściem. Reszta,
> czyli skrzynka spraw, zgłoszenia do starosty i ewidencja, jest sednem pilota.

Sekcja **Szkoly > Operacje** zbiera biezaca prace biura: sprawy wymagajace
reakcji, kursantow czekajacych na instruktora, planowanie pierwszej jazdy,
propozycje przypisan i jazdy do potwierdzenia. Kazda zakladka jest widoczna tylko
dla pracownika z odpowiednim uprawnieniem.

„Do zrobienia” i „Skrzynka” czytaja skrzynke spraw, ktora backend daje tylko
osobie z wgladem w kadre (`staff:view`), wiec bez tego uprawnienia obu zakladek
nie widac. Instruktor bez wgladu w kadre wchodzi z kafla „Operacje” (i z adresu
`/operacje`) prosto na swoje jazdy do potwierdzenia; ta zakladka stoi u niego
pierwsza i nazywa sie „Moje jazdy do potwierdzenia”. Wlasna skrzynka spraw
instruktora przyjdzie po pilocie.

## Do zrobienia

Domyslna zakladka pokazuje kafle z najwazniejszymi sprawami. Kafel **Skrzynka
spraw operacyjnych** jest podgladem: prezentuje kilka najpilniejszych spraw i
prowadzi do pelnej skrzynki. Zakladki nie widzi pracownik bez wgladu w kadre;
wejscie na jej adres przenosi go tam, gdzie moze pracowac.

## Skrzynka spraw

Zakladka **Skrzynka** pokazuje wszystkie sprawy, jakie widzi dany pracownik,
pogrupowane wedlug terminu: **Po terminie**, **Dzis**, **W tym tygodniu**,
**Pozniej**. Sprawy sa uporzadkowane od najpilniejszych: najpierw kubelek, potem
oznaczenie pilnosci, na koncu sam termin.

Kafel **Operacje** w centrum szkoły pokazuje tę samą liczbę spraw i spraw po
terminie, co ta zakładka (`docs/features/school-hub.md`).

Skrzynka pokazuje domyslnie **50 spraw na strone**, bo przy kilkuset sprawach
dziesiec na strone oznaczalo przewijanie stron zamiast czytania. Sprawa
dokumentacji jazdy (brak wpisu albo podpisu) mowi w wierszu **„Jazda z <data>”**
i ile dni minelo od terminu („2 dni po terminie”): grupa sprawy wynika z terminu
przypomnienia, wiec bez daty jazdy sprawa z grupy „Dzisiaj” czytala sie jak
dzisiejsza jazda.

Sprawa bez własnego terminu dostaje **czas na obsługę**, liczony od chwili, w
której powstała, i dopiero po nim trafia do „Po terminie”. Czasy stoją w jednej
tabeli backendu (`HANDLING_TIME` w `selectors/operations_inbox_items.py`):

| Sprawa | Czas na obsługę | Liczony od |
|---|---|---|
| Kurs bez pierwszej jazdy | 3 dni | przypisania instruktora |
| Kursant czeka na instruktora | 2 dni | dnia rozpoczęcia kursu |
| Prośba o dołączenie do kadry | 2 dni | wysłania prośby |
| Korekta wpisu do rozpatrzenia | 2 dni | zgłoszenia korekty |

Termin sprawy (`dueAt`) to koniec czasu na obsługę, a chwila powstania zostaje w
`stateSince`. Karta **Pierwsza jazda** czyta ten sam termin z API, więc karta i
skrzynka w tej samej chwili uznają sprawę za zaległą.

Skrzynka zbiera sprawy z calego panelu - brak dokumentacji jazdy, brak podpisu
wpisu, propozycje instruktora do decyzji, jazdy do rozliczenia, zblizajace sie
egzaminy, konczace sie dokumenty pojazdow i konczace sie orzeczenia lekarskie
kursantow. Kazda pozycja jest klikalna i prowadzi do wlasciwego kontekstu
pracy.

Do skrzynki wracają też sprawy, które czekają na szkołę po cudzym ruchu:

- **Opłacona usługa do realizacji**: zamówienie usługi opłacone, a jeszcze niezrealizowane („Do realizacji” albo „W realizacji”). Wiek liczy się od płatności. Widzi ją osoba z dostępem do finansów, w zakresie oddziałów takim jak lista zamówień. „Zrealizuj usługę” otwiera **Finanse → Zamówienia** z wyszukiwaniem po kupującym.
- **Prośba o dołączenie do kadry**: wiek liczy się od wysłania prośby. Widzi ją osoba, która może rozpatrywać zgłoszenia pracowników. „Rozpatrz prośbę” otwiera listę oczekujących w **Pracownikach**.
- **Zaległa płatność**: kurs ma co najmniej jedną nieopłaconą ratę po terminie. Pozycja podaje zaległą kwotę z rozliczenia kursu (ta sama, co „Zaległość” w harmonogramie rat), a jej termin to najstarsza zaległa rata, więc zawsze jest po terminie. Widzi ją tylko osoba z wglądem w finanse, w zakresie swoich kursantów. „Odnotuj wpłatę” otwiera harmonogram rat na zakładce **Formalności** kursanta; w aplikacji mobilnej pozycja nie ma odnośnika.

**Korekta wpisu do rozpatrzenia** to sprawa dla osoby, ktora moze ja zatwierdzic
albo odrzucic: te sama regula pyta skrzynka i przyciski decyzji (pelny dostep do
dokumentacji w szkole, a pracownik z zakresem oddzialu albo wlasnych jazd tylko w
swoim zakresie). Pozycja nazywa poprawiane pole, a klikniecie otwiera
dokumentacje tej jazdy, gdzie lezy decyzja. Korekta ma dwa dni na decyzję, potem
jest po terminie, bo wstrzymuje wpis w księdze.

Zakladka i karta nazywaja sie **Do potwierdzenia** („rozliczenie” znaczy w
panelu tylko pieniadze); u osoby, ktora prowadzi jazdy bez zarzadzania nimi,
zakladka to **Moje jazdy do potwierdzenia**, a pusta lista mowi „Nie masz
zaleglych jazd”. Wlasciciel i biuro widza w tym miejscu jazdy calej szkoly,
wiec u nich zakladka nazywa sie **Jazdy do potwierdzenia**, a pusta lista
„Brak zaleglych jazd”. Każdy wiersz karty ma przyciski „Zakończ” i
„Nieobecność”, te same okna co w menu jazdy; każdy pokazuje się tylko wtedy,
gdy backend pozwala tej osobie zapisać dany wynik. Po zapisie jazda znika z
karty. Nazwisko na karcie otwiera zakładkę **Jazdy do potwierdzenia** w Lekcjach
z tą jazdą wyróżnioną i przewiniętą do widoku (parametr `jazda`), a nie listę
jazd kursanta. Sprawa „Jazda do potwierdzenia” w skrzynce prowadzi tak samo.
Lista idzie od najstarszej jazdy, więc jazda z karty jest na jej pierwszej
stronie; jazda spoza bieżącej strony otwiera listę bez wyróżnienia.

Karty kolejek (**Kolejka do instruktora**, **Pierwsza jazda**, **Do potwierdzenia**) mają jedną pełną listę: prowadzi do niej przycisk w nagłówku karty i link „+N więcej”. Liczba w „+N więcej” to liczba z backendu, nie długość podglądu. Na „Do zrobienia” karta pokazuje cztery wiersze, a na własnej zakładce całą listę z odpowiedzi. Pełną listą **Pierwszej jazdy** jest lista kursantów z filtrem postępu „Bez pierwszej jazdy”, a **Do potwierdzenia** zakładka **Jazdy do potwierdzenia** w Lekcjach. Każdy wiersz **Pierwszej jazdy** ma przycisk „Zaplanuj”, który otwiera okno planowania na karcie tego kursanta. Na telefonie przycisk pełnej listy stoi pod tytułem karty, a tytuł zawija się między słowami, bez ucinania. Karta **Propozycje instruktora** jest sama swoją zakładką, więc nie ma przycisku pełnej listy; każdy jej wiersz prowadzi do zakładki instruktora na karcie kursanta.

Karta liczy w tym samym zakresie co lista **Jazdy do potwierdzenia** w Jazdach:
właściciel i biuro widzą nierozliczone jazdy całej szkoły (albo swoich
oddziałów), instruktor ze swoim zakresem danych tylko własne. Ta sama liczba
wchodzi do kafla Operacji w centrum szkoły. Stan „Brak zaległych jazd” znaczy
więc, że w tym zakresie nic nie czeka. Lista jazd instruktora do rozliczenia na
ekranie pracy w aplikacji mobilnej zostaje jego własna.

Wiersz skrzynki w panelu nazywa typ sprawy ikoną i tytułem, bez osobnej plakietki typu, która powtarzała tytuł. Plakietka „Pilne” zostaje tylko w kubełkach „W tym tygodniu” i „Później”, przy sprawie z terminem w ciągu doby; w „Po terminie” i „Dzisiaj” mówi to już nagłówek kubełka, a wiersz podaje, ile dni minęło od terminu. **Brak podpisu dokumentacji** prowadzi przyciskiem „Uzupełnij podpis” do dokumentacji tej jazdy (pozycja niesie `lessonUuid`); wpis bez jazdy prowadzi na listę zaległej dokumentacji, tak jak **Brak dokumentacji jazdy**.

Data w wierszu ma podpis. Sprawa z terminem mówi „Termin: <data>”, z godziną tylko wtedy, gdy termin ją ma; termin wzięty z daty w kalendarzu (ważność dokumentu pojazdu, uprawnień instruktora, orzeczenia lekarskiego, zaległa rata) pokazuje samą datę, bo backend oznacza go polem `dueDateOnly`, a jego północ nie jest godziną. **Kursant czeka na instruktora** zamiast terminu mówi, jak długo czeka: „Czeka od 5 dni”, liczone od dnia rozpoczęcia kursu. Gdy instruktor sprawy jest zarazem osobą odpowiedzialną, wiersz wymienia go raz, jako instruktora.

### Filtry i powrot do stanu

Nad lista sa trzy filtry:

- **Termin** - jeden z czterech kubelkow; przy kazdym widac, ile spraw w nim
  czeka. Liczniki dotycza calej skrzynki, nie biezacego filtra, wiec po
  zawezeniu widoku dalej wiadomo, ile spraw zostalo poza nim.
- **Rodzaj sprawy** - rodzaje, ktore sa teraz w skrzynce, z liczba spraw kazdego
  (np. „Zaległa płatność (3)”). Nazwy rodzajow podaje backend (`counts.byType`
  niesie `label`), a w adresie filtr to `rodzaj`. Nieznany rodzaj backend
  odrzuca kodem 400 (`invalid_event_type`), a panel go do backendu nie wysyla.
- **Priorytet** - **Tylko pilne**, czyli sprawy przeterminowane albo z terminem
  w ciagu najblizszej doby. Pilnosc przecina sie z terminami, dlatego jest
  osobnym filtrem, a nie kolejnym kubelkiem.

Filtry i numer strony sa zapisane w adresie strony. Przejscie do sprawy i powrot
przegladarka wraca do tego samego, przefiltrowanego widoku, a link mozna wyslac
wspolpracownikowi.

Dluga lista jest stronicowana. Nagłówek każdego kubełka na liście i na karcie
w przeglądzie operacji podaje, ile spraw kubełek ma po zastosowaniu filtrów na
wszystkich stronach, liczone przez backend, a nie ile z nich zmieściło się na
bieżącej stronie. Przy włączonym „Tylko pilne” nagłówek liczy więc tylko pilne
sprawy kubełka, a filtr **Termin** dalej pokazuje całą skrzynkę.

Gdy filtry nic nie zwracaja, skrzynka mowi wprost,
ze to wynik filtrow, i proponuje ich zmiane - inaczej niz przy naprawde pustej
skrzynce, ktora oznacza, ze nic nie wymaga reakcji.

## Zapytania kursantow

Zakladka **Operacje > Zapytania** to kolejka pytan wyslanych z publicznego
profilu szkoly przez osoby, ktore nie sa jeszcze zapisane. Pelny opis:
[`student-leads.md`](student-leads.md).

## Zadania biura

Zakladka **Operacje > Zadania biura** trzyma sprawy, ktorych skrzynka nie
policzy sama - bo istnieja **tylko dlatego, ze ktos sie na nie umowil**:
"zamowic papier na zaswiadczenia", "oddzwonic do Anny w sprawie zmiany godzin".

Rozdzielenie jest celowe. Skrzynka mowi, **co produkt widzi** w danych; zadania
mowia, **na co sie umowilismy**. Zmieszanie jednego z drugim sprawiloby, ze
ktores zaczyna klamac: wpis wyliczony z danych, ktorego nikt nie moze zamknac,
albo wpis reczny, ktory znika po cichu, gdy zmieni sie stan gdzie indziej.

Zadanie ma tytul, opcjonalna notatke, termin i moze wskazywac **kursanta tej
szkoly** - wskazanie kursanta z innej szkoly jest odrzucane. Statusy sa dwa:
do zrobienia i zrobione. "W toku" byloby trzecim stanem, na ktory nikt nie
reaguje inaczej, a kazda tablica, ktora go ma, konczy z zadaniami parkowanymi
tam miesiacami.

Zadania po terminie sa oznaczone. Zamkniecie i przywrocenie to ta sama akcja z
innym argumentem, wiec pomylka kosztuje jedno klikniecie. Zamknięcie zadania,
które już jest zamknięte (na przykład z drugiej karty z nieświeżym widokiem),
niczego nie zmienia: zostaje czas pierwszego zamknięcia.

## Szybkie akcje w skrzynce

Sprawa, ktora da sie zamknac jednym ruchem, zamyka sie **w skrzynce**, bez
otwierania karty kursanta.

**Kursant czeka na instruktora** - wpis pokazuje, kogo kursant sobie zyczyl, i
pozwala przypisac te osobe jednym klikniecem. Wpis liczy czas oczekiwania od
**daty rozpoczęcia kursu**; dwa dni bez instruktora od tej daty i sprawa jest po
terminie.

„Bez instruktora” znaczy wszędzie to samo: kurs nie ma przypisanego konta
instruktora ani wpisanego ręcznie nazwiska. Tak liczą skrzynka, kolejka, filtr
listy kursantów i jej licznik, kafelek na pulpicie, lejek kursantów i
szacowanie czasu oczekiwania, z jednej definicji w backendzie
(`selectors/enrollment_state.py`), tak samo jak „praktyka wyjeżdżona”.

Gdy kursant nie wskazal nikogo, wiersz nie zgaduje - kieruje na zakladke
**Instruktor** na karcie kursanta, gdzie wybor jest decyzja, a nie klikniecem.
Tak samo dziala "Wybierz innego".

Po przypisaniu wpis znika ze skrzynki, bo skrzynka czyta stan zrodlowy, a nie
wlasna liste zadan.

**Kurs bez pierwszej jazdy** - kursant ma juz instruktora, ale praktyka sie nie
zaczela. Wpis liczy czas od **przypisania instruktora**, nie od zapisu na kurs:
zanim kursant ma kogos, kto go uczy, sprawa jest tym drugim wpisem, a dwa wiersze
o jednym problemie liczylyby te sama prace dwa razy. Po trzech dniach od
przypisania sprawa jest po terminie, a plakietka na karcie **Pierwsza jazda**
robi się czerwona w tej samej chwili.

Ta akcja **nie jest jednym klikniecem i nie udaje, ze jest**: zaplanowanie jazdy
to termin, pojazd i instruktor. Przycisk otwiera od razu okno planowania na
karcie kursanta, zamiast zostawiac biuro na poczatku tej samej sciezki.

**Wygasający dokument pojazdu** - „Uzupełnij terminy pojazdu” otwiera listę
pojazdów od razu z oknem edycji tego pojazdu, w którym zmienia się daty
przeglądu, OC i AC, więc biuro nie szuka auta na liście. Pojazd, którego na
liście już nie ma, otwiera samą listę.

Ta sama sprawa powstaje, gdy pojazd nie ma daty przeglądu albo OC: tytuł mówi
wtedy „Brak daty przeglądu” albo „Brak daty OC”, sprawa nie ma terminu i stoi
w koszyku „Później”, na końcu spraw bez daty. Brak daty AC nie jest sprawą, bo
AC jest opcjonalne.

## Zakres pracownika

Skrzynka pokazuje wylacznie sprawy z uprawnien danego pracownika: typ sprawy,
ktorego nie wolno mu ogladac, nie pojawia sie wcale. Skrzynka wymaga wgladu w
kadre, wiec instruktor bez niego jej nie widzi; swoje zalegle jazdy ma na
zakladce „Moje jazdy do potwierdzenia”.

Kończące się dokumenty pojazdów obejmują te same auta, co lista floty: wszystkie
poza wycofanymi, więc także auto w serwisie, a pracownik z zakresem oddziału
widzi tylko auta swoich oddziałów. Skrzynka i raport floty biorą listę
dokumentów (przegląd, OC, AC) i zakres floty z jednego miejsca w backendzie.

„Jazda do potwierdzenia” obejmuje te same jazdy co lista „Jazdy do
potwierdzenia”: całej szkoły, oddziałów pracownika albo jego własne. „Zbliżający
się egzamin” i „Propozycja instruktora bez odpowiedzi”, w skrzynce i na karcie
propozycji w centrum szkoły, obejmują tylko kursantów z zakresu pracownika, tak
jak listy egzaminów i kursantów. Biuro jednego oddziału nie widzi więc jazd,
egzaminów ani propozycji z innego oddziału, a liczniki skrzynki i kafel w
centrum szkoły liczą te same sprawy, które skrzynka pokazuje.

Zadania biura i zapytania kandydatów mają oddział. Zadanie trafia do oddziału
wskazanego przez pracownika, który je założył: formularz pyta o oddział tylko
wtedy, gdy pracownik ma więcej niż jeden, a oddział spoza jego zasięgu jest
odrzucany. Pracownik jednego oddziału nie widzi tego pola, bo nie ma z czego
wybierać. Dzięki temu pracownik z zakresem oddziałów widzi zadania swoich
oddziałów, a nie całej szkoły, i nie gubi zadania, które sam założył.
Zapytanie z publicznego formularza nie ma oddziału, bo formularz o oddziałach nie wie, i taki pusty oddział znaczy
„widzi cała szkoła", nie „oddział domyślny"; to samo dotyczy zadania bez
oddziału. Pracownik z zakresem całej szkoły widzi wszystko jak dotąd.


## Zgloszenia do starosty

Zakladka **Operacje > Zgloszenia** przygotowuje dokumenty, ktore szkola musi
zlozyc staroscie na podstawie art. 27 ustawy o kierujacych pojazdami:

- **listę uczestników z terminem pierwszych zajęć** (art. 27 ust. 1 pkt 1)
  jednego naboru: biuro wybiera dzień, w którym nabór się zaczął (parametr
  `naborOd` w adresie, `intakeFrom` w API), i opcjonalnie dzień, do którego
  trwał (`naborDo`, `intakeTo`), domyślnie ten sam. Lista obejmuje kursantów z
  aktywnym kursem rozpoczętym w tych dniach, z kategorią i datą rozpoczęcia, oraz
  pierwsze zajęcia teoretyczne od początku naboru wraz z miejscem. Kursant
  zapisany z wyprzedzeniem na późniejszy nabór nie trafia więc na listę
  wcześniejszego. Nagłówek powtarza oba dni naboru i liczbę osób z listy. Bez daty lista obejmuje wszystkich aktywnych
  kursantów i najbliższe zajęcia od dziś, a ekran i wydruk ostrzegają, że w tej
  postaci dokumentu nie da się złożyć,
- **roczne sprawozdanie o przeprowadzonych kursach** (art. 27 ust. 1 pkt 6):
  zestawienie kursów rozpoczętych i zakończonych w danym roku, w podziale na
  kategorie, składane do 31 stycznia roku następnego. Karta podaje termin pełną
  datą („termin złożenia: 31.01.2027” dla roku 2026). Domyślnie pokazuje rok
  poprzedni, czyli ten, za który przypada najbliższe sprawozdanie, a pole „Rok
  sprawozdania” (parametr `rok` w adresie, `year` w API) pozwala wybrać rok
  bieżący, w którym liczby jeszcze rosną, albo wcześniejszy rok z kursami szkoły.
  Listę lat i termin wyznacza backend.

Zgloszenia z terminami egzaminow wewnetrznych (dawny pkt 3) i danymi
uczestnikow po zakonczeniu kursu (dawny pkt 4) zostaly usuniete: oba przepisy
sa dzis uchylone w ustawie o kierujacych pojazdami, a drugi z nich dodatkowo
ujawnial staroscie PESEL, date i miejsce urodzenia oraz adres absolwenta bez
waznej podstawy prawnej.

Produkt **generuje dokument, nie wysyla go** - to ta sama decyzja co przy PKK:
nie udajemy integracji, ktorej nie ma. Obie sekcje mozna wydrukowac albo zapisac
jako PDF; w wydruku znika nawigacja i przyciski.

Oba zgłoszenia, tak jak książka ewidencji, wymagają zakresu danych całej szkoły:
pracownik z zakresem oddziałów albo własnych kursantów dostaje odmowę z nazwanym
powodem. Uzasadnienie tej decyzji jest przy opisie zakresu w
`docs/features/school-students.md`.

Gdy szkola nie ma jeszcze zaplanowanych zajec teoretycznych, dokument mowi o tym
wprost zamiast podawac wymyslona date.

Sprawozdanie roczne liczy sie **z dat zapisow**, a nie z osobnego rejestru:
kurs, ktory sie zaczal, po prostu sie zaczal, a drugie miejsce na te sama
informacje byloby tylko drugim miejscem, w ktorym moze sie rozjechac. Kurs
trwajacy na przelomie roku jest **rozpoczety i jeszcze niezakonczony** - i tak
jest pokazany, zamiast na sile domykac go w statystyce.

## Ksiazka ewidencji osob szkolonych

Zakladka **Operacje > Ksiazka ewidencji** prowadzi rejestr osob szkolonych
wymagany § 6 rozporzadzenia szkoleniowego. Wpis powstaje z chwila zapisania
kursanta na kurs i zawiera liczbe porzadkowa, imie i nazwisko, date urodzenia,
numer PKK, zakres szkolenia, date rozpoczecia, instruktora wraz z jego numerem
ewidencyjnym, liczbe zrealizowanych godzin oraz date i powod zakonczenia.

Ksiazka **nie jest osobna tabela do wypelniania** - wynika z danych, ktore
szkola juz prowadzi. Kurs zamkniety pokazuje godziny, numer porzadkowy, numer PKK, dane
kursanta i instruktora z chwili zamkniecia (§ 17) - zamkniety wpis juz sie nie
zmienia, nawet gdy kursant zmieni potem nazwisko na koncie albo do kursu
zostanie przypisany inny instruktor. Kurs w toku pokazuje stan biezacy i jest
tak oznaczony, zeby nikt nie odczytal biezacego licznika jako wpisu koncowego.

Godziny zrealizowane liczą w sobie także jazdy odbyte z pakietu godzin
kupionego w trakcie kursu (dopasowane do niego po kursancie, szkole i
kategorii), nie tylko jazdy zaplanowane bezpośrednio w ramach kursu -
jazda doszkalająca kupiona w trakcie kursu jest godziną szkolenia w
rozumieniu § 17. Nadwyżka ponad plan kursu zostaje widoczna, nie jest
ucinana do liczby godzin z planu.

Zatwierdzona korekta liczby jednostek praktycznych na zamkniętej karcie jazdy
przesuwa też liczbę godzin zrealizowanych o dokładnie tę różnicę, więc kurs w
toku widzi poprawioną liczbę od razu, bez dodatkowego kroku. Korekta jest
możliwa tylko dla kursu wciąż otwartego - po zamknięciu wpis w książce jest
zamrożony (§ 17) i nie ma już czego przesuwać.

Numeracja biegnie **w obrębie rocznika rozpoczęcia**, tak jak w papierowej
książce prowadzonej rocznikami. Numer nadaje **zamknięcie kursu**: kurs dostaje
kolejny numer swojego rocznika w kolejności zamykania, nie dat rozpoczęcia, więc
kurs dopisany później z wcześniejszą datą rozpoczęcia nie powtórzy numeru już
wydrukowanego. Kurs w toku pokazuje numer podglądowy, następny po zamkniętych
wpisach rocznika; może się on zmienić, gdy wcześniej zamknie się inny kurs.
W obrębie szkoły i rocznika żaden numer nie powtarza się ani przed zamknięciem,
ani po nim (pilnuje tego też baza danych), a wpisy rocznika stoją w kolejności
numerów. Numer wpisu nie zmienia się po przełączeniu widoku na pojedynczy rocznik
ani, dla wpisu zamkniętego, w czasie.

Tozsamosc kursanta identyfikuje **data urodzenia, nie PESEL** - § 6 pyta o date,
a produkt nie zbiera numeru, ktory musialby potem chronic przez dziesiec lat.

Ksiazke prowadzi szkola, wiec zakladke widzi pracownik zarzadzajacy kursantami;
instruktor jej nie otwiera, bo jego zakres obejmuje wylacznie wlasnych kursantow.
Dokument mozna wydrukowac albo zapisac jako PDF.

Pole „Szukaj osoby” (parametr `szukaj` w adresie) zawęża widok do wpisów, których
imię i nazwisko pasuje do wpisanego tekstu, także wpisanego bez polskich liter.
Wpis zachowuje swój numer porządkowy, a filtr działa na wpisach już pobranych,
bez zmiany API.


## Analityka szkoly

Zakladka **Analityka i raporty** odpowiada na cztery pytania, ktore wlasciciel
szkoly zadaje naprawde:

- **czy przybywa kursantow** - nowe zapisy w kolejnych miesiacach,
- **czy auta pracuja** - zrealizowane jazdy w miesiacach,
- **czy pieniadze wplywaja** - wplacone raty i zaleglosc (tylko dla dostepu do
  finansow); obie kwoty sa **lacznie**, od poczatku, i tak sa podpisane
  („Wplacone raty lacznie”, „Pozostalo do zaplaty lacznie”). Kafel finansow w
  centrum szkoly pokazuje za to **biezacy miesiac** („Wplywy w tym miesiacu”,
  „Zapisy w tym miesiacu”), wiec obu liczb nie da sie wziac za ten sam okres,
- **gdzie stoja kursanci** - aktywne kursy wedlug postepu praktyki.

Strona zaczyna się od **kafli z odpowiedziami**: niedobór godzin na najbliższe
tygodnie, wpisy po terminie (wpisy z okna raportu czasu obsługi, które dłużej
niż cel czekają na zamknięcie) i należności po terminie. Kafel przepisuje liczbę z
raportu niżej i otwiera go kliknięciem, a raport, którego czytający nie widzi,
nie ma też kafla. Za kaflami stoją najważniejsze liczby i wykresy, a dopiero za
nimi lejki i raporty szczegółowe, które te liczby objaśniają.

Wykresow jest **kilka, nie kilkanascie**. Tablica dwudziestu paneli, ktorej nikt
nie czyta, jest gorsza od czterech liczb, na ktore ktos reaguje.

Kazdy wykres ma **tabele z tymi samymi liczbami** - dane musza byc dostepne bez
odczytywania ksztaltu slupka.

Wykresy miesieczne (zapisy i jazdy) maja zawsze **dwanascie punktow**: od
miesiaca sprzed jedenastu miesiecy do biezacego, a miesiac bez zapisow albo jazd
to zero, a nie dziura. Okno konczy sie dzisiaj, wiec data rozpoczecia wpisana w
przyszlosc nie tworzy na wykresie wlasnego miesiaca.

Kurs zamkniety nie pojawia sie w podziale wedlug postepu: kurs, ktory sie
skonczyl, nie stoi w miejscu.

### Skad biora sie kursanci

Pod wykresami stoi lejek pozyskania: ile osob **zobaczylo szkole w wynikach**,
ile **otworzylo jej profil**, ile **otworzylo oferte** i ile **oplacilo zapis**.
Przy kazdym kroku procent liczony jest od kroku **powyzej**, bo „polowa osob,
ktore otworzyly oferte, zaplacila" to zdanie, na ktore da sie zareagowac, a ten
sam wynik odniesiony do szczytu lejka ukrywa, ktory krok przecieka.

**Szkola widzi wylacznie swoje liczby.** Nie ma zadnego porownania z rynkiem ani
sredniej dla miasta - przy kilkunastu szkolach w miescie srednia bywa odwracalna
do pojedynczego konkurenta (rozstrzygniecie wlasciciela z 31.07.2026).

Liczymy **osoby, nie odslony**: ta sama osoba odswiezajaca profil to jedno
otwarcie. Ostatni krok pochodzi z **oplaconych zapisow**, nie z pomiaru w
przegladarce - platnosc jest w ksiegach, a licznik w przegladarce da sie
zablokowac. Kursant, ktorego szkola dopisala sama, nie jest liczony: nie
przeszedl tej drogi.

Gdy w oknie nie ma zadnego zapisanego kroku, sekcja mowi **„nie mamy jeszcze
pomiaru"**, a nie pokazuje czterech zer - brak odpowiedzi to nie to samo, co
odpowiedz „nikt nie przyszedl".

### Od zapytania do egzaminu

Drugi lejek zaczyna sie tam, gdzie tamten sie konczy, i sledzi **wlasnych
kursantow szkoly**: zapytanie, zapis, pierwsza jazda, egzamin panstwowy. Domyslne
okno to rok, bo tyle mniej wiecej trwa droga, ktora mierzy - trzydziestodniowe
okno pokazywaloby zapasc na egzaminie, ktora bylaby kalendarzem, a nie szkola.

Kroki od zapisu w dol to **ta sama grupa osob**, liczona coraz dalej. Zapytanie
stoi osobno i jest tak podpisane: lead nie ma konta, wiec nie da sie go
przesledzic do zapisu, a narysowanie jednego ciaglego lejka twierdziloby, ze
zmierzylismy konwersje, ktorej nikt nie zmierzyl.

Co liczy sie jako krok:

- **pierwsza jazda** - jazda ze statusem „zakonczona"; odwolana sie nie liczy,
- **egzamin panstwowy** - egzamin WORD **zdany albo niezdany**, czyli taki,
  ktory ktos naprawde zdawal. Termin w kalendarzu to plan, nie egzamin.
  Egzamin wewnetrzny to inny etap i tu sie nie liczy.

**Przerwane kursy** (churn) to zamkniecia z powodem „szkolenie przerwane" z
`KUR-03` - ukonczenie kursu nie jest rezygnacja. Osobno pokazujemy, ile z nich
przerwano **przed pierwsza jazda**: ktos, kto zaplacil i nigdy nie usiadl za
kierownica, to inny problem niz ktos, kto odpuscil w polowie.

### Siedem dalszych raportów

Pod dwoma lejkami zakładka pokazuje jeszcze siedem sekcji, każda odpowiada na
własne, wąskie pytanie:

- **etap kursu** - na jakim etapie stoi dziś każdy otwarty kurs, jak długo tam
  stoi i które z nich stoją zbyt długo,
- **czas obsługi i SLA** - jak długo szkoła każe czekać w każdym miejscu,
  gdzie ktoś na nią czeka, i jak często to trwa za długo; liczy tylko sprawy
  rozpoczęte w oknie raportu i mówi to w opisie, bo „Wciąż czeka” różni się
  przez to od etapów kursu, które obejmują każdy otwarty kurs; „Wciąż czeka”
  przy dokumentacji prowadzi do listy „Do uzupełnienia”,
- **planowanie pojemności** - czy w najbliższych tygodniach szkoła ma dość
  godzin instruktorskich na to, co już obiecała kursantom, a jeśli nie, o ile
  brakuje,
- **jakość i opinie** - czy średnia ocen rośnie czy spada, ile nowych opinii
  przybywa, ile ma komentarz i jak wypadają poszczególne kategorie względem
  siebie,
- **flota** - co faktycznie zrobił każdy pojazd, które stoją bezczynnie i
  którym kończą się dokumenty, z datą terminu i liczbą dni („do 16.10.2026
  (zostało 13 dni)”, „do 14.10.2026 (2 dni po terminie)”); raport liczy w zasięgu czytającego, więc
  pracownik z zasięgiem oddziałów widzi auta i jazdy swoich oddziałów, tak jak
  na liście pojazdów, a z zasięgiem własnym swoje jazdy,
- **raport dokumentacji** - które odbyte jazdy nie mają wpisu, które wpisy są
  bez podpisu, które kursy są gotowe do eksportu i gdzie są luki; „Wpisy bez
  podpisu” prowadzą do listy „Do uzupełnienia”, a nazwisko w „Braki według
  instruktora” do tej listy zawężonej do instruktora (link widzi tylko ten,
  kto może otworzyć listę); sekcja tłumaczy, czemu jej liczba różni się od
  „Wciąż czeka” w czasie obsługi (tam liczą się wpisy niezamknięte, także z
  kompletem podpisów) i od listy (ta obejmuje wpisy z każdej daty),
- **należności według wieku** (tylko dla dostępu do finansów) - ile szkoła
  jest winna, jak stara jest każda część zaległości i ilu kursantów dotyczy.

Sekcje renderują się zawsze, gdy backend nie odmówił dostępu; jedyna z nich
bramkowana osobnym uprawnieniem to należności, które bez „Finanse: podgląd"
pokazują komunikat o braku dostępu zamiast liczb.

Poza tym, co opisane wyżej, reszta poczeka na sygnał, że jest potrzebna:
raport cykliczny konfigurowalny przez szkołę, eksport analityki do pliku (aż
poproszą o niego szkoły) i osobny warehouse analityczny.

## Skrzynka operacyjna w aplikacji mobilnej

Pracownik otwiera **Do zrobienia w szkole** z ekranu startowego szkoły.
Sprawy są pogrupowane w kubełki backendu, przeterminowane, pilne, dziś, w
tym tygodniu, później, i **w tej kolejności**.

Kolejność jest decyzją, nie sortowaniem po dacie. Sprawa przeterminowana i
sprawa „na później" to dwie różne ilości kłopotu; ułożenie ich po dacie
zakopałoby pierwszą pod drugą.

**Kubełek pusty w ogóle nie ma nagłówka.** Widoczne, ale puste
„Po terminie" czyta się jak sekcja, która się zepsuła, brak nagłówka
jest dobrą wiadomością.

Wiersz prowadzi tam, gdzie sprawę da się załatwić, **jeśli ten build ma taki
ekran**. Reszta zostaje nieklikalna: wiersz, który nigdzie nie prowadzi, jest
lepszy niż wiersz prowadzący na pusty ekran.

Cel wynika z **typu zdarzenia**, tak jak w panelu web, bo sam typ obiektu nie
odróżnia jazdy do rozliczenia od jazdy, której korekta czeka w dokumentacji:

| Zdarzenie | Ekran |
|---|---|
| kursant czeka na instruktora, kurs bez pierwszej jazdy, kończy się orzeczenie lekarskie | karta kursanta |
| propozycja instruktora bez odpowiedzi | karta kursanta, którego dotyczy |
| jazda do rozliczenia | jazda |
| korekta wpisu do rozpatrzenia | dokumentacja tej jazdy |
| brak dokumentacji albo podpisu | lista zaległej dokumentacji |
| kończy się dokument pojazdu | pojazd |
| kończą się uprawnienia instruktora | karta pracownika |
| zbliżający się egzamin | brak, aplikacja nie ma ekranu egzaminów szkoły |
| opłacona usługa do realizacji, prośba o dołączenie do kadry | brak, aplikacja nie ma ekranu zamówień ani zgłoszeń pracowników |

Test mapy w aplikacji czyta rejestr dostawców skrzynki z backendu, więc nowe
zdarzenie bez decyzji o ekranie (albo o jego braku) nie przejdzie.

### Kolejki i szybkie akcje

Kubełki odpowiadają na pytanie „jak bardzo się spóźniło". **Kolejki**
odpowiadają na „jaki to rodzaj pracy": przypisania, dokumenty, jazdy. Jedno nie
zastępuje drugiego, pracownik porządkujący papiery nie chce mieszać w to
przypisań, choćby były najbardziej przeterminowane.

Filtr, którego aplikacja nie zna, pokazuje **wszystko**, nie nic. Filtr, który
po cichu opróżnia listę, czyta się jak „brak roboty", a tego ten ekran nie może
powiedzieć nieprawdziwie.

Nagłówek kubełka podaje, jak w webie, liczbę spraw w całym kubełku z backendu,
nie tylko z pobranej strony (ta ma najwyżej 100 wierszy). Kolejka filtruje na
telefonie tylko pobraną stronę, więc przy wybranej kolejce nagłówek liczy wiersze
z tej strony, a gdy strona nie mieści całego kubełka, mówi „co najmniej N”.

**Jedna szybka akcja: wycofanie wiszącej propozycji instruktora.** Kwalifikuje
się, bo wiersz niesie całą decyzję (czyja propozycja, jak długo wisi), a
wycofanie jest odwracalne, szkoła proponuje ponownie.

Propozycja, której minął termin, przestaje wisieć w tej samej chwili wszędzie:
w skrzynce, na pulpicie, w kolejce kursantów i na ich kartach, także zanim
system zapisze ją jako wygasłą. Regułę trzyma jedno miejsce backendu.

Świadomie **nie ma** akceptacji dokumentu ani przypisania instruktora jednym
dotknięciem. Pierwsze byłoby oceną pliku, którego z tego ekranu nikt nie
otworzył; drugie wymaga wyboru osoby z listy. Oba zostają tam, gdzie jest
kontekst, wiersz do nich prowadzi.

Akcja jest oferowana tylko wtedy, gdy pozycja ma `enrollmentUuid`. Każdy zapis
w tej domenie adresuje się przez zapis na kurs, więc bez niego przycisk
kończyłby się 404, a przycisk, który nie działa, jest gorszy od jego braku.

### Zadania biura na telefonie

Skrzynka mówi, **co produkt widzi** w danych; zadania mówią, **na co się
umówiliśmy**. Żadne nie generuje drugiego, więc zadania mają na telefonie
własne wejście, ze skrzynki, i tylko dla kogoś, kto może zarządzać kursantami
(to lista, z której pracuje biuro, a jej wiersze nazywają kursantów).

Ekran pokazuje dwa liczniki z backendu (otwarte, po terminie), listę zadań i
przełącznik **Zrobione**. Odhaczenie i przywrócenie to ta sama akcja z innym
argumentem, więc pomyłka kosztuje jedno dotknięcie.

**Odhaczenie nie skreśla wiersza lokalnie.** Backend odsyła całą listę razem z
licznikami, a ekran przerysowuje się z jego odpowiedzi: dwie osoby czyszczące tę
samą kolejkę na dwóch telefonach widzą jedną prawdę, a nie dwie optymistyczne.

Termin dostaje własną linię tylko wtedy, gdy istnieje. Zadanie bez terminu nie
jest spóźnione i nie może tak wyglądać.

Nad listą stoi formularz **Dodaj zadanie** (tytuł wymagany, notatka i termin
opcjonalne): telefon jest dokładnie tym urządzeniem, które jest pod ręką w
momencie, gdy ktoś się na coś umówił, więc zapisanie sprawy nie może czekać na
powrót do komputera. Zapisanie odświeża oba warianty listy (z i bez zrobionych),
bo backend zawsze odpowiada widokiem otwartych zadań.

### Zapytania na telefonie

Zapytania to jedyna kolejka szkoły dotycząca kogoś, kogo szkoła **jeszcze nie
ma**. Czekanie kosztuje tu klienta, a nie reklamację: osoba, która wysłała
pytanie, zadaje je równolegle trzem innym szkołom.

Dlatego telefon dostaje to, czego biurko nie potrzebuje: **telefon i e-mail jako
przyciski**, obok statusu przesuwanego jednym dotknięciem. Kursant zostawił
dokładnie jeden kanał, więc jest on jedno dotknięcie od wiersza.

Statusy są trzy, tak jak na webie: nowe, skontaktowano się, zamknięte.
Zamknięcie i ponowne otwarcie to ta sama akcja z innym argumentem. Zapytanie
czekające na miejsce w konkretnej ofercie jest odróżnione od zwykłego pytania,
bo tylko jedno z nich kończy się oddzwonieniem.

Nagłówek pokazuje dwa liczniki z backendu, a każda zmiana statusu odsyła całą
listę razem z nimi, ekran nigdy nie trzyma liczby, której serwer nie ma.

### Kubełki, kolejki i „Inne"

Kolejek jest sześć plus „Wszystko": przypisania, dokumenty, jazdy, egzaminy,
terminy (wygasające dokumenty pojazdu, uprawnienia instruktora i orzeczenie
lekarskie kursanta) oraz **Inne**.

„Terminy" łączą trzy różne obiekty, bo to jeden rodzaj pracy: data kończy się na
dokumencie i nie można już z nim uczyć.

**„Inne" jest dopełnieniem, nie listą.** Pokazuje wszystko, czego nie zabrała
żadna nazwana kolejka, więc typ zdarzenia dodany jutro po stronie backendu
pojawia się pod filtrem rodzaju pracy, a nie wyłącznie pod „Wszystko". Wiersz,
którego nie pokazuje żaden filtr, dla osoby czyszczącej kolejkę po prostu nie
istnieje.

Pokrycia pilnuje test, który czyta typy zdarzeń wprost z rejestru providerów
backendu: każdy należy do dokładnie jednej nazwanej kolejki albo jest na krótkiej
liście typów celowo zostawionych w „Inne". Są na niej zaległa płatność, usługa do
realizacji i prośba o dołączenie do kadry, bo żadna nazwana kolejka nie opisuje
tej pracy. Nowy typ w rejestrze czerwieni test, dopóki ktoś nie wskaże mu miejsca.
