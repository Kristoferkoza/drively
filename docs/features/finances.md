# Finanse szkoły

> **Rozliczenia z platformą są domyślnie wyłączone.** Kurs kupuje się u szkoły poza
> Drively, więc nie ma czego dzielić. Zakładka „Wypłaty z Drively”
> (`/finanse/rozliczenia`), karta „Rozliczenia szkoły” na Przeglądzie i dwa
> kafle rozliczeń w karcie „Podsumowanie dla całej szkoły” należą do modułu `marketplace`: przy
> wyłączonej fladze zakładki nie ma w nawigacji, jej adres odpowiada 404 jak
> pozostałe trasy modułu, a karta i kafle znikają bez pustego miejsca. Backend
> zamyka to samo: endpoint rozliczeń i endpoint konta rozliczeniowego szkoły
> (dane firmy i rachunek) odpowiadają 404, a blok rozliczeń w przeglądzie i w
> podsumowaniu dla całej szkoły ma wartość `null`. Żaden odczyt nie zakłada przy tym konta
> rozliczeniowego szkoły; powstaje ono dopiero przy pierwszym zapisie danych
> firmy. Zostaje
> podgląd przychodów i kwot odnotowanych przez szkołę. Kolumny „Prowizja” i
> „Koszt obsługi płatności” w tabeli płatności i w podziale na kategorie też należą do
> modułu, a podpis kafla „Należne szkołom” nie wymienia wtedy prowizji.
> Eksport CSV zachowuje wszystkie kolumny, z zerami, bo arkusze czytające plik
> zakładają stałą liczbę kolumn. Powód i termin powrotu: `PRODUCT.md` §13.

Panel finansowy daje szkole podgląd przychodów, płatności kursantów i rozliczeń
z platformą. Strona: **Panel szkoły > Finanse**.

## Przegląd

Zakładka startowa pokazuje finanse szkoły w jednym miejscu:

- podsumowanie przychodów,
- przychody miesiąc po miesiącu (szkoła bez przychodu widzi zamiast wykresu
  zer pusty stan, jak przy podziale na kategorie),
- przychody w podziale na kategorie kursów (liczba płatności w kategorii i w
  „Przychodzie według oferty” liczy zapłacone raty i płatności opłacone, także
  później zwrócone; kurs bez wpłaty widać w zaległościach, nie w liczbie płatności),
- kwoty zaległe (jeszcze nierozliczone),
- skrócone rozliczenie z platformą (tylko z włączonym modułem `marketplace`).

**Opłacony kurs to kurs spłacony w całości: jego stan rozliczenia jest
„Opłacona”, czyli wpłaty pokrywają cenę kursu.** Wpłaty to zapłacone raty,
checkout po odjęciu zwrotów i wpłata sprzed importu (reguła
`get_course_settlement`, opisana w `school-students.md`, sekcja „Stan płatności
kursu”). Kwota zaległa przy kursie to to, co zostało z ceny, więc kurs zapisany
z panelu i spłacany ratami nie zalega całej ceny. Tak liczy kafelek „Opłacone kursy”, zdanie pod średnią
wartością zapisu w podsumowaniu dla całej szkoły i liczba „Opłacone” w aplikacji mobilnej,
wszystkie z jednej funkcji w backendzie. Kurs, do którego dotarła część ceny
(albo którego wpłata częściowo wróciła), jest spłacony częściowo: kafelek liczy
go do „z zaległością”, a podsumowanie dla całej szkoły nazywa go osobno („z 3 opłaconych i 1
spłaconego częściowo z 5”). Średnia wartość zapisu dzieli wszystko, co wpłynęło
na kursy, także raty, przez liczbę kursów, do których dotarła jakakolwiek wpłata.

