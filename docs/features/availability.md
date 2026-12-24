# Dostępność i wolne terminy jazd

Opisuje, jak szkoła i instruktorzy ustawiają swoją dostępność oraz jak przekłada
się ona na konkretne wolne terminy, które kursant widzi i może zarezerwować.

## Tygodniowy grafik

Szkoła i każdy instruktor maja własny stały grafik tygodniowy. Dla każdego dnia
tygodnia można go włączyć albo wyłączyć i ustawić jeden lub kilka przedziałów
godzin. Kilka przedziałów w jednym dniu pozwala odwzorować przerwy, prace na
zmiany albo dostępność wieczorna bez tworzenia ręcznych wyjątków. Przedziały w
tym samym dniu nie mogą na siebie nachodzić. Pod edytorem widać podgląd
ustawionego grafiku.

Grafik szkoły (**Godziny pracy**) opisuje ogólne godziny otwarcia, a grafik
instruktora (**Grafik i dostępność**) - godziny konkretnego prowadzącego. Nagłówek
grafiku instruktora ma imię i nazwisko tej osoby i odsyła do „Godzin pracy” po
godziny szkoły. Instruktor bez prawa edycji ustawień szkoły trafia z kafla
„Szkoła” prosto na swój grafik (pierwsza zakładka), a odmowa na „Godzinach pracy”
ma przycisk „Przejdź do swojego grafiku”. Grafik
instruktora może objąć dzień, który grafik szkoły oznacza jako zamknięty (np.
sobotę) - to instruktor rozstrzyga wtedy pierwszeństwo, a godziny szkoły
zostają bez zmian. System o tym uprzedza, zamiast blokować zapis: ostrzeżenie
"Szkoła zwykle zamknięta tego dnia" pojawia się zarówno przy planowaniu jazdy w
takim terminie, jak i przy dodawaniu samego dodatkowego terminu.

Grafik instruktora widzi i zmienia tylko ktoś, kogo zakres danych po niego
sięga: sam instruktor, biuro jego oddziału albo osoba z zasięgiem całej szkoły.
Cudzy grafik jest nieznany (404), tak samo jak cudza karta w zespole, także
wtedy, gdy ktoś zna identyfikator instruktora. Ta sama granica dotyczy listy
wolnych terminów: kto zarządza zajęciami, przegląda terminy instruktorów
swojego zasięgu, a kursanta w zapytaniu może wskazać tylko spośród tych,
których widzi na liście kursantów.

Ta sama granica dotyczy przycisku „Dodaj dostępność i zapisz mimo to” przy
planowaniu i przekładaniu jazdy: biuro może zaplanować albo przełożyć jazdę
instruktora innego oddziału w jego godzinach, ale poza nimi dostaje odmowę. Przy
zmianie instruktora dodatkowy termin trafia do grafiku nowego instruktora, nie
poprzedniego.

Tym przyciskiem nie da się dodać dostępności dla jazdy przez północ ani dla
jazdy w powtórzonej godzinie w dniu zmiany czasu na zimowy (godzina końca na
zegarze nie jest wtedy po godzinie startu). Biuro dostaje komunikat „Dostępność
dodasz tylko dla jazdy, która zaczyna się i kończy tego samego dnia w jednym
ciągu godzin. Wybierz inny termin.”, a nie błąd serwera.

Godziny zmienione w formularzu (także gotowym układem „Pn–Pt” albo „Cały
tydzień”) i dodane albo usunięte wyjątki obowiązują dopiero po zapisie. Zmiana
zakładki, link w panelu i wyjście ze strony przed zapisem pytają najpierw
„Odrzucić niezapisane zmiany?”, zamiast po cichu wracać do starych godzin.

## Urlopy, zamknięcia i dodatkowe terminy

Poza stałym grafikiem można ustawiać jednorazowe wyjątki dla konkretnych dat:

- **Urlopy** - instruktor zaznacza zakres dat od-do; wybrane dni staja się w
  całości niedostępne. Na liście cały dzień pokazuje się jako "Cały dzień".
