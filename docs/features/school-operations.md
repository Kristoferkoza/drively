# Operacje szkoły

> **Sekcja działa, z dwoma wyjątkami.** Oba zasila profil publiczny, domyślnie
> wyłączony (`PRODUCT.md` §13). Lejek pozyskania liczy wyświetlenia w wyszukiwarce
> i na profilu, a na końcu opłacone zapisy, więc nie ma skąd brać danych.
> Zakładka Zapytania jest kolejką pytań wysyłanych z tego profilu, więc nic do
> niej nie wpada. Dlatego przy wyłączonym marketplace zakładki nie ma w
> operacjach, a jej adres odpowiada jak inne wyłączone trasy pilota; sama
> obsługa kolejki działa i wraca razem z wejściem. Reszta,
> czyli skrzynka spraw, zgłoszenia do starosty i ewidencja, jest sednem pilota.

Sekcja **Szkoły > Operacje** zbiera bieżącą pracę biura: sprawy wymagające
reakcji, kursantów czekających na instruktora, planowanie pierwszej jazdy,
propozycje przypisań i jazdy do potwierdzenia. Każda zakładka jest widoczna tylko
dla pracownika z odpowiednim uprawnieniem.

„Do zrobienia” i „Skrzynka” czytają skrzynkę spraw, która backend daje tylko
osobie z wglądem w kadrę (`staff:view`), więc bez tego uprawnienia obu zakładek
nie widać. Instruktor bez wglądu w kadrę wchodzi z kafla „Operacje” (i z adresu
`/operacje`) prosto na swoje jazdy do potwierdzenia; ta zakładka stoi u niego
pierwsza i nazywa się „Moje jazdy do potwierdzenia”. Własna skrzynka spraw
instruktora przyjdzie po pilocie.

## Do zrobienia

Domyślna zakładka pokazuje kafle z najważniejszymi sprawami. Kafel **Skrzynka
spraw operacyjnych** jest podglądem: prezentuje kilka najpilniejszych spraw i
prowadzi do pełnej skrzynki. Zakładki nie widzi pracownik bez wglądu w kadrę;
wejście na jej adres przenosi go tam, gdzie może pracować.

## Skrzynka spraw

Zakładka **Skrzynka** pokazuje wszystkie sprawy, jakie widzi dany pracownik,
pogrupowane według terminu: **Po terminie**, **Dziś**, **W tym tygodniu**,
**Później**. Sprawy są uporządkowane od najpilniejszych: najpierw kubełek, potem
oznaczenie pilności, na końcu sam termin.

Kafel **Operacje** w centrum szkoły pokazuje tę samą liczbę spraw i spraw po
terminie, co ta zakładka (`docs/features/school-hub.md`).

Skrzynka pokazuje domyślnie **50 spraw na stronę**, bo przy kilkuset sprawach
dziesięć na stronę oznaczało przewijanie stron zamiast czytania. Sprawa
dokumentacji jazdy (brak wpisu albo podpisu) mówi w wierszu **„Jazda z <data>”**
i ile dni minęło od terminu („2 dni po terminie”): grupa sprawy wynika z terminu
przypomnienia, więc bez daty jazdy sprawa z grupy „Dzisiaj” czytała się jak
dzisiejsza jazda.

Sprawa bez własnego terminu dostaje **czas na obsługę**, liczony od chwili, w
której powstała, i dopiero po nim trafia do „Po terminie”. Czasy stoją w jednej
tabeli backendu (`HANDLING_TIME` w `selectors/operations_inbox_items.py`):

| Sprawa                        | Czas na obsługę | Liczony od              |
| ----------------------------- | --------------- | ----------------------- |
| Kurs bez pierwszej jazdy      | 3 dni           | przypisania instruktora |
| Kursant czeka na instruktora  | 2 dni           | dnia rozpoczęcia kursu  |
| Prośba o dołączenie do kadry  | 2 dni           | wysłania prośby         |
| Korekta wpisu do rozpatrzenia | 2 dni           | zgłoszenia korekty      |