**Przychód to to, co rozliczenie kursu uznaje za wpłacone.** Zapłacona rata
wchodzi do miesiąca, w którym ją zapłacono, a płatność przez operatora do
miesiąca wpłaty, pomniejszona o zwroty. Wpłata sprzed importu nie ma daty, więc
wchodzi do „Przychodu łącznie”, do kategorii i do oferty, ale do żadnego
miesiąca. Tak liczą kafle przychodu, wykres miesięcy, podział na kategorie,
„Przychód według oferty” w podsumowaniu dla całej szkoły i „Wpływy w tym miesiącu” na
pulpicie, z jednej funkcji w backendzie (`get_course_receipts`). „Należne
szkołom”, prowizja i koszty obsługi płatności dotyczą tylko płatności przez operatora:
ratę szkoła przyjmuje sama, więc platforma nie jest jej nic winna.

Filtry strony (status płatności, zakres dat) zawężają kursy, nie wpłaty: kurs,
który przeszedł filtr, wnosi wszystkie swoje wpłaty, także raty spoza wybranego
zakresu. Zakres dat dobiera kurs po dniu płatności przez operatora, a kurs bez
niej po dniu rozpoczęcia.

## Płatności

Pełna lista płatności kursantów za kursy. Każda płatność ma swój status:

- opłacona - płatność zakończona sukcesem,
- częściowo zwrócona - część wpłaty wróciła do kursanta,
- zwrócona - cała wpłata wróciła do kursanta,
- nieudana - płatność się nie powiodła,
- brak płatności - nie ma zapisu płatności dla danego zapisu na kurs (przydatne do audytu).

Zwroty wykonane w systemie płatności (reklamacje, korekty) są od razu widoczne
po stronie szkoły: status płatności się zmienia, przychody i "należne szkole"
liczą się netto (po odjęciu zwrotów), a zwrócona kwota wraca do należności
kursanta.

"Należne szkole" (tabela płatności, kafle podsumowania, suma per kategoria,
eksport CSV) jest kwota po obu kosztach transakcji: prowizji Drively i kosztu
obsługi płatności u operatora. Zakładka rozliczeń pokazuje ten sam koszt w
dwóch krokach: "Po prowizji Drively" (bez odjętego jeszcze kosztu operatora,
odpowiada wewnętrznej kwocie sprzed potracenia operatora) i "Po kosztach
płatności" (kwota końcowa, równa "należnemu szkole" z zakładki płatności dla
tej samej transakcji).

Listę można zawężać po kursancie, kategorii, statusie i dacie. Wyniki można
wyeksportować do pliku CSV - eksport obejmuje wszystkie płatności pasujące do
ustawionych filtrów (z osobną kolumną "Zwrócono"), a nie tylko te widoczne na
bieżącej stronie.

Kliknięcie nagłówka „Kwota brutto”, „Należne szkole”, „Data” albo „Zaległość”
sortuje całą listę po stronie serwera, nie tylko bieżącą stronę: pierwsze
kliknięcie stawia na górze największą kwotę albo najnowszą datę, drugie
odwraca kolejność. Wybrana kolejność zostaje w adresie (`sortowanie`), więc
link do posortowanej listy otwiera ją tak samo. Na telefonie, gdzie tabela jest
listą kart bez nagłówków, tę samą kolejność wybiera się polem „Sortowanie” w
filtrach. Bez wyboru lista zostaje w dotychczasowej kolejności. Kwoty stoją do
prawej, żeby złotówki różnych długości wyrównały się pod sobą. Eksport CSV
ma tę samą kolejność co lista na ekranie.

Kod promocyjny Drively decyduje platforma, nie szkoła. Baza prowizji zostaje
ceną oferty (PRODUCT.md §2): rabat obciąża najpierw prowizję Drively, dopiero
gdy przekroczy jej pełną wysokość, reszta spływa na kwotę należną szkole -
która i tak nigdy nie dostaje mniej, niż faktycznie wpłynęło od kursanta.
Opłacona płatność, do której zastosowano kod, pokazuje na swoim wierszu
(w tabeli płatności i w eksporcie CSV, kolumny "Kod promocyjny" i "Rabat")
sam fakt zastosowania kodu i wysokość rabatu. Nie dotyczy to płatności, które
nigdy nie doszły do skutku (status "nieudana"): kod przypisany do porzuconej
płatności nie ruszył żadnych pieniędzy, więc nie wchodzi do tych dwóch
kolumn.