- **Zamknięcia szkoły** - dzień, w którym szkoła jest nieczynna (np. święto),
  ustawiany w godzinach pracy szkoły. Nowe zamknięcie domyślnie obejmuje cały
  dzień (00:00-23:59), więc żadna godzina tego dnia nie zostaje do rezerwacji;
  krótsze zamknięcie ustawia się, zmieniając godziny.
  Zamknięcie obowiązuje każdego instruktora tak samo jak jego własna
  niedostępność: wolny termin opublikowany wcześniej na zamknięte godziny znika
  z listy i kalendarza kursanta, a jego rezerwacja kończy się odmową; generator
  nie proponuje w nich terminów, a dodanie albo przeniesienie wolnego terminu w
  zamknięte godziny jest odrzucane. Biuro może nadal ręcznie zaplanować jazdę w
  dniu zamknięcia, ale podpowiedzi wolnych terminów tych godzin nie pokazują.
- **Dodatkowe terminy** - jednorazowe okno pracy poza stałym grafikiem, np.
  dyżur w weekend.

Przy zapisie urlopu system pokazuje podsumowanie: zakres dat, liczbę dni, ile z
nich normalnie jest dniem pracy oraz lekcje, które kolidują z urlopem. Jeśli są
konflikty, trzeba najpierw przełożyć albo odwołać te lekcje - dopóki kolizja
istnieje, potwierdzenie urlopu jest zablokowane.
Okno wymienia wszystkie kolidujące jazdy zakresu, a przy każdej, która czytający
może prowadzić, ma od razu „Zmień termin” i „Odwołaj”: podgląd niesie całą jazdę
z uprawnieniami czytającego, więc działa to tak samo w „Moim grafiku” i na karcie
pracownika. Jazda spoza zasięgu czytającego zostaje bez nazwiska i bez akcji.
Gdy nowy urlop nakłada się z istniejącym wpisem tego samego dnia, komunikat
podaje datę tego dnia.
Brak dat („Wybierz pierwszy i ostatni dzień urlopu.”) albo zakres dłuższy niż
rok („Urlop może trwać najwyżej 366 dni.”) aplikacja zgłasza pod polem zakresu,
z fokusem na nim, bez przesuwania przycisku „Dodaj urlop”.

Dodatkowy termin ostrzega, gdy pokrywa się ze standardowym grafikiem, i
proponuje zapisanie tylko tej części, która naprawdę wykracza poza grafik. Jeśli
w danym dniu jest już urlop, aplikacja poprosi najpierw o usunięcie tej
niedostępności; jeśli taki sam zakres już istnieje, pokaże przyjazne ostrzeżenie
zamiast błędu. Brak dnia („Wybierz dzień dodatkowego terminu.”) i koniec nie
później niż początek („Musi być po 08:00.” pod polem „Do”) są zgłaszane pod
polem, którego dotyczą, z fokusem na nim, bez przesuwania przycisku zapisu.

Wszystkie zapisane urlopy i dodatkowe terminy widać na liście pod formularzem,
każdy z opcją usunięcia. Data wyjątku na telefonie zawija się do kolejnej linii,
nigdy nie jest ucięta. Zanim usunięcie mogłoby wyrzucić zaplanowaną lekcję
poza dostępność, aplikacja pokazuje listę tych lekcji i blokuje operacje do czasu
ich przełożenia lub odwołania. Przycisk potwierdzenia usunięcia jest czerwony.
Zablokowane usunięcie ma tytuł „Nie można usunąć terminu”, a każda blokująca
lekcja (z datą i godziną) otwiera listę nadchodzących lekcji tego kursanta; panel
nie ma osobnej strony jednej lekcji.

## Kalendarz

- **Lekcje > Kalendarz** to widok instruktora. Pokazuje jego lekcje, propozycje
  terminów, wolne terminy do rezerwacji oraz jego dostępność i niedostępności. Na
  telefonie widać jeden dzień, na większych ekranach cały tydzień. Pracownik z
  odpowiednimi uprawnieniami może przełączyć się na wybranego instruktora.
  Kliknięcie pozycji otwiera panel ze szczegółami (status, notatka, instruktor,
  akcje). Z pustej kratki godzinowej można dodać nowy wolny termin albo
  wysłać kursantowi propozycję lekcji - plus pojawia się tylko tam, gdzie nic nie
  blokuje danej godziny. Opis tego okna nazywa tylko te możliwości, których
  zakładki dana osoba widzi: sam wolny termin, samą propozycję albo obie. Wpis dostępności szkoły (zamknięcie albo dodatkowy
  termin) ma w panelu link „Otwórz godziny pracy szkoły”, widoczny dla osoby,
  która może zmieniać dostępność kadry.
