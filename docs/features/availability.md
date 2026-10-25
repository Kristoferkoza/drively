# Dostepnosc i wolne terminy jazd

Opisuje, jak szkola i instruktorzy ustawiaja swoja dostepnosc oraz jak przeklada
sie ona na konkretne wolne terminy, ktore kursant widzi i moze zarezerwowac.

## Tygodniowy grafik

Szkola i kazdy instruktor maja wlasny staly grafik tygodniowy. Dla kazdego dnia
tygodnia mozna go wlaczyc albo wylaczyc i ustawic jeden lub kilka przedzialow
godzin. Kilka przedzialow w jednym dniu pozwala odwzorowac przerwy, prace na
zmiany albo dostepnosc wieczorna bez tworzenia recznych wyjatkow. Przedzialy w
tym samym dniu nie moga na siebie nachodzic. Pod edytorem widac podglad
ustawionego grafiku.

Grafik szkoly (**Godziny pracy**) opisuje ogolne godziny otwarcia, a grafik
instruktora (**Grafik i dostępność**) - godziny konkretnego prowadzacego. Nagłówek
grafiku instruktora ma imię i nazwisko tej osoby i odsyła do „Godzin pracy” po
godziny szkoły. Instruktor bez prawa edycji ustawień szkoły trafia z kafla
„Szkoła” prosto na swój grafik (pierwsza zakładka), a odmowa na „Godzinach pracy”
ma przycisk „Przejdź do swojego grafiku”. Grafik
instruktora moze objac dzien, ktory grafik szkoly oznacza jako zamkniety (np.
sobote) - to instruktor rozstrzyga wtedy pierwszenstwo, a godziny szkoly
zostaja bez zmian. System o tym uprzedza, zamiast blokowac zapis: ostrzezenie
"Szkola zwykle zamknieta tego dnia" pojawia sie zarowno przy planowaniu jazdy w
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

## Urlopy, zamkniecia i dodatkowe terminy

Poza stalym grafikiem mozna ustawiac jednorazowe wyjatki dla konkretnych dat:

- **Urlopy** - instruktor zaznacza zakres dat od-do; wybrane dni staja sie w
  calosci niedostepne. Na liscie caly dzien pokazuje sie jako "Caly dzien".
- **Zamkniecia szkoly** - dzien, w ktorym szkola jest nieczynna (np. swieto),
  ustawiany w godzinach pracy szkoly. Nowe zamkniecie domyslnie obejmuje caly
  dzien (00:00-23:59), wiec zadna godzina tego dnia nie zostaje do rezerwacji;
  krotsze zamkniecie ustawia sie, zmieniajac godziny.
  Zamknięcie obowiązuje każdego instruktora tak samo jak jego własna
  niedostępność: wolny termin opublikowany wcześniej na zamknięte godziny znika
  z listy i kalendarza kursanta, a jego rezerwacja kończy się odmową; generator
  nie proponuje w nich terminów, a dodanie albo przeniesienie wolnego terminu w
  zamknięte godziny jest odrzucane. Biuro może nadal ręcznie zaplanować jazdę w
  dniu zamknięcia, ale podpowiedzi wolnych terminów tych godzin nie pokazują.
- **Dodatkowe terminy** - jednorazowe okno pracy poza stalym grafikiem, np.
  dyzur w weekend.

Przy zapisie urlopu system pokazuje podsumowanie: zakres dat, liczbe dni, ile z
nich normalnie jest dniem pracy oraz lekcje, ktore koliduja z urlopem. Jesli sa
konflikty, trzeba najpierw przelozyc albo odwolac te lekcje - dopoki kolizja
istnieje, potwierdzenie urlopu jest zablokowane.
Okno wymienia wszystkie kolidujace jazdy zakresu, a przy kazdej, ktora czytajacy
moze prowadzic, ma od razu „Zmień termin” i „Odwołaj”: podglad niesie cala jazde
z uprawnieniami czytajacego, wiec dziala to tak samo w „Moim grafiku” i na karcie
pracownika. Jazda spoza zasiegu czytajacego zostaje bez nazwiska i bez akcji.
Gdy nowy urlop naklada sie z istniejacym wpisem tego samego dnia, komunikat
podaje date tego dnia.
Brak dat („Wybierz pierwszy i ostatni dzień urlopu.”) albo zakres dłuższy niż
rok („Urlop może trwać najwyżej 366 dni.”) aplikacja zgłasza pod polem zakresu,
z fokusem na nim, bez przesuwania przycisku „Dodaj urlop”.

Dodatkowy termin ostrzega, gdy pokrywa sie ze standardowym grafikiem, i
proponuje zapisanie tylko tej czesci, ktora naprawde wykracza poza grafik. Jesli
w danym dniu jest juz urlop, aplikacja poprosi najpierw o usuniecie tej
niedostepnosci; jesli taki sam zakres juz istnieje, pokaze przyjazne ostrzezenie
zamiast bledu. Brak dnia („Wybierz dzień dodatkowego terminu.”) i koniec nie
później niż początek („Musi być po 08:00.” pod polem „Do”) są zgłaszane pod
polem, którego dotyczą, z fokusem na nim, bez przesuwania przycisku zapisu.