## Rozliczenia

Zakładka pokazuje rozliczenia szkoły z platformą: wypłaty od operatora płatności
i pojedyncze transakcje rozliczeniowe.

Każda kwota wypłat ma jedną nazwę na obu ekranach finansów:

- **Oczekujące** - część należna szkole (po prowizji i koszcie obsługi) ze
  sprzedaży, których nie objęła jeszcze żadna zaplanowana ani wypłacona wypłata.
  Zwrot transakcji, którą wypłata już objęła, a który przyszedł po końcu okresu
  tej wypłaty, pomniejsza tę kwotę i jest podany pod nią. Tylko ta kwota nosi to
  słowo.
- **Zaplanowane** - wypłaty ze statusem „Zaplanowana”, czyli zlecone i czekające
  na przelew.
- **Wypłacone** - wypłaty ze statusem „Wypłacona”.
- **Różnica z raportem operatora** - transakcje objęte zaplanowanymi i
  wypłaconymi wypłatami (po zwrotach z ich okresu) minus kwoty tych wypłat z
  raportu operatora. Kafel pojawia się tylko, gdy różnica nie jest zerowa, także
  ujemna, gdy wypłata nie wskazuje żadnej transakcji.
- **Do zwrotu na rzecz Drively** - kwota, o którą zwroty transakcji już
  wypłaconych przewyższyły oczekujące wpływy. Zawsze dodatnia, kafel pojawia się
  tylko, gdy nie jest zerowa.
- **Rozliczenia w toku** (podsumowanie dla całej szkoły) - wypłaty w przygotowaniu i
  zaplanowane razem: pieniądze, których szkoła jeszcze nie ma.

Kafle sumują się do sprzedaży brutto: prowizja Drively, koszt obsługi płatności,
wypłacone, zaplanowane, różnica z raportem operatora i oczekujące, minus kwota
do zwrotu na rzecz Drively. Kwoty „Po prowizji Drively” i „Po kosztach obsługi
płatności” mogą być ujemne: zwrot, w którym szkoła oddaje kursantowi więcej, niż
dostała ze sprzedaży (na przykład gdy prowizja zostaje przy późnej rezygnacji),
odejmuje się od nich w całości.

Kwoty i liczby wypłat w danym statusie liczy jedna funkcja backendu
(`get_seller_payout_totals`), z której korzystają karta rozliczeń i podsumowanie
dla całej szkoły.

## Konto rozliczeniowe szkoły

Szkoła nie sprzedaje, dopóki ktoś nie sprawdzi, kim jest. Konto rozliczeniowe
powstaje razem ze szkołą, ale startuje jako **wymagające weryfikacji**: checkout
odmawia wtedy zakupu i mówi kursantowi, że to szkoła ma coś do zrobienia, a nie
on. Oferty takiej szkoły pokazują ten sam powód dużo wcześniej, na stronie
kursu i na ekranie płatności, więc kursant nie konfiguruje całego zapisu
tylko po to, by dowiedzieć się o tym po ostatnim kliknięciu.

Szkoła podaje trzy numery: **NIP**, **REGON** i **numer rachunku**. Każdy z nich
ma w sobie sumę kontrolną i produkt ją sprawdza, bo NIP pomylony o jedną cyfrę
wygląda jak prawdziwy, a dowiedziałby się o tym dopiero przelew, który nie
dotarł, tygodnie później i po pobraniu pieniędzy od kursanta.

Po wysłaniu danych konto jest **w toku**: człowiek ma co obejrzeć, a szkoła
nadal nie sprzedaje. Sprzedaż włącza dopiero akceptacja. **Ponowne wysłanie
danych zabiera akceptację**, bo zaakceptowany był poprzedni zestaw numerów, a
rachunek, który zmienia się bez niczyjej wiedzy, to droga do przelewu w złe
miejsce.