Termin sprawy (`dueAt`) to koniec czasu na obsługę, a chwila powstania zostaje w
`stateSince`. Karta **Pierwsza jazda** czyta ten sam termin z API, więc karta i
skrzynka w tej samej chwili uznają sprawę za zaległą.

Skrzynka zbiera sprawy z całego panelu - brak dokumentacji jazdy, brak podpisu
wpisu, propozycje instruktora do decyzji, jazdy do rozliczenia, zbliżające się
egzaminy, kończące się dokumenty pojazdów i kończące się orzeczenia lekarskie
kursantów. Każda pozycja jest klikalna i prowadzi do właściwego kontekstu
pracy.

Do skrzynki wracają też sprawy, które czekają na szkołę po cudzym ruchu:

- **Opłacona usługa do realizacji**: zamówienie usługi opłacone, a jeszcze niezrealizowane („Do realizacji” albo „W realizacji”). Wiek liczy się od płatności. Widzi ją osoba z dostępem do finansów, w zakresie oddziałów takim jak lista zamówień. „Zrealizuj usługę” otwiera **Finanse → Zamówienia** z wyszukiwaniem po kupującym.
- **Prośba o dołączenie do kadry**: wiek liczy się od wysłania prośby. Widzi ją osoba, która może rozpatrywać zgłoszenia pracowników. „Rozpatrz prośbę” otwiera listę oczekujących w **Pracownikach**.
- **Zaległa płatność**: kurs ma co najmniej jedną nieopłaconą ratę po terminie. Pozycja podaje zaległą kwotę z rozliczenia kursu (ta sama, co „Zaległość” w harmonogramie rat), a jej termin to najstarsza zaległa rata, więc zawsze jest po terminie. Widzi ją tylko osoba z wglądem w finanse, w zakresie swoich kursantów. „Odnotuj wpłatę” otwiera harmonogram rat na zakładce **Formalności** kursanta; w aplikacji mobilnej pozycja nie ma odnośnika.

**Korekta wpisu do rozpatrzenia** to sprawa dla osoby, która może ją zatwierdzić
albo odrzucić: tę samą regułę pyta skrzynka i przyciski decyzji (pełny dostęp do
dokumentacji w szkole, a pracownik z zakresem oddziału albo własnych jazd tylko w
swoim zakresie). Pozycja nazywa poprawiane pole, a kliknięcie otwiera
dokumentację tej jazdy, gdzie leży decyzja. Korekta ma dwa dni na decyzję, potem
jest po terminie, bo wstrzymuje wpis w księdze.

Zakładka i karta nazywają się **Do potwierdzenia** („rozliczenie” znaczy w
panelu tylko pieniądze); u osoby, która prowadzi jazdy bez zarządzania nimi,
zakładka to **Moje jazdy do potwierdzenia**, a pusta lista mówi „Nie masz
zaległych jazd”. Właściciel i biuro widzą w tym miejscu jazdy całej szkoły,
więc u nich zakładka nazywa się **Jazdy do potwierdzenia**, a pusta lista
„Brak zaległych jazd”. Każdy wiersz karty ma przyciski „Zakończ” i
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

### Filtry i powrót do stanu

Nad listą są trzy filtry:

- **Termin** - jeden z czterech kubełków; przy każdym widać, ile spraw w nim
  czeka. Liczniki dotyczą całej skrzynki, nie bieżącego filtra, więc po
  zawężeniu widoku dalej wiadomo, ile spraw zostało poza nim.
- **Rodzaj sprawy** - rodzaje, które są teraz w skrzynce, z liczbą spraw każdego
  (np. „Zaległa płatność (3)”). Nazwy rodzajów podaje backend (`counts.byType`
  niesie `label`), a w adresie filtr to `rodzaj`. Nieznany rodzaj backend
  odrzuca kodem 400 (`invalid_event_type`), a panel go do backendu nie wysyła.