- **Szkoła > Kalendarz** pokazuje wyłącznie zamknięcia szkoły i jej dodatkowe
  terminy; panel każdego wpisu prowadzi do godzin pracy szkoły. Strona nie ma
  legendy, bo pokazuje jeden rodzaj wpisów, a filtr z jednym typem umiałby
  tylko schować cały kalendarz; odmowa dostępu i opis strony mówią o
  zamknięciach i dodatkowych terminach, nie o grafikach i jazdach kadry. Nie miesza w to
  lekcji ani dostępności instruktorów; to miejsce na przyszłe wydarzenia
  ogólnoszkolne. Tydzień bez wpisów mówi „Brak wyjątków w tym tygodniu”, a
  przycisk „Kalendarz jazd” (dla osoby z dostępem do kalendarza lekcji) otwiera
  **Lekcje > Kalendarz** na tym samym tygodniu.
- Gdy w tej samej godzinie tego samego dnia nakładają się grafik i wyjątek
  (niedostępność albo dodatkowy termin), kalendarz nie rysuje ich jako dwóch
  równorzędnych wpisów. Pokazuje jeden już rozstrzygnięty stan, według tej
  samej reguły pierwszeństwa, która obowiązuje przy zapisie lekcji:
  niedostępność zawsze wygrywa, a dodatkowy termin nadpisuje tylko tę część
  grafiku, której naprawdę dotyczy. Blokada różni się od zwykłego grafiku
  plakietką i kolorem w tym samym wpisie, nie osobnym, konkurującym kaflem.
  Dotyczy to zarówno kalendarza instruktora, jak i pary dostępność/
  niedostępność szkoły.

## Wolne terminy do rezerwacji

Szeroka dostępność instruktora nie oznacza, że kursant może wybrać dowolną
godzinę startu. Instruktor (albo szkoła) wystawia konkretne wolne terminy,
dzieląc swoje okno pracy na równe bloki o długości 60, 90 albo 120 minut. Na
przykład prowadzący pracuje 08:00-16:00, ale wystawia bloki 08:00-09:30,
09:30-11:00 itd., żeby nie tracić pół godziny przez przypadkową rezerwację o
nietypowej porze. Zakres musi dzielić się równo na wybrana długość - jeśli
zostawiałby niepełną końcówkę, aplikacja odrzuci zapis z jasnym komunikatem.

Zanim wolny termin trafi do kursanta, system sprawdza, czy mieści się w aktualnej
dostępności instruktora, nie koliduje z lekcjami ani propozycjami i czy jest
wolny pojazd dla kategorii kursu. Aktywny wolny termin można ukryć wprost z jego
karty w kalendarzu - od tej chwili kursanci nie mogą go zobaczyć ani zarezerwować.

Przylegające zakresy grafiku i dodatkowych terminów (np. 08:00-12:00 i
12:00-16:00) to jedna ciągła dostępność: termin 11:00-12:30 da się wystawić i
zarezerwować, a jazda przechodząca przez północ jest odrzucana. Wystawianie
wolnych terminów, planowanie i rezerwacja liczą dostępność dnia tą samą regułą: grafik i
dodatkowe terminy tego dnia razem, bez zablokowanych godzin.

Podgląd generatora wolnych terminów dla innego instruktora pokazuje jego zaplanowane jazdy
jako zajęte godziny. Kursanta, temat i pojazd widzi tylko osoba, która może
otworzyć kalendarz tego instruktora; samo uprawnienie do zarządzania
dostępnością daje godziny z etykietą „Lekcja: Kursant poza Twoim zasięgiem”.

## Wolne terminy widziane przez kursanta

W zakładce **Jazdy** swojego kursu kursant widzi kalendarz z własnymi lekcjami
oraz wszystkimi wolnymi terminami przypisanego instruktora, każdy w swojej
realnej długości. Rezerwacja to wybór wolnego terminu i jedno potwierdzenie:
„Zarezerwuj ten termin” otwiera okno „Zarezerwować ten termin?” z zasadą
odwołania, bo jazda zajmuje godziny z kursu. Dokładna godzina, koniec i pojazd
są ustalane automatycznie, więc nie da się utworzyć dowolnego terminu wewnątrz
szerokiego okna dostępności. Gdy ktoś zajął termin chwilę wcześniej, kursant
czyta „Ten termin nie jest już dostępny. Wybierz inny.”