Wszystkie zapisane urlopy i dodatkowe terminy widac na liscie pod formularzem,
kazdy z opcja usuniecia. Data wyjątku na telefonie zawija się do kolejnej linii,
nigdy nie jest ucięta. Zanim usuniecie moglo by wyrzucic zaplanowana lekcje
poza dostepnosc, aplikacja pokazuje liste tych lekcji i blokuje operacje do czasu
ich przelozenia lub odwolania. Przycisk potwierdzenia usunięcia jest czerwony.
Zablokowane usunięcie ma tytuł „Nie można usunąć terminu”, a każda blokująca
lekcja (z datą i godziną) otwiera listę nadchodzących lekcji tego kursanta; panel
nie ma osobnej strony jednej lekcji.

## Kalendarz

- **Lekcje > Kalendarz** to widok instruktora. Pokazuje jego lekcje, propozycje
  terminow, wolne terminy do rezerwacji oraz jego dostepnosc i niedostepnosci. Na
  telefonie widac jeden dzien, na wiekszych ekranach caly tydzien. Pracownik z
  odpowiednimi uprawnieniami moze przelaczyc sie na wybranego instruktora.
  Klikniecie pozycji otwiera panel ze szczegolami (status, notatka, instruktor,
  akcje). Z pustej kratki godzinowej mozna dodac nowy wolny termin albo
  wyslac kursantowi propozycje lekcji - plus pojawia sie tylko tam, gdzie nic nie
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

Szeroka dostepnosc instruktora nie oznacza, ze kursant moze wybrac dowolna
godzine startu. Instruktor (albo szkola) wystawia konkretne wolne terminy,
dzielac swoje okno pracy na rowne bloki o dlugosci 60, 90 albo 120 minut. Na
przyklad prowadzacy pracuje 08:00-16:00, ale wystawia bloki 08:00-09:30,
09:30-11:00 itd., zeby nie tracic pol godziny przez przypadkowa rezerwacje o
nietypowej porze. Zakres musi dzielic sie rowno na wybrana dlugosc - jesli
zostawialby niepelna koncowke, aplikacja odrzuci zapis z jasnym komunikatem.

Zanim wolny termin trafi do kursanta, system sprawdza, czy miesci sie w aktualnej
dostepnosci instruktora, nie koliduje z lekcjami ani propozycjami i czy jest
wolny pojazd dla kategorii kursu. Aktywny wolny termin mozna ukryc wprost z jego
karty w kalendarzu - od tej chwili kursanci nie moga go zobaczyc ani zarezerwowac.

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

Dotkniecie terminu otwiera arkusz od dolu ekranu: godzina, dzien w formacie
dd.mm.rrrr i instruktor stoja w nim po jednym razie, ponizej pojazd i dlugosc
jazdy. Przycisk akcji ma wlasna stopke pod przewijana trescia, wiec przy 390 px
widac go bez przewijania. „Przełóż termin” przy wlasnej jezdzie zamyka arkusz i
pokazuje nad kalendarzem pasek przekladania, w ktorym wybiera sie nowy wolny
termin.

Wolne terminy, ktore wymagaja wiecej godzin praktyki, niz zostalo w kursie, sa oznaczone
(a nie ukrywane), a gdy nie zostaly juz zadne godziny praktyki, kursant widzi
stosowny komunikat. Jesli kurs nie ma jeszcze przypisanego instruktora, zamiast
kalendarza pojawia sie karta wyjasniajaca sytuacje wraz z lista dostepnych
terminow.

Wolny termin powstaje z polaczenia kilku warstw: godzin pracy szkoly, grafiku
instruktora, urlopow i niedostepnosci, dodatkowych terminow oraz juz
zaplanowanych lekcji i aktywnych propozycji. Aktywna propozycja lekcji blokuje
termin, dopoki kursant jej nie zaakceptuje, nie odrzuci albo nie wygasnie ona 24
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

System nie pozwoli zapisac zmiany dostepnosci, ktora wyrzucilaby juz zaplanowana
lekcje poza godziny pracy szkoly lub instruktora. Przed potwierdzeniem urlopu,
zamkniecia albo usuniecia dodatkowego terminu aplikacja pokazuje liste
kolidujacych lekcji i blokuje zapis, dopoki konflikty nie znikna - najpierw
trzeba te lekcje przelozyc lub odwolac.

Gdy osoba nie może przełożyć ani odwołać kolidującej lekcji (instruktor bez
zarządzania zajęciami), okno (dodanie urlopu i usunięcie wpisu) mówi, że
przełożenie albo odwołanie jazdy wykonuje biuro szkoły, czyli osoba z uprawnieniem
„Zarządzanie zajęciami".

Zmiana tygodniowego grafiku jest traktowana jako szeroka zmiana, wiec sprawdzane
sa wszystkie przyszle lekcje. Dodanie pojedynczego urlopu albo usuniecie
dodatkowego terminu sprawdza tylko lekcje w tym konkretnym zakresie. Samo dodanie
dostepnosci albo zdjecie niedostepnosci nigdy nie uniewazni istniejacych lekcji.
Niedostepnosc ustawiona na konkretna date blokuje termin nawet wtedy, gdy
tygodniowy grafik normalnie by go dopuszczal.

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