- **Priorytet** - **Tylko pilne**, czyli sprawy przeterminowane albo z terminem
  w ciągu najbliższej doby. Pilność przecina się z terminami, dlatego jest
  osobnym filtrem, a nie kolejnym kubełkiem.

Filtry i numer strony są zapisane w adresie strony. Przejście do sprawy i powrót
przeglądarka wraca do tego samego, przefiltrowanego widoku, a link można wysłać
współpracownikowi.

Długa lista jest stronicowana. Nagłówek każdego kubełka na liście i na karcie
w przeglądzie operacji podaje, ile spraw kubełek ma po zastosowaniu filtrów na
wszystkich stronach, liczone przez backend, a nie ile z nich zmieściło się na
bieżącej stronie. Przy włączonym „Tylko pilne” nagłówek liczy więc tylko pilne
sprawy kubełka, a filtr **Termin** dalej pokazuje całą skrzynkę.

Gdy filtry nic nie zwracają, skrzynka mówi wprost,
ze to wynik filtrów, i proponuje ich zmianę - inaczej niż przy naprawdę pustej
skrzynce, która oznacza, że nic nie wymaga reakcji.

## Zapytania kursantów

Zakładka **Operacje > Zapytania** to kolejka pytań wysłanych z publicznego
profilu szkoły przez osoby, które nie są jeszcze zapisane. Pełny opis:
[`student-leads.md`](student-leads.md).

## Zadania biura

Zakładka **Operacje > Zadania biura** trzyma sprawy, których skrzynka nie
policzy sama - bo istnieją **tylko dlatego, że ktoś się na nie umówił**:
"zamówić papier na zaświadczenia", "oddzwonić do Anny w sprawie zmiany godzin".

Rozdzielenie jest celowe. Skrzynka mówi, **co produkt widzi** w danych; zadania
mówią, **na co się umówiliśmy**. Zmieszanie jednego z drugim sprawiłoby, że
któreś zaczyna kłamać: wpis wyliczony z danych, którego nikt nie może zamknąć,
albo wpis ręczny, który znika po cichu, gdy zmieni się stan gdzie indziej.

Zadanie ma tytuł, opcjonalną notatkę, termin i może wskazywać **kursanta tej
szkoły** - wskazanie kursanta z innej szkoły jest odrzucane. Statusy są dwa:
do zrobienia i zrobione. "W toku" byłoby trzecim stanem, na który nikt nie
reaguje inaczej, a każda tablica, która go ma, kończy z zadaniami parkowanymi
tam miesiącami.

Zadania po terminie są oznaczone. Zamknięcie i przywrócenie to ta sama akcja z
innym argumentem, wiec pomyłka kosztuje jedno kliknięcie. Zamknięcie zadania,
które już jest zamknięte (na przykład z drugiej karty z nieświeżym widokiem),
niczego nie zmienia: zostaje czas pierwszego zamknięcia.

## Szybkie akcje w skrzynce

Sprawa, która da się zamknąć jednym ruchem, zamyka się **w skrzynce**, bez
otwierania karty kursanta.

**Kursant czeka na instruktora** - wpis pokazuje, kogo kursant sobie życzył, i
pozwala przypisać tę osobę jednym klikniecem. Wpis liczy czas oczekiwania od
**daty rozpoczęcia kursu**; dwa dni bez instruktora od tej daty i sprawa jest po
terminie.

„Bez instruktora” znaczy wszędzie to samo: kurs nie ma przypisanego konta
instruktora ani wpisanego ręcznie nazwiska. Tak liczą skrzynka, kolejka, filtr
listy kursantów i jej licznik, kafelek na pulpicie, lejek kursantów i
szacowanie czasu oczekiwania, z jednej definicji w backendzie
(`selectors/enrollment_state.py`), tak samo jak „praktyka wyjeżdżona”.

Gdy kursant nie wskazał nikogo, wiersz nie zgaduje - kieruje na zakładkę
**Instruktor** na karcie kursanta, gdzie wybór jest decyzja, a nie klikniecem.
Tak samo działa "Wybierz innego".