Akceptacja to osobna akcja operatora płatności (`POST
/api/v1/payments/admin/seller-accounts/<uuid>/approve/` albo akcja
„Zatwierdź” w panelu administracyjnym Django) i **odmawia, gdy szkoła nie
złożyła danych firmy**. Operator widzi NIP, REGON i numer rachunku, które
zatwierdza, a akceptacja odsyła czas wysłania obejrzanych danych
(`companyDataSubmittedAt`). **Gdy szkoła wyśle nowe dane, zanim operator
kliknie, akceptacja odmawia**, bo zatwierdziłaby numery, których nikt nie
obejrzał. **Konta wyłączonego przez operatora akceptacja nie włącza**: odmawia
(`seller_account_disabled`) i nie zostawia zdarzenia, bo wyłączenie jest
świadomą decyzją, a jedno „Zatwierdź” przywracałoby sprzedaż szkole odciętej
od niej. Żeby ją przywrócić, operator najpierw zmienia status konta na
wymagające weryfikacji. Ponowne zatwierdzenie konta już aktywnego niczego nie
zmienia i nie dopisuje drugiego zdarzenia akceptacji. Akcja w panelu Django pokazuje najpierw stronę z numerami do
potwierdzenia. Zwykła edycja konta nie ustawi statusu aktywnego, a konto
utworzone poza tą ścieżką startuje jako wymagające weryfikacji. Konto
po utworzeniu nie zmienia właściciela (typu i źródła), a zmiana operatora albo
konta u operatora, czyli celu, na który trafiają pieniądze, zabiera akceptację
tak samo jak ponowne wysłanie danych. Wypłata wskazuje sprzedaże, które
rozlicza (`checkoutSessionUuids`): operator wybiera je z raportu, a nowa wypłata
bez listy bierze opłacone sprzedaże swojego okresu, których nie rozlicza inna
zaplanowana ani wypłacona wypłata. Sprzedaż należy do jednej takiej wypłaty
naraz; wypłata w przygotowaniu, nieudana albo anulowana nie rozlicza niczego.
Wypłata oznaczona jako wypłacona nie zmienia już kwot, konta, okresu, daty
wypłaty, statusu ani transakcji; można jej tylko dopisać notatkę. Każdy zapis operatora na koncie i na wypłacie zostawia zdarzenie
z autorem, czasem i tym, co się zmieniło, a panel administracyjny Django pokazuje
konta i wypłaty tylko do odczytu, żeby nie dało się tego obejść. Tych zdarzeń, jak
każdego zapisu platformy (dostawca `MANUAL`), nie da się w nim zmienić ani usunąć.

Dane firmy widzi osoba z dostępem do finansów całej szkoły, a wysłać je może tylko
ktoś z prawem zarządzania finansami w tym samym zasięgu, bo rachunek wypłat jest
wspólny dla wszystkich oddziałów. Ponowne wysłanie danych nie włącza konta, które
operator wyłączył.

## Co szkoła sprzedaje

Trzy zakładki finansów stoją obok siebie, tak samo jak płatności czy wypłaty:

- **Cennik kursów** - kursy, warianty, promocje i dodatki widoczne przy zapisie.
- **Usługi** - katalog usług kupowanych osobno albo jako dodatek do kursu.
- **Zamówienia** - obsługa tego, co kursanci już kupili.

Nie ma nad nimi wspólnej zakładki „Oferta". Zakładki w zakładkach kosztowały
dwa kliknięcia i dwie decyzje nawigacyjne, żeby otworzyć jeden cennik.