Dotknięcie terminu otwiera arkusz od dołu ekranu: godzina, dzień w formacie
dd.mm.rrrr i instruktor stoją w nim po jednym razie, poniżej pojazd i długość
jazdy. Przycisk akcji ma własną stopkę pod przewijaną treścią, więc przy 390 px
widać go bez przewijania. „Przełóż termin” przy własnej jeździe zamyka arkusz i
pokazuje nad kalendarzem pasek przekładania, w którym wybiera się nowy wolny
termin.

Wolne terminy, które wymagają więcej godzin praktyki, niż zostało w kursie, są oznaczone
(a nie ukrywane), a gdy nie zostały już żadne godziny praktyki, kursant widzi
stosowny komunikat. Jeśli kurs nie ma jeszcze przypisanego instruktora, zamiast
kalendarza pojawia się karta wyjaśniająca sytuację wraz z listą dostępnych
terminów.

Wolny termin powstaje z połączenia kilku warstw: godzin pracy szkoły, grafiku
instruktora, urlopów i niedostępności, dodatkowych terminów oraz już
zaplanowanych lekcji i aktywnych propozycji. Aktywna propozycja lekcji blokuje
termin, dopóki kursant jej nie zaakceptuje, nie odrzuci albo nie wygaśnie ona 24
godziny przed startem.

Formularz wolnego terminu w kalendarzu panelu liczy jako dostępność tylko
grafik wybranego instruktora. Same godziny pracy szkoły nie wystarczą, bo
backend odrzuca termin spoza grafiku instruktora, więc taki zakres dostaje
ostrzeżenie „Zakres poza dostępnością” jeszcze przed zapisem.

### Jazda po terminie, której szkoła jeszcze nie zamknęła

Kalendarz kursanta (zarówno karta **Jazdy** w kursie, jak i zbiorczy
**Kalendarz** ze wszystkich szkół) rysuje status jazdy zgodnie ze stanem w
chwili wyświetlenia, nie ze stanem sprzed jej terminu. Zaplanowana jazda,
której koniec już minął, a szkoła jeszcze nie oznaczyła jej jako odbytej albo
jako nieobecności, przestaje nosić etykietę „Zaplanowana i potwierdzona" - ta
etykieta mówi o przyszłości, której kalendarz już nie ma. Kursant widzi zamiast
niej „Czeka na wpis": to samo rozpoznanie zaległości co w kolejce biura („Do
rozliczenia", [`school-lessons.md`](school-lessons.md#lista-jazd-i-kolejka-do-rozliczenia)),
z tej samej reguły w backendzie, tylko nazwane dla osoby, której sprawa
dotyczy. Karta najbliższej jazdy w kursie i baner „Następna jazda” na liście
kursów dopowiadają, co się z nią stanie: „Instruktor albo biuro zapisze, czy
jazda się odbyła. Odbyta jazda doliczy się do Twoich godzin praktyki.” W
aplikacji mobilnej „Najbliższa jazda” na ekranie startowym, na liście kursów,
w kursie i w jego jazdach pokazuje w takiej sytuacji „Czeka na wpis” zamiast
minionego terminu, a zadanie na ekranie startowym niesie to samo zdanie.
Obie aplikacje biorą ten stan z flagi kursu, którą wylicza backend. Etykieta
zmienia się sama w chwili, gdy minie koniec jazdy, kursant nie musi niczego
odświeżać ręcznie.

Kalendarz szkoły (web i aplikacja mobilna) pokazuje taką jazdę tak samo:
„Czeka na wpis” w kolorze ostrzeżenia, z tej samej reguły backendu. Szuflada
jazdy ma wtedy przycisk „Zakończ” dla osoby, która może ją zamknąć (zarządzanie
zajęciami albo instruktor tej jazdy, kurs niezamknięty), według tej samej flagi
`canComplete` co lista jazd. Nieobecność oznacza się, jak dotąd, na liście jazd.
Agenda szkoły w aplikacji mobilnej dalej liczy taką jazdę do dziennej liczby jazd.

Karta kursu (**Moje kursy**) i strona główna nadal liczą do postępu wyłącznie
jazdy, które szkoła zamknęła jako odbyte.

## Ochrona zaplanowanych lekcji

System nie pozwoli zapisać zmiany dostępności, która wyrzuciłaby już zaplanowana
lekcje poza godziny pracy szkoły lub instruktora. Przed potwierdzeniem urlopu,
zamknięcia albo usunięcia dodatkowego terminu aplikacja pokazuje listę
kolidujących lekcji i blokuje zapis, dopóki konflikty nie znikną - najpierw
trzeba te lekcje przełożyć lub odwołać.