Po przypisaniu wpis znika ze skrzynki, bo skrzynka czyta stan źródłowy, a nie
własną listę zadań.

**Kurs bez pierwszej jazdy** - kursant ma już instruktora, ale praktyka się nie
zaczęła. Wpis liczy czas od **przypisania instruktora**, nie od zapisu na kurs:
zanim kursant ma kogoś, kto go uczy, sprawa jest tym drugim wpisem, a dwa wiersze
o jednym problemie liczyłyby tę samą pracę dwa razy. Po trzech dniach od
przypisania sprawa jest po terminie, a plakietka na karcie **Pierwsza jazda**
robi się czerwona w tej samej chwili.

Ta akcja **nie jest jednym klikniecem i nie udaje, ze jest**: zaplanowanie jazdy
to termin, pojazd i instruktor. Przycisk otwiera od razu okno planowania na
karcie kursanta, zamiast zostawiać biuro na początku tej samej ścieżki.

**Wygasający dokument pojazdu** - „Uzupełnij terminy pojazdu” otwiera listę
pojazdów od razu z oknem edycji tego pojazdu, w którym zmienia się daty
przeglądu, OC i AC, więc biuro nie szuka auta na liście. Pojazd, którego na
liście już nie ma, otwiera samą listę.

Ta sama sprawa powstaje, gdy pojazd nie ma daty przeglądu albo OC: tytuł mówi
wtedy „Brak daty przeglądu” albo „Brak daty OC”, sprawa nie ma terminu i stoi
w koszyku „Później”, na końcu spraw bez daty. Brak daty AC nie jest sprawą, bo
AC jest opcjonalne.

## Zakres pracownika

Skrzynka pokazuje wyłącznie sprawy z uprawnień danego pracownika: typ sprawy,
którego nie wolno mu oglądać, nie pojawia się wcale. Skrzynka wymaga wglądu w
kadrę, więc instruktor bez niego jej nie widzi; swoje zaległe jazdy ma na
zakładce „Moje jazdy do potwierdzenia”.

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

## Zgłoszenia do starosty

Zakładka **Operacje > Zgłoszenia** przygotowuje dokumenty, które szkoła musi
złożyć staroście na podstawie art. 27 ustawy o kierujących pojazdami:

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

Zgłoszenia z terminami egzaminów wewnętrznych (dawny pkt 3) i danymi
uczestników po zakończeniu kursu (dawny pkt 4) zostały usunięte: oba przepisy
są dziś uchylone w ustawie o kierujących pojazdami, a drugi z nich dodatkowo
ujawniał staroście PESEL, datę i miejsce urodzenia oraz adres absolwenta bez
ważnej podstawy prawnej.

Produkt **generuje dokument, nie wysyła go** - to ta sama decyzja co przy PKK:
nie udajemy integracji, której nie ma. Obie sekcje można wydrukować albo zapisać
jako PDF; w wydruku znika nawigacja i przyciski.

Oba zgłoszenia, tak jak książka ewidencji, wymagają zakresu danych całej szkoły:
pracownik z zakresem oddziałów albo własnych kursantów dostaje odmowę z nazwanym
powodem. Uzasadnienie tej decyzji jest przy opisie zakresu w
`docs/features/school-students.md`.

Gdy szkoła nie ma jeszcze zaplanowanych zajęć teoretycznych, dokument mówi o tym
wprost zamiast podawać wymyśloną datę.

Sprawozdanie roczne liczy się **z dat zapisów**, a nie z osobnego rejestru:
kurs, który się zaczął, po prostu się zaczął, a drugie miejsce na tę samą
informację byłoby tylko drugim miejscem, w którym może się rozjechać. Kurs
trwający na przełomie roku jest **rozpoczęty i jeszcze niezakończony** - i tak
jest pokazany, zamiast na sile domykać go w statystyce.

## Książka ewidencji osób szkolonych