Okno **Nowa oferta** pyta tylko o to, czego potrzeba do założenia oferty:
kategorię, nazwę, cenę bazową, godziny teorii i praktyki oraz liczbę miejsc.
Nazwa jest wymagana, jak nazwa wariantu: oferty bez nazwy nie da się założyć, a
edycja nie zmieni nazwy działającego kursu na pustą.
Pole ceny startuje puste, a zapis bez ceny większej od 0 zł odrzuca i formularz,
i backend: 0 zł czytało się jak kurs za darmo. Cenę powyżej 2 147 483 647 zł
(kwota z dopisanymi zerami) backend odrzuca przy polu, tak samo w usługach,
w cenie uzgodnionej przy zapisie kursanta i w stawce godzinowej instruktora.
Godziny teorii i praktyki
podpowiadają się z minimum rozporządzenia dla wybranej kategorii (np. D: 20 i 60,
kategorie z przyczepą: 0 godzin teorii, bo przepis go nie ustala); to podpowiedź,
nie ograniczenie.
Nowa oferta dostaje od razu jeden wariant standardowy z tą samą ceną i
godzinami. Resztę zmienia się na **stronie oferty**, na którą prowadzi jej nazwa
w cenniku i przycisk „Warianty i ustawienia” w wierszu oferty: ustawienia
sprzedaży (oferta aktywna, przyjmuje zapisy, raty), warianty kursu oraz
weryfikację ceny (źródło ceny, najbliższy start kursu i to, co zawiera cena).
Każda z tych części ma własny przycisk zapisu i zapisuje tylko swoje pola, więc
zapis wariantów nie zmienia ustawień sprzedaży. Kto widzi cennik, ale nie może
nim zarządzać, widzi stronę oferty bez przycisków zapisu, z wyłączonymi polami.
Na cenniku, usługach i stronie oferty stoi nad nimi ten sam pasek „tylko
podgląd” co w ustawieniach szkoły; mówi, kto zmienia cennik.

Każdy wariant to zwinięty wiersz z nazwą, trybem, ceną i stanem (domyślny,
aktywny, bez zapisów). Po rozwinięciu wariant edytuje się i zapisuje osobno:
zapis jednego wariantu nie zmienia ani nie usuwa pozostałych. Nazwy wariantów w
ofercie są unikalne (bez względu na wielkość liter), a zaznaczenie wariantu jako
domyślnego zdejmuje to oznaczenie z poprzedniego. Usunięcie wariantu wymaga
potwierdzenia; kursanci już na niego zapisani zostają na kursie bez
przypisanego wariantu.

Okno edycji oferty, weryfikacja ceny, każdy wariant i okno usługi zapamiętują,
w jakim stanie je wczytano. Zapis odmawia z komunikatem „Ten wpis zmienił się, zanim zapisałeś swoje zmiany.”,
jeśli w międzyczasie ktoś inny zmienił tę ofertę, ten wariant albo tę usługę.
Każdy z tych formularzy wysyła wszystkie swoje pola, więc bez tej odmowy druga
osoba cofnęłaby po cichu cenę albo nazwę, którą pierwsza właśnie poprawiła. Po
odmowie wystarczy odświeżyć stronę i zapisać jeszcze raz. Zapis bez znacznika,
na przykład z innego klienta API, działa jak dotąd.

## Kto ma dostęp

Przychody, płatności, rozliczenia i zamówienia usług widza pracownicy z
dostępem do finansów. Cennik i usługi szkoły widza pracownicy z dostępem do
oferty. Pracownik z dostępem tylko do oferty trafia od razu do cennika, bez
podglądu przychodów, także gdy wpisze adres przeglądu finansów wprost: panel
przenosi go do cennika zamiast pokazać odmowę. Nikt nie widzi zakładek, których
nie może otworzyć. Kafel „Finanse” w centrum szkoły pokazuje takiej osobie oferty
i zapisy, bez wpływów: liczby, której nie może zobaczyć, nie ma na kaflu wcale.
Tak samo karta kursanta pomija kafel „Wartość kursu”, gdy backend nie podaje
kwoty.

Sam dostęp do finansów nie mówi jednak nic o **zasięgu danych**. Pracownik z
zasięgiem oddziałów albo własnych kursantów widzi na liście płatności to, co
mieści się w jego zasięgu, tak jak na innych listach. **Podsumowanie dla całej szkoły jest
wyjątkiem: wymaga zasięgu całej szkoły**, a pracownik o węższym dostaje odmowę
z nazwanym powodem, nie okrojony raport.