Gdy osoba nie może przełożyć ani odwołać kolidującej lekcji (instruktor bez
zarządzania zajęciami), okno (dodanie urlopu i usunięcie wpisu) mówi, że
przełożenie albo odwołanie jazdy wykonuje biuro szkoły, czyli osoba z uprawnieniem
„Zarządzanie zajęciami".

Zmiana tygodniowego grafiku jest traktowana jako szeroka zmiana, więc sprawdzane
są wszystkie przyszłe lekcje. Dodanie pojedynczego urlopu albo usunięcie
dodatkowego terminu sprawdza tylko lekcje w tym konkretnym zakresie. Samo dodanie
dostępności albo zdjęcie niedostępności nigdy nie unieważni istniejących lekcji.
Niedostępność ustawiona na konkretną datę blokuje termin nawet wtedy, gdy
tygodniowy grafik normalnie by go dopuszczał.

## Moja dostępność w aplikacji mobilnej

Instruktor wpisuje **własne odstępstwa** od zwykłego tygodnia: dzień wolny,
wizytę u lekarza, ale też sobotę, którą wyjątkowo bierze. Plan tygodniowy
zostaje w panelu, on się rzadko zmienia; zmienia się pojedynczy wtorek.

Niedostępność i dodatkowa dostępność to **to samo odstępstwo z przeciwnym
znakiem**, dlatego pisze je jeden ekran i jeden przełącznik. Rozdzielanie ich
na dwa formularze wymyślałoby różnicę, której w danych nie ma.

Wpisy czytają się różnie na pierwszy rzut oka: dodatkowy termin ma inną
plakietkę i inny kolor niż blokada. Ten sam wygląd zmuszałby instruktora do
czytania drobnego druku, żeby ustalić, czy właśnie zamknął wtorek, czy go
otworzył.

Minione wpisy **zostają na liście**, tylko bez możliwości usunięcia.
Instruktor sprawdzający, czemu wtorek był pusty, potrzebuje zobaczyć swój
urlop, a nie pustą listę.

Usunięcie nadchodzącego wpisu otwiera to samo pytanie co w panelu. Aplikacja
najpierw pyta backend o podgląd grafiku bez tego wpisu. Gdy żadna lekcja od
niego nie zależy, okno „Potwierdzić usunięcie?” mówi, co się zmieni, i usuwa
wpis dopiero po przycisku „Usuń wpis” w kolorze ostrzeżenia. Gdy wpis
podtrzymuje lekcje, okno nazywa się „Nie można usunąć terminu”, wymienia te
lekcje z datą, godzinami i kursantem i nie ma przycisku usuwania: najpierw
trzeba je przełożyć albo odwołać. Backend i tak odmawia takiego usunięcia,
podgląd tylko mówi to wcześniej.

Daty i godziny wpisuje się z klawiatury, bez natywnego pickera: picker to
nowa zależność, a jej instalacja jest decyzją człowieka. Format sprawdzany
jest lokalnie tymi samymi regułami, których pilnuje backend, więc literówka
nie kosztuje podróży do serwera.

## Wystawianie wolnych terminów z telefonu

To **nie jest** przepływ z panelu. Tam instruktor składa siatkę: podgląd,
edycja pozycji, kopiowanie na kolejny dzień, usuwanie wierszy. To praca zza
biurka na dużym ekranie, a przeniesienie jej na telefon jeden do jednego
byłoby dokładnie tym kopiowaniem desktopu, którego zabrania
`drively-mobile-parity`.

Na telefonie kolejność jest odwrócona. Backend proponuje to, co mieści się w
dostępności instruktora, **wszystko przychodzi już zaznaczone**, a instruktor
odznacza te terminy, których nie chce. Ktoś stojący między jazdami ma czas na
„nie ten", nie na budowanie tygodnia.

Domyślny zakres to **tydzień**, choć endpoint przyjmuje 31 dni: przeglądanie
miesiąca chipów na małym ekranie to znowu ta sama praca zza biurka.

**Podmiana istniejących wolnych terminów jest wyłączona.** Przepływ z telefonu
nie może po cichu usunąć terminu, który ktoś właśnie rezerwuje.

Nowy podgląd to nowa propozycja, więc zaznaczenia są resetowane, zostawienie
starych ptaszków opublikowałoby terminy, których instruktor nie widział. Dzień,
w którym nic nie powstało, pokazuje **powód od backendu** (brak dostępności,
dzień zablokowany, dzień miniony, resztka za krótka), a nie znika z listy.