Zakładka **Operacje > Książka ewidencji** prowadzi rejestr osób szkolonych
wymagany § 6 rozporządzenia szkoleniowego. Wpis powstaje z chwilą zapisania
kursanta na kurs i zawiera liczbę porządkową, imię i nazwisko, datę urodzenia,
numer PKK, zakres szkolenia, datę rozpoczęcia, instruktora wraz z jego numerem
ewidencyjnym, liczbę zrealizowanych godzin oraz datę i powód zakończenia.

Książka **nie jest osobna tabela do wypełniania** - wynika z danych, które
szkoła już prowadzi. Kurs zamknięty pokazuje godziny, numer porządkowy, numer PKK, dane
kursanta i instruktora z chwili zamknięcia (§ 17) - zamknięty wpis już się nie
zmienia, nawet gdy kursant zmieni potem nazwisko na koncie albo do kursu
zostanie przypisany inny instruktor. Kurs w toku pokazuje stan bieżący i jest
tak oznaczony, żeby nikt nie odczytał bieżącego licznika jako wpisu końcowego.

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

Tożsamość kursanta identyfikuje **data urodzenia, nie PESEL** - § 6 pyta o datę,
a produkt nie zbiera numeru, który musiałby potem chronić przez dziesięć lat.

Książkę prowadzi szkoła, więc zakładkę widzi pracownik zarządzający kursantami;
instruktor jej nie otwiera, bo jego zakres obejmuje wyłącznie własnych kursantów.
Dokument można wydrukować albo zapisać jako PDF.

Pole „Szukaj osoby” (parametr `szukaj` w adresie) zawęża widok do wpisów, których
imię i nazwisko pasuje do wpisanego tekstu, także wpisanego bez polskich liter.
Wpis zachowuje swój numer porządkowy, a filtr działa na wpisach już pobranych,
bez zmiany API.

## Analityka szkoły

Zakładka **Analityka i raporty** odpowiada na cztery pytania, które właściciel
szkoły zadaje naprawdę:

- **czy przybywa kursantów** - nowe zapisy w kolejnych miesiącach,
- **czy auta pracują** - zrealizowane jazdy w miesiącach,
- **czy pieniądze wpływają** - wpłacone raty i zaległość (tylko dla dostępu do
  finansów); obie kwoty są **łącznie**, od początku, i tak są podpisane
  („Wpłacone raty łącznie”, „Pozostało do zapłaty łącznie”). Kafel finansów w
  centrum szkoły pokazuje za to **bieżący miesiąc** („Wpływy w tym miesiącu”,
  „Zapisy w tym miesiącu”), więc obu liczb nie da się wziąć za ten sam okres,
- **gdzie stoją kursanci** - aktywne kursy według postępu praktyki.

Strona zaczyna się od **kafli z odpowiedziami**: niedobór godzin na najbliższe
tygodnie, wpisy po terminie (wpisy z okna raportu czasu obsługi, które dłużej
niż cel czekają na zamknięcie) i należności po terminie. Kafel przepisuje liczbę z
raportu niżej i otwiera go kliknięciem, a raport, którego czytający nie widzi,
nie ma też kafla. Za kaflami stoją najważniejsze liczby i wykresy, a dopiero za
nimi lejki i raporty szczegółowe, które te liczby objaśniają.

Wykresów jest **kilka, nie kilkanaście**. Tablica dwudziestu paneli, której nikt
nie czyta, jest gorsza od czterech liczb, na które ktoś reaguje.

Każdy wykres ma **tabele z tymi samymi liczbami** - dane muszą być dostępne bez
odczytywania kształtu słupka.

Wykresy miesięczne (zapisy i jazdy) maja zawsze **dwanaście punktów**: od
miesiąca sprzed jedenastu miesięcy do bieżącego, a miesiąc bez zapisów albo jazd
to zero, a nie dziura. Okno kończy się dzisiaj, więc data rozpoczęcia wpisana w
przyszłość nie tworzy na wykresie własnego miesiąca.

Kurs zamknięty nie pojawia się w podziale według postępu: kurs, który się
skończył, nie stoi w miejscu.

### Skąd biorą się kursanci