Powodem jest to, że raportu nie da się zawęzić w połowie. Przychód, średnia
wartość zapisu i przychód per oferta idą z zapisów kursantów, więc oddział da
się z nich odczytać. Wypłaty i reklamacje idą z konta rozliczeniowego u
operatora płatności, które zna szkołę i nie zna jej oddziałów. Raport, w którym
przychód dotyczy jednego oddziału, a wypłaty całej szkoły, mówiłby dwie rzeczy
naraz i nic na stronie nie rozróżniałoby jednej od drugiej. To ta sama zasada,
którą książka ewidencji i zgłoszenia do starosty przyjęły wcześniej: dokument
obejmujący całą szkołę wymaga zasięgu całej szkoły.

Ta sama reguła obejmuje **wypłaty**, bo kwoty biorą się z tego samego konta
rozliczeniowego. Zakładka Rozliczenia odmawia pracownikowi o węższym zasięgu z
nazwanym powodem, a karta „Rozliczenia szkoły" na przeglądzie pokazuje mu ten
powód zamiast kwot. Reszta przeglądu, czyli lista płatności i liczby z niej
policzone, zostaje zawężona jak dotąd, więc nie ma już ekranu, na którym kwoty
jednego zasięgu stoją obok kwot całej szkoły.

**Ekrany analityki** liczą to, co widzi czytający: pracownik z zasięgiem
oddziałów dostaje liczby swoich oddziałów, a z zasięgiem własnym swoje. Dotyczy
to analityki, lejka szkolenia, ścieżki kursanta, SLA usług, wiekowania
należności i wykresu przychodu na pulpicie. Wyjątkiem jest **lejek pozyskania**,
bo liczy wejścia na publiczny profil szkoły, których nikt nie przypisuje do
oddziału ani do instruktora: zawęziłaby się tylko sprzedaż na dole lejka, a
konwersja liczona z dwóch różnych zakresów podawałaby nieprawdę. Ten jeden ekran
odmawia węższemu zasięgowi z nazwanym powodem, tak samo jak podsumowanie dla całej szkoły.

## Trzy różne "rozliczenia"

Słowo "rozliczenie" znaczyło w panelu trzy różne rzeczy naraz. Każde ma teraz
własną nazwę i własne miejsce:

- **Jazdy do potwierdzenia** (Jazdy) - jazdy, które się odbyły i czekają na
  domkniecie dokumentacji. Nie chodzi o pieniądze.
- **Wypłaty z Drively** (Finanse) - pieniądze, które platforma przekazuje
  szkole po płatnościach kursantów.
- **Wypłaty instruktorów** (Finanse) - pieniądze, które szkoła płaci własnym
  instruktorom za przejechane godziny.

Kierunek pieniędzy jest inny w każdym przypadku, więc wspólna nazwa
kosztowała biuro chwilę zastanowienia za każdym wejściem.

## Rozliczenie instruktorów

Zakładka **Finanse > Wypłaty instruktorów** pokazuje, ile godzin przejeździł każdy
instruktor w wybranym okresie i ile mu za to przysługuje. Liczone są wyłącznie
jazdy **zrealizowane** - zaplanowane i odwołane nie są pracą.

Okres wybiera się nad kartą: „Bieżący miesiąc” (domyślnie, od pierwszego dnia
miesiąca do dziś), „Poprzedni miesiąc” albo dowolny zakres dat. Okres zostaje w
adresie strony (`od`, `do`), więc listę można odświeżyć i podlinkować w tym samym
stanie.

Stawkę godzinową ustala się **per instruktor**, bo tak umawiają się szkoły, w pełnych
złotych. Ustala ją na tej karcie osoba z uprawnieniem „Zarządzanie finansami”
(„Ustaw stawkę” albo „Zmień” przy stawce), w tym samym zasięgu, w jakim widzi
wiersze rozliczenia: księgowość oddziału uzgadnia stawki instruktorów swojego
oddziału, nie całej firmy. Gdy jazdę w tym oddziale poprowadził instruktor z innego,
wiersz pokazuje jego godziny bez stawki i kwoty. Kwota liczy się z bieżącej stawki, więc zmiana przelicza
wypłaty we wszystkich okresach; puste pole usuwa stawkę. Osoba, która finanse
tylko widzi, widzi stawki bez możliwości zmiany, a serwer odmawia jej zapisu.