Pod wykresami stoi lejek pozyskania: ile osób **zobaczyło szkole w wynikach**,
ile **otworzyło jej profil**, ile **otworzyło ofertę** i ile **opłaciło zapis**.
Przy każdym kroku procent liczony jest od kroku **powyżej**, bo „polowa osób,
które otworzyły ofertę, zapłaciła" to zdanie, na które da się zareagować, a ten
sam wynik odniesiony do szczytu lejka ukrywa, który krok przecieka.

**Szkoła widzi wyłącznie swoje liczby.** Nie ma żadnego porównania z rynkiem ani
średniej dla miasta - przy kilkunastu szkołach w mieście średnia bywa odwracalna
do pojedynczego konkurenta (rozstrzygnięcie właściciela z 31.07.2026).

Liczymy **osoby, nie odsłony**: ta sama osoba odświeżająca profil to jedno
otwarcie. Ostatni krok pochodzi z **opłaconych zapisów**, nie z pomiaru w
przeglądarce - płatność jest w księgach, a licznik w przeglądarce da się
zablokować. Kursant, którego szkoła dopisała sama, nie jest liczony: nie
przeszedł tej drogi.

Gdy w oknie nie ma żadnego zapisanego kroku, sekcja mówi **„nie mamy jeszcze
pomiaru"**, a nie pokazuje czterech zer - brak odpowiedzi to nie to samo, co
odpowiedź „nikt nie przyszedł".

### Od zapytania do egzaminu

Drugi lejek zaczyna się tam, gdzie tamten się kończy, i śledzi **własnych
kursantów szkoły**: zapytanie, zapis, pierwsza jazda, egzamin państwowy. Domyślne
okno to rok, bo tyle mniej więcej trwa droga, która mierzy - trzydziestodniowe
okno pokazywałoby zapaść na egzaminie, która byłaby kalendarzem, a nie szkoła.

Kroki od zapisu w dół to **ta sama grupa osób**, liczona coraz dalej. Zapytanie
stoi osobno i jest tak podpisane: lead nie ma konta, więc nie da się go
prześledzić do zapisu, a narysowanie jednego ciągłego lejka twierdziłoby, że
zmierzyliśmy konwersje, której nikt nie zmierzył.

Co liczy się jako krok:

- **pierwsza jazda** - jazda ze statusem „zakończona"; odwołana się nie liczy,
- **egzamin państwowy** - egzamin WORD **zdany albo niezdany**, czyli taki,
  który ktoś naprawdę zdawał. Termin w kalendarzu to plan, nie egzamin.
  Egzamin wewnętrzny to inny etap i tu się nie liczy.

**Przerwane kursy** (churn) to zamknięcia z powodem „szkolenie przerwane" z
`KUR-03` - ukończenie kursu nie jest rezygnacja. Osobno pokazujemy, ile z nich
przerwano **przed pierwszą jazdą**: ktoś, kto zapłacił i nigdy nie usiadł za
kierownica, to inny problem niż ktoś, kto odpuścił w połowie.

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

| Zdarzenie                                                                               | Ekran                                                           |
| --------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| kursant czeka na instruktora, kurs bez pierwszej jazdy, kończy się orzeczenie lekarskie | karta kursanta                                                  |
| propozycja instruktora bez odpowiedzi                                                   | karta kursanta, którego dotyczy                                 |
| jazda do rozliczenia                                                                    | jazda                                                           |
| korekta wpisu do rozpatrzenia                                                           | dokumentacja tej jazdy                                          |
| brak dokumentacji albo podpisu                                                          | lista zaległej dokumentacji                                     |
| kończy się dokument pojazdu                                                             | pojazd                                                          |
| kończą się uprawnienia instruktora                                                      | karta pracownika                                                |
| zbliżający się egzamin                                                                  | brak, aplikacja nie ma ekranu egzaminów szkoły                  |
| opłacona usługa do realizacji, prośba o dołączenie do kadry                             | brak, aplikacja nie ma ekranu zamówień ani zgłoszeń pracowników |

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