Gdy stawki nie uzgodniono, wiersz ma w kwocie kreskę, a nie zero: zero znaczyłoby
„nic nie jesteśmy winni”, co jest zupełnie inną informacją. Braki mówi jedno
zdanie pod tabelą, zamiast tego samego w każdym wierszu: suma dodaje tylko
wiersze ze stawką i mówi, ile pominęła („Suma częściowa: 2 instruktorów bez
ustalonej stawki nie wchodzi do kwoty.”), a gdy stawki nie ma nikt, kwoty w sumie
nie ma wcale („Suma kwot nieznana: żaden instruktor nie ma ustalonej stawki.”).
Obok zdania stoi „Ustaw stawkę” dla pierwszego instruktora bez stawki; kto nie
zarządza finansami, czyta zamiast tego, kto stawki ustawia.

**Kwoty widzi tylko osoba z dostępem do finansów.** Kierownik sprawdzający, kto
ile jeździł, widzi godziny; zarobki kolegi to nie jest informacja, która
potrzebuje do tej pracy.

Na karcie kursanta sekcja „Zapłata za kurs” odróżnia dwa puste stany. Osoba bez
dostępu do finansów czyta „Płatności online widzi osoba z dostępem do finansów szkoły.”,
tym samym zdaniem co w aplikacji, bo serwer nie wysyła jej listy płatności
wcale (`null`, jak cenę kursu). „Za ten kurs nie wpłynęła jeszcze żadna płatność
online.” dostaje tylko ktoś, kto kwoty widzi, a płatności naprawdę nie ma.

## Finanse w aplikacji mobilnej

Na telefonie finanse odpowiadają na dwa pytania: **czy ten miesiąc się spiął**
i **czy ktoś zalega**. Ekran prowadzi więc od bieżącego miesiąca (wpłaty
kursantów, część dla szkoły, prowizja Drively), przez kwotę nierozliczoną i
liczbę płatności po terminie, do sumy od początku działalności.

**Wykresu przychodu, zestawienia po kategoriach, listy pojedynczych płatności i
rozliczenia z Drively na telefonie nie ma.** To materiał do pracy przy biurku,
gdzie widać całą tabelę naraz. Ekran mówi to wprost, zamiast pozostawiać
wrażenie, że to wszystko, co system wie.

Z finansów prowadzi jedno przejście: do **oferty**, i tylko wtedy, gdy dana
osoba ma dostęp do cennika. Podglądanie wpływów i zmienianie tego, co szkoła
sprzedaje, to dwa różne uprawnienia.

### Oferta na telefonie

Oferta na telefonie jest **tylko do odczytu**. Zmiana ceny, godzin, wariantu albo
zakresu zdejmuje weryfikację Drively (`L26-SUPPLY-03`), więc to decyzja
podejmowana z całą tabelą przed oczami, a nie liczba przepisana między jazdami.

To, do czego telefon jest dobry, to **zauważenie luki**: która oferta nie trafia
do porównania w wyszukiwarce i czego jej brakuje. Ekran wypisuje braki w
kolejności, w jakiej się je uzupełnia: **skąd pochodzi cena** i **co obejmuje
cena** dostarcza szkoła, **weryfikację** dokłada Drively na końcu.

O tym, czy oferta jest porównywalna, decyduje backend i wysyła gotową odpowiedź.
Warunki są trzy naraz, a klient, który liczyłby je po swojemu, rozjechałby się z
wyszukiwarką po cichu, plakietka dalej wyglądałaby wiarygodnie, przestając być
prawdziwa.

Oferta niezweryfikowana **jest widoczna** na wizytówce; nie trafia tylko do
zestawienia z konkurencją. Ukrycie jej karałoby szkołę za kolejkę Drively.
