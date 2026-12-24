# Lekcje jazdy

Moduł lekcji łączy w jednym miejscu umawianie, prowadzenie i dokumentowanie jazd
praktycznych. Szkoła i instruktor pracują z panelu szkoły (**Szkoły > Lekcje**),
a kursant umawia i śledzi swoje jazdy w sekcji **Moje kursy**.

## Widok lekcji w szkole

Panel lekcji szkoły jest podzielony na zakładki:

- **Przegląd** - podsumowanie z licznikami i skrótami do pozostałych zakładek. Zaczyna od zaległości: karty „Jazdy do potwierdzenia” i „Dokumentacja do uzupełnienia” stoją pierwsze, a „Historia lekcji” na końcu. Liczniki nad kartami to płaskie kafle bez ramki karty, bo nic nie otwierają; otwiera karta z przyciskiem „Otwórz”. Karta „Dzisiejsze jazdy” liczy dzisiejsze jazdy w zakresie patrzącego i otwiera „Nadchodzące” z filtrem „Dzisiaj”, więc liczba i lista dotyczą tych samych jazd; kalendarz instruktora otwiera się z własnej zakładki.
- **Nadchodzące** - lista zaplanowanych lekcji z filtrami (pusta mówi planującemu, kiedy pojawi się „Zaplanuj jazdę”, i prowadzi go do kursantów tylko wtedy, gdy ma wgląd w ich listę, a instruktorowi, że jazdy przyjdą po przypisaniu kursantów); można zawęzić do dziś, jutro albo najbliższych 7 dni, szukać po imieniu, nazwisku lub e-mailu kursanta oraz filtrować po kategorii prawa jazdy, a w szkole z więcej niż jednym instruktorem także po instruktorze (parametr `instruktor`). Filtr instruktora zawęża tylko zakres patrzącego: instruktor widzący wyłącznie swoje jazdy go nie ma, a osoba bez zarządzania lekcjami nie dostaje listy instruktorów. Okno wycofania pojazdu otwiera tę listę zawężoną do jednego pojazdu (parametr `pojazd`); nad listą stoi wtedy informacja „Pokazujesz jazdy jednego pojazdu.” z linkiem „Pokaż wszystkie”.
- **Kalendarz** - grafik instruktora. Instruktor widzi swój własny grafik; pracownik z szerszymi uprawnieniami może wybrać, którego instruktora ogląda.
- **Jazdy do potwierdzenia** - minione jazdy, które czekają na zamknięcie (oznaczenie jako zakończona albo nieobecność). Zakładka jest widoczna tylko dla instruktorów i pracowników zarządzających lekcjami. Link do jednej jazdy (z karty „Do potwierdzenia” w Operacjach albo ze skrzynki) otwiera ją z wyróżnioną jazdą (parametr `jazda`).

**Kto zamyka jazdę.** Zakończenie jazdy i oznaczenie nieobecności to czynność
instruktora, który ją prowadził - nie tylko pracownika zarzadzajacego lekcjami.
Instruktor zamyka **wyłącznie swoje** jazdy; żeby zamknąć cudza, trzeba
uprawnienia do zarządzania lekcjami. Wcześniej trasa zadała uprawnienia do
zarządzania, więc panel pokazywał instruktorowi przycisk **Zakończ**, który
kończył się odmowa - zakładka Jazdy do potwierdzenia była dla niego widoczna i bezużyteczna
jednocześnie.

- **Przeszłe** - historia lekcji zakończonych, odwołanych, nieobecności i starszych zaplanowanych. Ma wyszukiwanie kursanta, filtr kategorii i filtr instruktora jak „Nadchodzące”; filtra terminu nie ma, bo jego zakresy (dziś, jutro, 7 dni) patrzą do przodu. Zaczyna od najnowszych: pierwsza strona to ostatnie jazdy, które już się zaczęły, a starsze są na kolejnych. Jazda odwołana na termin w przyszłości też należy do historii, ale stoi za nimi wszystkimi. „Nadchodzące” i „Jazdy do potwierdzenia” idą od najwcześniejszej.

**Jedno „dziś”.** Dzisiejsze jazdy to te, które zaczynają się dziś i jeszcze się
nie skończyły: jazda trwająca się liczy, zakończona przechodzi do jazd do potwierdzenia.
Jedna reguła backendu (`remaining_today_q`) liczy blok „Dziś N jazd, najbliższa
…” na Starcie, kafel lekcji w centrum szkoły i filtr „Dzisiaj” na liście lekcji,
więc wieczorem po ostatniej jeździe wszystkie trzy mówią zero, a „najbliższa” to
jazda, która się jeszcze nie skończyła.

**Potwierdzenie zamknięcia.** Tak jak w aplikacji mobilnej, okno potwierdzenia
w panelu nazywa skutek zamknięcia („godziny praktyki zostaną zaliczone
kursantowi" dla zakończenia, „jazda zostanie zamknięta jako nieodbyta z winy
kursanta" dla nieobecności) i przypomina, że tej operacji nie da się cofnąć z
tego ekranu, zamiast pytać ogólnikowo „czy na pewno".
Pod tytułem oba okna nazywają jazdę, którą zamykają: kursant, dzień i godziny
(„Jan Kowalski · 02.10.2026 · 13:00-14:30”). „Zakończ jazdę” mówi też, że
powstaje karta zajęć czekająca na podpis instruktora i kursanta, z linkiem do
zakładki „Do uzupełnienia”, a komunikat po zakończeniu powtarza ten następny
krok i ma przycisk „Do uzupełnienia”.
Gdy backend odmawia zamknięcia (jazda jeszcze się nie zaczęła, kurs jest
zamknięty, brak uprawnienia), komunikat podaje jego powód, a nie ogólne „Nie
udało się…”.

**Menu „Akcje” przy jeździe.** W zakładkach Jazdy do potwierdzenia, Nadchodzące i Przeszłe
menu ma jedną akcję wypełnioną: **Zakończ**, na pierwszym miejscu. Pod nią stoi
„Zmień termin” albo dokumentacja jazdy, a **Odwołaj** i **Nieobecność** są po
separatorze, z obrysem. Wybór Zakończ, Odwołaj albo Nieobecność zamyka menu i
zostawia samo okno, a zamknięcie okna bez zapisu oddaje fokus przyciskowi
„Akcje”. Miniona jazda, która wciąż jest zaplanowana, ma przy nazwisku plakietkę
**Do potwierdzenia**. Backend wystawia ją jako `awaitingSettlement`, liczone tą samą
regułą co zakładka Jazdy do potwierdzenia, więc wiersz i lista się nie rozjadą.
Zakończona jazda, której karta czeka jeszcze na podpis, ma plakietkę **Czeka na
podpis** (`awaitingSignature`), liczoną regułą zakładki Do uzupełnienia: szkoła
prowadzi dokumentację w aplikacji, a karta jazdy jest szkicem albo czeka na
podpisy. Zakładki Jazdy do potwierdzenia i Do uzupełnienia mają na pasku
zakładek liczbę pozycji z tej samej listy, którą otwierają; osoba bez dostępu
do zakładki nie widzi ani jej, ani liczby.

## Umawianie lekcji przez szkole

Szkoła umawia lekcję w oknie planowania. Najpierw wybiera **źródło lekcji** -
aktywny kurs kursanta albo wykupione **saldo godzin** (jazdy bez kursu). Potem
wskazuje instruktora, pojazd, datę i czas trwania jazdy (zwykle 60, 90 lub 120
minut). Z czasu trwania wynikają godziny praktyki zapisane przy jeździe: 60
minut to jedna godzina, więc jazda 90-minutowa to 1,5 godz. Ta sama reguła ma
jedno miejsce w backendzie i liczy godziny także w danych demo, dzięki czemu
saldo godzin kursanta zgadza się z sumą czasu jego jazd. Termin jazdy spoza lat
1900–2100 jest odrzucany zdaniem „Podaj datę z lat 1900–2100.”.

Okno wypełnia tylko to, co wie z miejsca, z którego je otwarto: karta kursanta
podaje jego kurs i przypisanego instruktora, kalendarz instruktora swojego
instruktora, a zmiana terminu wszystko z planowanej jazdy. Otwarte z przeglądu
lekcji albo z listy jazd, „Zaplanuj jazdę” i „Wpisz jazdę, która się odbyła”
zaczynają z pustym kursantem, instruktorem i pojazdem, bo pierwsza pozycja
listy nie jest niczyim wyborem. Zapis bez nich pokazuje „Wybierz kursanta albo
saldo godzin.”, „Wybierz instruktora.” i „Wybierz pojazd.”. Kursant, którego
kategorii nie uczy wybrany instruktor albo nie ma wybranego pojazdu, czyści te
pola zamiast podstawiać pierwsze pasujące.

- **Rozróżnienie kursów tej samej osoby** - wiersz kursu na liście źródeł niesie datę rozpoczęcia kursu („od DD.MM.RRRR"), bo bez niej dwa zapisy tej samej osoby na tę samą kategorię wyglądają identycznie. To ta sama odpowiedź, która okno egzaminu dostało wcześniej, i z tego samego powodu: nazwa kursu bywa u jednej osoby ta sama, instruktor często nie jest przypisany, a data rozpoczęcia jest zawsze wypełniona i zawsze inna. Kursy jednej osoby idą od najnowszego, tak jak wszędzie indziej w produkcie, więc aktualny stoi na liście pierwszy.
- **Podpowiedzi wolnych terminów** - zamiast ręcznie porównywać grafiki, szkoła widzi gotową listę realnie wolnych okienek wybranego instruktora. Lista uwzględnia godziny pracy szkoły i instruktora, jego urlopy i dodatkowe terminy oraz zajęte już lekcje instruktora, pojazdu i kursanta. Nie podpowiada godzin w zamknięciu szkoły ani dnia, w którym kursant ma już dzienny limit jazd z § 11 (ta sama reguła, którą sprawdza zapis); taki dzień mówi, dlaczego jest pusty („Szkoła jest zamknięta: …”, „Kursant ma już tego dnia dzienny limit jazd z § 11.”). Kliknięcie podpowiedzi wstawia datę i godzinę; godzinę można też wpisać ręcznie.
- **Dopasowanie do kategorii** - do wybranej kategorii da się przypisać tylko instruktora i pojazd, które ją obsługują. Jeśli nie ma pasującego instruktora ani aktywnego pojazdu, lekcji nie da się zapisać.
- **Zasięg oddziału** - pracownik z zasięgiem oddziałów widzi na liście źródeł i pojazdów tylko to, co należy do jego oddziałów. Saldo godzin sięga tak daleko jak zamówienie, z którego powstało: zamówienie złożone w oddziale należy do tego oddziału, a zamówienie bez oddziału (np. zakup kursanta z aplikacji) jest dostępne dla całej szkoły. Pojazdy zawężają się jak lista pojazdów, a kursy jak lista kursantów. Podgląd wolnych terminów, zapis jazdy, wpis jazdy wstecz i przeniesienie jazdy stosują tę samą regułę, więc saldo, kurs albo pojazd spoza zasięgu są dla tej osoby niedostępne; jazdę, która już ma kurs, można przenieść bez zmiany kursu.
- **Temat i miejsce startu** - do lekcji można dopisać temat oraz miejsce i notatkę o miejscu rozpoczęcia (np. plac manewrowy). Miejsce startu widać potem na liście lekcji i na karcie kursanta.
- **Kolizje** - jeśli termin się nie zgadza, system pokazuje przy odpowiednim polu, co jest zajęte: instruktor, pojazd albo kursant ma już lekcję w tym czasie, albo zabrakło godzin praktyki. Ostateczna kontrola odbywa się przy zapisie, więc dwie osoby nie zarezerwują tego samego okienka.
- **Limit godzin dziennie (§ 11)** - kursant może mieć w jednym dniu najwyżej 2 godziny jazd przez pierwsze 8 godzin szkolenia praktycznego (pierwsze 4 godziny dla kategorii AM, A1, A2 i A), potem 3 godziny; 4 godziny dziennie dopuszczają wyłącznie kategorie ciężarowe i autobusowe (C1, C1+E, C, C+E, D1, D1+E, D, D+E). O fazie szkolenia decydują godziny zaliczone w kursie przed tym dniem razem z jazdami zaplanowanymi na wcześniejsze dni; odwołanie jednej z tych wcześniejszych jazd nie sprawdza ponownie jazd zaplanowanych po niej. Do sumy dnia liczą się jazdy zaplanowane, zaproponowane i zakończone tego dnia w tej samej kategorii, z kursu i z salda razem; odwołane, wygasłe i nieobecności nie liczą się wcale. Jazda ponad limit jest odrzucana z komunikatem nazywającym § 11 ust. 1 rozporządzenia w sprawie szkolenia osób ubiegających się o uprawnienia do kierowania pojazdami oraz sumę godzin tego dnia. Ta sama reguła obowiązuje przy zmianie terminu, wpisie wstecznym i samodzielnej rezerwacji kursanta. Teorii limit nie dotyczy.
- **Zaległość przy źródle lekcji** - jeśli kursant ma nieopłaconą, przeterminowaną ratę, jego pozycja na liście źródeł niesie kwotę zaległości od razu, bez przechodzenia na kartę kursanta. Ostrzeżenie niczego nie blokuje, decyzję o wstrzymaniu szkolenia podejmuje szkoła (L26-FIN-02).

Okno „Zaplanuj jazdę" (oraz „Zmień termin") przyjmuje wyłącznie datę w
przyszłości - kalendarz blokuje wybór dnia, który już minął.

„Zmień termin”, które zostawia ten sam termin, instruktora i kursanta, a
zmienia tylko miejsce startu, temat albo pojazd, poprawia jazdę w miejscu: zostaje
ta sama jazda z tą samą historią, kursant nie dostaje „Zmieniono termin jazdy”,
a nic nie jest odwoływane. Dopiero inny termin, instruktor albo kursant
przekłada jazdę: stara dostaje status odwołanej z powodem „Lekcja przełożona na
inny termin.”, powstaje nowa, a kursant dostaje powiadomienie o przełożeniu.
Jazda zastąpiona w ten sposób nie liczy się jako odwołana w saldzie godzin, na
liście kursantów ani w ryzykach kursanta.

### Wpisanie jazdy, która już się odbyła

Jeśli instruktor zapomni wpisać jazdę z góry, biuro albo właściciel (osoba z
uprawnieniem do zarządzania lekcjami) może zapisać ją wstecznie osobnym
oknem „Wpisz jazdę, która się odbyła", obok „Zaplanuj jazdę". To okno
przyjmuje wyłącznie dzisiejszą albo wcześniejszą datę - dokładne
uzupełnienie okna zwykłego planowania, bez dnia, który przyjęłyby oba naraz
albo żadne z nich. Jazdy z kursu nie da się wpisać z datą sprzed rozpoczęcia
tego kursu („Jazda nie może być wcześniejsza niż data rozpoczęcia kursu.”), tak
jak egzaminu.

Zapis wsteczny tworzy lekcję od razu jako zakończoną: jedno przesłanie
formularza zapisuje jazdę i zamyka ją, zamiast zostawiać drugi krok w
zakładce „Jazdy do potwierdzenia" (ta zakładka służy zaległościom, które
szkoła zapomniała zamknąć, nie jazdom wpisywanym świadomie po fakcie).
Wszystkie zwykłe reguły nadal obowiązują: limit godzin kursu albo salda,
dobowy limit godzin z § 11, kolizja instruktora, pojazdu i kursanta, zamknięty kurs blokuje wpis tak
samo jak zwykłe planowanie, a termin poza zadeklarowaną dostępnością
instruktora wymaga tego samego potwierdzenia „Dodaj dostępność i zapisz
mimo to", co zwykłe planowanie.

Taki wpis jest trwale oznaczony jako **dodany później**: lekcja i wpis w
książce ewidencji niosą datę i osobę zapisu, a historia dokumentacji lekcji
ma osobne zdarzenie „Zapisano jazdę wsteczną". Instruktor przypisany do
jazdy nadal musi ją podpisać jak każdą inną - jeśli jazda nie miała
miejsca, to jest naturalny moment odmowy. Brak górnego limitu, jak daleko
wstecz można wpisać jazdę - jedynym zabezpieczeniem przed nadużyciem jest
uprawnienie, ślad audytowy i proces podpisu instruktora i kursanta.

## Propozycje terminów

Zamiast od razu planować jazdę, szkoła może wysłać ją jako **propozycję terminu**.
Taka lekcja czeka na decyzję kursanta i już blokuje instruktora, pojazd oraz
godziny praktyki, żeby termin nie został zajęty podwójnie. Propozycja musi
zaczynać się później niż za 24 godziny, aby kursant miał czas na odpowiedź.
Gdy kursant nie ma jeszcze aktywnego konta, okno ostrzega, że propozycji nie
zobaczy, dopóki nie ustawi hasła, i podsuwa zaproszenie do konta (`auth.md`).

Kursant widzi propozycję z terminem ważności i może ją **potwierdzić** albo
**odrzucić**. Potwierdzona propozycja staje się zaplanowana lekcja, odrzucona
zwalnia termin. Propozycja bez odpowiedzi wygasa na 24 godziny przed planowanym
startem.

## Wolne terminy i grafik instruktora

Kalendarz instruktora pokazuje jego lekcje, wolne terminy do rezerwacji, bloki
niedostępności i tło z jego dostępnością. Jazda spoza zasięgu czytającego (np. jazda
innego oddziału instruktora pracującego w kilku oddziałach) zostaje w kalendarzu jako
zajęty termin podpisany „Kursant poza Twoim zasięgiem”, bez miejsca zbiórki, kursu i
akcji zakończenia, tak jak w podglądzie zmian dostępności. Instruktor (lub szkoła) przygotowuje
**wolne terminy**, które kursant może potem sam zarezerwować:

- **Ręczne dodawanie** - z pustego miejsca w kalendarzu można utworzyć pojedynczy wolny termin; formularz podpowiada standardowy zakres i od razu pokazuje, czy termin mieści się w dostępności, czy koliduje z inną pozycją.
- **Generowanie wolnych terminów** - dla wybranego zakresu dat instruktor tworzy wolne terminy hurtowo. Najpierw widzi **podgląd** propozycji pogrupowanych po dniach (terminy 60, 90 i 120 minut, z priorytetem preferowanej długości jazdy), może je edytować, dodawać, kopiować na kolejny dzień lub usuwać, a dopiero potem zapisuje. Nic nie zapisuje się przed zatwierdzeniem. Wynik podglądu mówi o liczbie z poprawną odmianą, np. „Wygenerowano 2 proponowane terminy.”
- **Szczegóły dni** - podgląd tłumaczy, dlaczego dany dzień nie dostał terminów albo ma luki: brak dostępności, dzień całkowicie zablokowany, dzień przeszły, za krótki zakres albo zakres zajęty lekcja, niedostępnością lub istniejącym wolnym terminem.
- **Kolejność w oknie** - po kliknięciu „Wygeneruj podgląd” okno przewija się do wyniku: najpierw lista propozycji, notatka i „Zapisz wygenerowane terminy”, a pod nimi „Szczegóły dni”, której dni są domyślnie zwinięte. Podgląd bez propozycji to spokojna informacja, a nie czerwony błąd. Zakres dat zaczyna się od dziś, a gdy widoczny tydzień już minął, od następnego tygodnia.
- **Zastępowanie wolnych terminów** - opcjonalnie można zastąpić dotychczasowe wolne, przyszłe terminy nowymi, żeby w kalendarzu nie zostawały nieaktualne okienka. Termin zajęty już lekcja nigdy nie zostaje usunięty.

Instruktor ustawia też swoją **preferowaną długość jazdy** (60, 90 lub 120 minut),
od której startuje generator.

### Czytanie kalendarza

Nad siatką stoi **legenda**: kliknięcie pozycji chowa lub przywraca dany typ
wpisu, a licznik obok mówi, ile typów jest widocznych i ile wpisów schowały
filtry. Obok niej stoi klucz wzorów, bo dwa stany karty rozpoznaje się nie po
kolorze: **propozycja ma przerywaną ramkę**, a **nieobecność jest zakreskowana
w skos**. Licznik, liczba schowanych wpisów i przycisk „Pokaż wszystko” stoją w
polu stałej wielkości, więc schowanie typu nie przesuwa siatki. Gdy w wybranym
dniu zostały tylko schowane wpisy, widok dnia mówi to pod osią czasu, nie nad
nią. Legenda pojawia się dopiero od dwóch typów wpisów: filtr z jednym typem
umiałby tylko schować cały kalendarz.

**Własne godziny instruktora są tłem.** W swoim kalendarzu instruktor widzi
własny grafik (godziny z tygodnia i dodatkowe godziny z wyjątków) jako warstwę
pod jazdami: da się ją przeciągnąć i zmienić, ale nie konkuruje z jazdą, więc
jazda 10:00-11:30 w sobotnich godzinach 09:00-13:00 nie ma czerwonej ramki ani
trójkąta kolizji. Czerwień zostaje dla prawdziwych kolizji: dwóch nakładających
się jazd albo jazdy w czasie własnej niedostępności (urlopu, blokady).

**Klawiatura:** strzałki przechodzą po wpisach, Home i End po dniu. Skrót
**Alt+N** (dodaj wpis w najbliższym wolnym terminie) działa i jest podpowiadany
tylko w kalendarzu, który ma akcję dodawania, czyli w grafiku instruktora; w
kalendarzu szkoły, kursanta i w kalendarzu zbiorczym go nie ma. Także w grafiku
instruktora znika, gdy nie ma czego dodać: bez uprawnienia do wolnych
terminów i bez możliwości zaproponowania jazdy (brak kursantów,
instruktora albo pojazdu) puste pola nic nie otwierają, więc skrót i
podpowiedź też się nie pojawiają.

**Przełącznik Dzień / Tydzień** zmienia zakres, który widać. Wybór zapisuje się
w adresie, więc da się go przesłać razem z resztą filtrów, a strzałki przesuwają
o tyle, ile widać: w widoku dnia o dzień, w tygodniu o tydzień. Na wąskim
ekranie kalendarz zawsze pokazuje jeden dzień i przełącznika nie ma - siedem
kolumn na telefonie jest nieczytelne.

## Rezerwacja lekcji przez kursanta

Kursant aktywnego kursu może sam zarezerwować jazdę u przypisanego instruktora.
Widzi przygotowane przez niego wolne terminy, może je filtrować po długości (60,
90 lub 120 minut) i wybrać konkretne okienko - pojazd i dokładny czas są już
przypisane do terminu. Ten sam widok jest dostępny jako kalendarz, gdzie kursant
widzi swoje jazdy i wolne terminy obok siebie.

Gdy w oglądanym tygodniu kalendarza nie ma żadnego wolnego terminu, nad siatką
stoi informacja z przyciskiem „Najbliższy wolny termin”. Przycisk przenosi
kalendarz na dzień pierwszego wolnego terminu, szukanego tym samym zapytaniem o
zakres kalendarza przez 31 dni od dnia po tym tygodniu (albo od dziś, gdy tydzień
już minął). Gdy w tym czasie nie ma żadnego, informacja podaje, do kiedy szukano,
i odsyła do szkoły. Kurs bez przypisanego instruktora tej informacji nie ma, bo
nowe wolne terminy nie mogą się w nim pojawić.

Wybór dnia z kalendarza (ikona obok strzałek) oznacza kropką dni, w których
kursant ma co najmniej jeden termin do zarezerwowania: od przypisanego
instruktora, z godziną startu w przyszłości, z wolnym pojazdem i nie dłuższy niż
godziny, które zostały w kursie. Dni liczy backend dla oglądanego miesiąca
(`calendar/bookable-days`) tą samą regułą, którą siatka oznacza termin jako
„Możesz zarezerwować”, a po przejściu do innego miesiąca kalendarz dociąga jego
dni. Czytnik ekranu dopisuje do daty „są wolne terminy”. Kropka, tak jak siatka,
nie sprawdza dobowego limitu z § 11; ten sprawdza dopiero zapis.

Kursant nie zarezerwuje więcej godzin, niż zostało mu w kursie - już zaplanowane i
zaproponowane jazdy pomniejszają dostępną pulę. Obowiązuje go też dobowy limit
godzin z § 11, ten sam co w panelu szkoły. Jeśli kurs nie ma aktywnego
przypisanego instruktora, samodzielna rezerwacja jest niedostępna.

O tym, czy jazdę można jeszcze przełożyć albo odwołać i czy odwołanie kosztuje
godziny, decyduje backend: każde zdarzenie jazdy w kalendarzu kursanta niesie
`canReschedule`, `canCancel`, `cancellationCost` (`free` albo
`hours_forfeited`) i `freeChangeDeadlineAt` (chwila końca okna), liczone z tej
samej reguły okna, którą sprawdza zapis. Web i aplikacja mobilna czytają te pola
zamiast liczyć godziny po swojemu; `cancellationPolicyHours` zostaje w
odpowiedzi tylko po to, żeby napisać kursantowi treść zasady.

## Prowadzenie i dokumentowanie lekcji

Po lekcji szkoła dokumentuje jej przebieg:

- **Zakończona** - jazda się odbyła; dopiero wtedy zużywają się godziny praktyki.
- **Nieobecność** - kursant się nie stawił. Nieobecności nie można później oznaczyć jako zakończonej.
- **Przełożenie** - zaplanowaną lekcję lub propozycję można przenieść na inny termin; stary termin zostaje zwolniony, a w jego miejsce powstaje nowy z tym samym statusem.
- **Odwołanie** - zaplanowaną lekcję lub propozycję można odwołać, co zwalnia termin i zarezerwowane godziny; okno odwołania mówi o tym przed potwierdzeniem.

Każda lekcja ma czytelny status: do potwierdzenia (propozycja), zaplanowana,
zakończona, odwołana, nieobecność albo wygasła.

Dokumentację jazdy otwiera zarządzanie zajęciami w zasięgu danych tej osoby:
całej szkoły albo jej oddziałów. Jazda z innego oddziału jest niedostępna także
wtedy, gdy ktoś zna jej identyfikator, tak samo jak nie ma jej na liście jazd.
Instruktor niezależnie od zasięgu dokumentuje jazdy, które sam prowadził.

### Planowanie bez instruktora

Przycisk „Zaplanuj jazdę” w nagłówku Lekcji pokazuje się, gdy któryś aktywny
kursant ma instruktora uczącego kategorii jego kursu i szkoła ma pojazd. Gdy
kursanci czekają, a nikt nie uczy ich kategorii, osoba zarządzająca kadrą widzi
w tym miejscu „Dodaj instruktora”, prowadzące do zespołu z kodem dołączenia, a
okno planowania nie otwiera się w stanie, którego nie da się zakończyć.

### Gdzie się co robi z dokumentacją

Dokumentacja lekcji mieszka w dwóch miejscach, podzielona według tego, jak
często się do niej wraca.

**Okno „Dokumentacja lekcji"**, otwierane z listy jazd, trzyma pracę codzienną:
podgląd wpisu oficjalnego i notatki instruktorskiej, podpisy (instruktora,
potwierdzenie podpisu kursanta, zamknięcie wpisu) oraz edycję wpisu, dopóki
jest edytowalny. Operator otwiera je z listy i wraca do listy, więc okno mieści
się na ekranie: przewijają się tylko pola, a tytuł z nazwiskiem kursanta i
przyciski („Anuluj”, „Zapisz dokumentację” albo „Edytuj”) zostają na miejscu,
także na telefonie. Zamknięcie okna z edycją, w której coś
zmieniono (X, Escape, kliknięcie obok, przejście linkiem), najpierw pyta
„Odrzucić niezapisane zmiany?”; „Wróć do edycji” zostawia wpisany tekst, „Odrzuć zmiany” porzuca
edycję. Szkicu nikt nie zapisuje: ponowne otwarcie czyta dokumentację od nowa,
więc to, co widać, jest zawsze stanem serwera.

Wpis oficjalny i notatka instruktorska zapamiętują, w jakim stanie otwarto okno. „Zapisz dokumentację” odmawia z komunikatem „Ten wpis zmienił się, zanim zapisałeś swoje zmiany.”, jeśli w międzyczasie ktoś inny zmienił którąkolwiek z zapisywanych części, i wtedy nie zapisuje żadnej z nich. Bez tej odmowy instruktor i biuro edytujący tę samą jazdę cofaliby nawzajem swoje poprawki. Po odmowie wystarczy zamknąć okno i otworzyć je ponownie.

**Strona `/szkoly/<szkoła>/lekcje/<jazda>/dokumentacja`** trzyma to, co robi się
rzadko i co potrzebuje własnego adresu: zakres uprawnień w tym widoku, historię
zmian, korekty wpisu oficjalnego wraz z ich zatwierdzaniem i odrzucaniem oraz
przejście do widoku wydruku. Strona jest osiągalna z okna i z wiersza jazdy na
liście. Link w oknie nazywa tylko to, co patrzący może tam otworzyć: pełny zestaw
to „Historia, korekty i wydruk”, osoba z samym prawem eksportu widzi „Wydruk”, a
ktoś bez historii, korekt i wydruku nie dostaje linku wcale. Backend odsyła w
`permissions` flagę `canViewAuditLog` obok `canCorrectOfficialEntry` i
`canExportOfficialEntry`; nazwa linku wynika z tych trzech flag. Wydruk ma jedno wejście, stronę
`/szkoly/<szkoła>/lekcje/<jazda>/dokumentacja/wydruk`, która sama pobiera
zestawienie i sama odnotowuje ten dostęp w historii.

„Wróć do lekcji” na stronie dokumentacji i na wydruku prowadzi na listę, z
której ktoś przyszedł („Nadchodzące”, „Historia”, „Do uzupełnienia” albo
„Jazdy do potwierdzenia”), razem z jej filtrami i stroną. Adres listy jedzie w parametrze
`powrot`; inna wartość niż lista lekcji tej szkoły (także wejście z
operacji albo wpisany adres) prowadzi na „Nadchodzące”. Przycisk „Historia” w
„Do uzupełnienia” widzi tylko osoba, która
może czytać historię zmian wpisu (uprawnienie edycji dokumentacji albo
zarządzania lekcjami); instruktor bez niego nie dostaje linku, który kończy się
odmową.

Karta przeprowadzonych zajęć kursanta (wydruk z karty „Dokumentacja szkolenia” w
zakładce „Jazdy”), dopóki ma braki,
zaczyna się od strony kontrolnej. Braki szkoły i kursu stoją na niej pierwsze,
a braki wpisów są zgrupowane pod jazdą, której dotyczą: „Jazda z 02.10.2026,
13:00”, pod nią najpierw blokujące, potem ostrzeżenia. Ten sam opis z datą i
godziną jazdy niesie każdy komunikat braku, także na karcie kursanta, więc nie
trzeba dopasowywać go do wiersza tabeli. Kolumna „Godziny” w tabeli wpisów
podaje datę raz („14.08.2026, 08:00–09:30”). Datę końca dopisuje tylko jazda,
która kończy się następnego dnia.

Jednostki praktyczne wpisu, które nie zgadzają się z godzinami jazdy (np.
„15” wpisane zamiast „1,5”), zapisują się, bo korekta bywa zamierzonym rozjazdem
licznika i książki, ale strona kontrolna pokazuje je jako „Blokujące” przy tej
jeździe. Wiersz „Zgodność z książką jazd” wskazuje wtedy ten wpis („Niezgodne: Jazda z
02.10.2026, 10:00 ma jednostki niezgodne z godzinami jazdy”) zamiast kazać
szukać brakujących wpisów.

Karta „Dokumentacja szkolenia” na zakładce Lekcje kursanta czyta tę samą
zgodność liczników: gdy suma wpisów oficjalnych nie zgadza się z licznikiem
kursu (np. licznik 12 godz. i jeden wpis), karta zostaje przy swoim stanie
(„Gotowa”, „Z ostrzeżeniami” albo „Niekompletna”) i ma obok odznakę
„Niezgodne”, a pod liczbą wpisów stoją obie wartości z odsyłaczem „Sprawdź
braki na podglądzie karty”. Rozbieżność nie blokuje stanu „Gotowa”, ale nie da
się jej przeoczyć.

## Retencja dokumentacji szkoleniowej

Dokumentacja jest przechowywana, bo wymaga tego prawo, a nie dlatego, że ktoś
wyraził zgodę - dlatego kursant nie może zażądać jej usunięcia, a system nie
kasuje jej przy okazji usuwania konta, szkoły czy lekcji. Obowiązują dwa różne
okresy (par. 18 rozporządzenia, Dz.U. 2018 poz. 1885):

- **Karta przeprowadzonych zajęć** - wpisy z jazd żyją **24 miesiące od
  ostatniego wpisu** i są wtedy niszczone. Jedna nowa jazda przedłuża całą
  kartę, bo zegar liczy się od najnowszego wpisu, nie od każdego z osobna.
- **Książka ewidencji osób szkolonych** - wiersz kursanta żyje **10 lat** i
  przezywa zniszczenie karty.

Zanim karta zostanie zniszczona, **suma godzin przepisuje się do książki
ewidencji** (par. 18 ust. 3) - w jednej transakcji, więc karta nie może zniknąć
bez pozostawienia po sobie godzin. Wpis, który nie jest powiązany z kursem, nie
jest niszczony nigdy: nie ma dokąd przepisać jego godzin.

Niszczona jest **karta, nie dziennik dostępów**: log audytu dokumentacji
przezywa zniszczenie i dostaje wpis „zniszczono kartę zajęć po okresie
retencji", więc pozostaje datowany dowód, że zniszczenie nastąpiło i było
terminowe.

Sama lekcja zostaje w systemie - jest rekordem operacyjnym i finansowym. Żeby
zniszczenie nie dało się cofnąć, próba odtworzenia wpisu z ocalałej lekcji
(edycja, podpis, korekta, eksport) jest **odrzucana**, a panel nie zgłasza
zniszczonej karty jako brakującego wpisu do uzupełnienia.

Zniszczenie uruchamia komenda `destroy_expired_lesson_cards` (z `--dry-run` do
podglądu, ile kart jest wymagalnych). Komenda jest idempotentna, ale nie ma
jeszcze harmonogramu - dziś uruchamia się ją ręcznie.

## Saldo godzin praktyki

- **Godziny w ramach kursu** - lekcje kursowe rezerwują pozostałe godziny praktyki już w chwili umawiania, więc ani szkoła, ani kursant nie zaplanują więcej jazd, niż przewiduje kurs. Godziny wliczają się ostatecznie dopiero po zakończeniu lekcji.
- **Saldo godzin bez kursu** - jazdy doszkalające nie wymagają zakładania kursu. Po zakupie odpowiedniej usługi kursant dostaje **saldo godzin**, z którego szkoła umawia pojedyncze lekcje. Saldo pokazuje godziny dostępne, zarezerwowane i zużyte. Zaplanowane lekcje i propozycje rezerwują godziny, ale zużywają je dopiero po zakończeniu jazdy; odwołanie lub przełożenie zwalnia rezerwacje. Lekcje z salda są oznaczone plakietka **Saldo godzin**.

## Jazda w aplikacji mobilnej

Instruktor otwiera pojedynczą jazdę z ekranu startowego szkoły (dzisiejsze
jazdy, jazdy do uzupełnienia) albo z agendy tygodnia. W kalendarzu klikalna jest
wyłącznie jazda: wolne terminy, dostępność i bloki niedostępności to tło
grafiku, a wyróżnienie ich obietnicą ekranu, którego nie ma, byłoby ślepym
zaułkiem.

Ekran układa jazdę w kolejności, w jakiej instruktor jej potrzebuje:

- **Kiedy**, godziny i długość jazdy dużym drukiem, ze statusem, bo po to
  najczęściej się tu wchodzi.
- **Z kim**, kursant, a pod nim **telefon i e-mail jako przyciski**. To jest
  powód, dla którego jazdę otwiera się na telefonie, a nie w panelu: kursanta
  spóźnionego dziesięć minut wybiera się jednym dotknięciem. Numer jest
  wypisany na przycisku, więc pozostaje czytelny nawet wtedy, gdy telefon nie
  potrafi otworzyć dzwonienia.
- **Co i czym**, temat, kategoria, instruktor, pojazd i miejsce zbiórki.
- **Jak się skończyła**, zakończenie, nieobecność, odwołanie albo wygaśnięcie
  propozycji, wraz z notatką i osobą, która zamknęła jazdę. Sekcja pojawia się
  dopiero wtedy, gdy jazda nie jest już otwarta.
- **Zamknij jazdę**, notatka po jeździe oraz dwa przyciski: _Zakończ jazdę_
  i _Kursant się nie stawił_. Sekcja pokazuje się tylko wtedy, gdy backend
  pozwala na to dla tej konkretnej jazdy; klient nazywa uprawnienie, nie
  wylicza go samodzielnie. Backend odmawia obu akcji, dopóki jazda się nie
  zacznie: rozstrzygnięcie o przebiegu jazdy nie może wyprzedzać samej jazdy,
  więc jazda z jutra nie da się zamknąć dzisiaj.

Ten ekran nie cofa zamknięcia, więc każde pyta o potwierdzenie, a pytanie
nazywa skutek („godziny praktyki zostaną zaliczone kursantowi"), zamiast
pytać „czy na pewno". Pomyłkę da się poprawić później, nie stąd: status
lekcji jest jednym z pól, które przyjmuje audytowana korekta opisana niżej,
razem z cofnięciem zaliczonych godzin. Ekran nie zgaduje też nowego statusu:
przerysowuje się z jazdy, którą odesłał serwer, więc odrzucone żądanie nie
zostawia na telefonie stanu, którego backend nie ma. Kiedy jazdę zamknął w
międzyczasie ktoś w biurze, aplikacja pokazuje zdanie backendu, a nie własny
komunikat o błędzie.

### Lista jazd i kolejka do potwierdzenia

Agenda tygodnia odpowiada na pytanie „co mam w czwartek". Osobne pytanie
brzmi „co jeszcze mnie czeka", i to jest lista jazd, otwierana filtrem **Do
potwierdzenia**. Jazda, która już się odbyła, a nadal jest zaplanowana, to
niedokończona robota i nic innego w telefonie o tym nie mówi.

Filtry: **Do potwierdzenia**, **Nadchodzące**, **Zakończone** i **Zamknięte
inaczej** (odwołane, nieobecności, wygasłe propozycje). Razem pokrywają
wszystkie statusy backendu i żaden nie występuje w dwóch filtrach naraz,
status, o który nikt nie pyta, to jazda nie do znalezienia, a status w dwóch
miejscach to jazda policzona dwa razy.

„Zakończone" i „Zamknięte inaczej" pytają backend o zakres `past`, tak jak
zakładka **Historia** w panelu, więc zaczynają od najnowszych: pierwsza strona
to ostatnie jazdy, a odwołana na termin w przyszłości stoi za nimi. Zakres nie
zmienia, które jazdy trafiają do filtra, tylko ich kolejność. „Do
potwierdzenia" i „Nadchodzące" idą od najwcześniejszej. Lista kończy się na 50
jazdach, a dopisek pod licznikiem mówi, co jest na górze: „Najnowsze są na
górze." w historii, „Najbliższe są na górze." w nadchodzących, a w kolejce do
potwierdzenia „Potwierdź najstarsze, żeby zobaczyć resztę."

„Do potwierdzenia" pyta backend o zakres `settlement`, tak samo jak zakładka
**Jazdy do potwierdzenia** w panelu. Regułę (jazda zaplanowana, której koniec już minął)
trzyma wyłącznie backend i z tej samej reguły korzystają skrzynka biura oraz
kalendarz kursanta, więc żadne z tych miejsc nie może się rozjechać w
definicji zaległości. Ten sam zbiór ma swój skrócony podgląd
na pulpicie pracy (sekcja „Twój grafik"), pod tą samą nazwą **Do
potwierdzenia**, żeby nie kolidowała z kolejką dokumentacji poniżej, która ma
własną nazwę. Jazda przechodzi z „Dzisiejszych jazd" do „Do potwierdzenia" w
chwili, gdy minie jej koniec, więc nigdy nie stoi w obu grupach naraz, a
jazda zakończona dziś rano jest do potwierdzenia już dziś, nie dopiero jutro.
Liczby na kafelkach pulpitu (jazdy do potwierdzenia, dzisiejsze, jutrzejsze,
nadchodzące) mówią o całym zbiorze, a lista pod nimi pokazuje tylko pierwsze
pozycje, więc siódma jazda do potwierdzenia jest w liczbie, choć nie w podglądzie.

Lista pobiera 50 pozycji. Jeśli jest ich więcej, **mówi o tym wprost**,
pokazanie pięćdziesięciu ze stu dwudziestu bez słowa czytałoby się jak
„masz pięćdziesiąt".

Zakres widzenia jest ten sam, co na liście lekcji: pracownik, który wyłącznie
uczy, czyta swoje jazdy, a jazda kolegi kończy się dla niego brakiem wyniku,
nie komunikatem o braku uprawnień. Ładunek niesie dane kontaktowe kursanta, więc
potwierdzenie, że taka jazda w ogóle istnieje, samo w sobie byłoby wyciekiem.

### Do uzupełnienia: dokumentacja czekająca na podpis

Nad listą jazd stoi wejście do **kolejki dokumentacji**. Zamknięcie jazdy i
podpisanie jej karty to dwie połowy tego samego wieczoru, a druga połowa nie
miała dotąd z telefonu żadnego wejścia: instruktor zamykał jazdy jedną po
drugiej i nie wiedział, ile kart zostało.

Wejście mówi, ile wpisów czeka na podpis i ile z nich jest po terminie („3
wpisy czekają na podpis, 1 po terminie”), a przegląd lekcji w panelu pokazuje
te same dwie liczby na karcie **Dokumentacja do uzupełnienia**. Obie liczby
pochodzą z tego samego wyliczenia w backendzie co plakietka „Do domknięcia” na
stronie głównej, w zakresie widzenia pytającego: instruktor liczy tylko wpisy
ze swoich jazd. Plakietka mówi, co liczy („Do domknięcia: 3 wpisy
dokumentacji”), i jest linkiem do zakładki „Do uzupełnienia” tej szkoły.

Ekran, w panelu i w aplikacji mobilnej, filtruje po poziomie zaległości: **wszystkie**, **wszystkie po terminie**
(to samo, co liczba „po terminie” na karcie w Lekcjach i na Starcie: minął próg
przypomnienia, a karta nie czeka tylko na kursanta; liczy to jedna reguła
backendu), **po terminie** (minął próg przypomnienia, eskalacji jeszcze nie) i
**eskalacja do kierownika** (minął próg powiadomienia kierownika). Odznaka pojawia się dopiero wtedy, gdy próg naprawdę minął,
oznaczanie wpisu sprzed godziny nauczyłoby ignorowania koloru w tydzień.

Wiersz otwiera dokumentację tej jazdy, czyli miejsce, w którym podpisuje się
kartę. **Sama kolejka niczego nie zmienia** i jest to celowe: to lista drzwi, a
nie miejsce do podpisywania hurtem.

**Przypomnienia idą do tego, kto trzyma kartę.** Po progu przypomnienia szkoły
instruktor dostaje przypomnienie o wpisie, którego jeszcze nie podpisał. Gdy
instruktor już podpisał, a brakuje tylko podpisu kursanta, przypomnienie
dostaje kursant, z odnośnikiem prosto do zakładki Jazdy swojego kursu, gdzie
stoi karta do podpisu; instruktor nie dostaje przypomnienia o podpisie, który
już złożył. Eskalacja do kierownika mówi wtedy, że karta czeka na podpis
kursanta, a nie na instruktora.

**Karta podpisana przez instruktora czeka na kursanta.** Po progu przypomnienia
taka karta ma w backendzie stan „Czeka na kursanta” (`STUDENT_SIGNATURE`), a nie
„Po terminie”. Nie liczy się więc do zaległości instruktora: ani w „po terminie”
na Starcie i w przeglądzie lekcji, ani w filtrach „po terminie” i „wszystkie po
terminie” na liście. Lista
„Do uzupełnienia” ma kolumnę **Czeka na** (instruktor albo kursant), a kolumna z
czasem od zakończenia jazdy nazywa się **Od jazdy**. Skrzynka spraw biura dalej
pokazuje brak podpisu kursanta jako sprawę na dziś, bo to biuro go dopilnowuje.
Eskalacja do kierownika działa jak dotąd, niezależnie od tego, na kogo karta
czeka.

### Karta zajęć i podpisy na telefonie

To scenariusz, dla którego ten moduł w ogóle powstał: instruktor zamyka jazdę
przy krawężniku i podpisuje kartę. Rozporządzenie wymaga podpisu **obu stron po
każdych zajęciach** (§ 8 ust. 1) i dopuszcza jako podpis **identyfikator i hasło
nadane w tym systemie** (§ 6 ust. 7), więc nie ma tu nic do rysowania, jest
zalogowana osoba, która potwierdza.

**Kursant podpisuje własnym kontem, a nie na urządzeniu instruktora.** Sesja
pracownika nie jest identyfikatorem i hasłem kursanta, więc podpis złożony w
niej dokumentowałby podpis papierowy zamiast go zastąpić. Karty czekające na
podpis kursant widzi na przeglądzie swojego kursu i podpisuje wskazaną; metoda
podpisu zapisuje się wtedy jako potwierdzenie po zalogowaniu.

**Ekran pokazuje zawsze tylko jeden przycisk**, następny krok w kolejności:
podpis instruktora, potem podpis kursanta u niego, potem zamknięcie karty.
Wyłożenie wszystkich trzech naraz zapraszałoby do podpisania za kogoś, kto stoi
obok, a temu właśnie ma zapobiegać podpis dwustronny.

**Kolejności podpisów pilnuje backend.** Podpis kursanta w systemie i podpis
papierowy odnotowany przez szkołę przed podpisem instruktora dostają odmowę. To,
czy karta czeka na kursanta, panel czyta z pola `canConfirmStudentSignature`
wpisu oficjalnego, a nie z dat podpisów.

**Szkoła odnotowuje wyłącznie podpis papierowy.** Akcja w panelu została przy
tej jednej metodzie: kursant, który nie podpisze sam, podpisuje na papierze, a
pracownik ten fakt zapisuje. Potwierdzenie po zalogowaniu odrzuca tę ścieżkę.

**Podpis instruktora składa wyłącznie instruktor tej jazdy.** To jego
identyfikator i hasło, więc kierownik ani biuro nie podpisują karty za
instruktora, także z uprawnieniem do zarządzania lekcjami: backend odrzuca taki
podpis, a panel i aplikacja nie pokazują przycisku. Kierownik, który sam
poprowadził jazdę, podpisuje ją jak każdy instruktor. Odnotowanie podpisu
papierowego kursanta i zamknięcie karty zostają przy kierowniku, który do
podpisu instruktora widzi na karcie, że czeka ona na instruktora.

**Karta jest zbiorem migawek**, nie formularzem: dane kursanta, kategoria,
numer ewidencyjny instruktora i rejestracja pojazdu zostały zapisane w chwili
zamknięcia jazdy i nie zmieniają się później. Sprzedany za miesiąc samochód
nie ma prawa po cichu przepisać tego, czym jeżdżono w lipcu.

Braki w danych zatrzymują flow **przed** podpisem, a nie na nim: aplikacja
sprawdza te same pola, których wymaga backend, więc instruktor dowiaduje się o
brakach zanim karta trafi do kursanta. Kursant dostaje do podpisu wyłącznie
kartę już podpisaną przez instruktora, czyli taką, która przeszła tę kontrolę.

Zamknięcie karty **blokuje wpis**. Od tego momentu poprawka wymaga korekty z
uzasadnieniem, zatwierdzanej przez szkołę, i potwierdzenie mówi to przed
kliknięciem.

Już pierwszy podpis, instruktora albo kursanta, zamraża wpis: okno nie daje go
edytować i proponuje korektę. O tym, czy wpis jest zamrożony, decyduje backend
polem `isFrozen` wpisu oficjalnego; panel nie wylicza tego z dat podpisów.

Zgłoszenie korekty wymaga osobnego uprawnienia, którego domyślnie nie mają ani
instruktor, ani sekretariat, tylko właściciel szkoły. Ekran karty w aplikacji
mobilnej nazywa to wprost temu, kto go nie ma: karta zamknięta mówi, do kogo
się zwrócić (właściciel albo biuro szkoły), zamiast zostawiać go bez punktu
wyjścia po zauważeniu błędu we własnym podpisanym wpisie.

### Korekta zamkniętej karty i dziennik dostępów

Po zamknięciu wpisu nic go już nie zmienia wprost, **zgłasza się korektę**,
którą zatwierdza szkoła. Dotyczy to także zespołu Drively: w panelu
administracyjnym Django wpis podpisany choćby przez jedną stronę jest tylko
do odczytu, a statusu lekcji ani wpisu nie da się tam zmienić. Sama korekta,
oczekująca czy rozstrzygnięta, też jest tam tylko do podglądu: nie da się jej
dodać, przepisać ani usunąć. Formularz pyta o pole, nową wartość i
**powód**, i to powód jest tą połową, na której recenzent naprawdę podejmuje decyzję.
Pole do korekty zaczyna puste („Wybierz pole do korekty”), bo pierwsze pole z
listy nie jest niczyim wyborem; zapis bez niego pokazuje „Wybierz pole do
korekty.” pod tym polem. Brak nowej wartości albo powodu jest zgłaszany tak samo,
pod polem, którego dotyczy („Podaj nową wartość korekty.”, „Podaj powód
korekty.”), z fokusem na nim i bez przesuwania przycisku „Zgłoś korektę”.
Za długa notatka rozstrzygnięcia („Najwyżej 2000 znaków.”) stoi pod swoim polem
w oknie zatwierdzenia albo odrzucenia.

Nową datę lekcji wybiera się w polu daty, a nowy start albo koniec w polach daty
i godziny, tych samych co w innych formularzach panelu, zamiast wpisywać tekst
w formacie ISO. Do backendu idzie `RRRR-MM-DD` albo `RRRR-MM-DD GG:MM`, a
godzinę bez strefy backend czyta jako czas polski. Data bez godziny
albo godzina bez daty jest zgłaszana jak brak nowej wartości.

Aplikacja wymaga na powód pełnego zdania, choć backendowi wystarczy
cokolwiek niepustego. Korektę zamkniętego dokumentu prawnego czyta później
ktoś, kto ocenia, czy zmiana była zasadna, a słowo „poprawka" nie mówi mu nic.

**Lista pól, które wolno poprawiać, przychodzi z backendu** razem z listą
korekt. Trzymanie jej kopii w aplikacji oznaczałoby drugie źródło prawdy, a
pole zaoferowane w formularzu i odrzucone przy zapisie to formularz, który
zawodzi dopiero po wypełnieniu.

Do jednego pola może być otwarta **tylko jedna korekta naraz**. Dwie
oczekujące zostawiałyby szkole wybór, którą zatwierdzić, a przegrana i tak
zostawałaby w rejestrze jako odrzucona zmiana, której nikt nie chciał.
Korekta statusu czeka na pozostałe: nie da się jej zgłosić ani zatwierdzić,
póki na tej jeździe czeka korekta innego pola („Najpierw rozpatrz pozostałe
oczekujące korekty tej jazdy.”), bo zatwierdzenie statusu oddaje godziny, które
tamta korekta jeszcze przesuwa.

Zgłoszenie i zatwierdzenie korekty każdego pola poza statusem wymaga, żeby
kurs, do którego jazda należy, był wciąż otwarty: zamknięcie zamraża wpis w
książce ewidencji (§ 17), więc korekta zatwierdzona po zamknięciu nie miałaby
już dokąd trafić. Wymaga też, żeby jazda wciąż była odbyta: godziny jazdy
odwołanej albo nieobecności zostały już oddane, więc korekta zatwierdzona po
zmianie statusu doliczyłaby je jeździe, która się nie odbyła.

**Status lekcji** jest jednym z korygowalnych pól, ale jedynym bez wymogu
zablokowanego wpisu: zamknięcie nie ma żadnej innej drogi cofnięcia, więc
korektę statusu można zgłosić nawet dla świeżego, niepodpisanego wpisu.
Zatwierdzenie cofa też godziny zaliczone kursantowi przy zamknięciu, z salda
albo z limitu kursu, w zależności skąd lekcja je wzięła. Licznik kursu traci
tyle, ile zalicza wpis po wcześniejszych korektach, a nie tyle, ile jazda miała
przy zamknięciu, więc nic z tych korekt nie zostaje na liczniku. Dziś działa tylko
kierunek zakończona → odwołana/nieobecność; odwrotny kierunek (przywrócenie
błędnie zamkniętej jazdy do zakończonej) nie jest jeszcze obsługiwany.

Zatwierdzona korekta pola **Jednostki praktyczne** przesuwa też godziny
zaliczone kursantowi, dokładnie o różnicę starej i nowej wartości, więc
książka ewidencji, rejestr § 17 i zaświadczenie art. 27 pokazują poprawioną
liczbę bez żadnego dodatkowego kroku. Tak samo działa zatwierdzona korekta
**godziny rozpoczęcia albo zakończenia**: przelicza czas trwania i jednostki
praktyczne wpisu z nowej długości jazdy (godzina zegarowa to jedna jednostka) i
przesuwa licznik kursu o różnicę jednostek, więc karta nie zostaje z
jednostkami niezgodnymi z godzinami. Jednostki poprawione wcześniej osobną
korektą zastępuje wtedy wartość wyliczona z godzin. Nadwyżkę ponad plan kursu, którą taka
korekta może odsłonić, produkt zostawia widoczną, tak samo jak przy jeździe z
pakietu godzin dokupionego w trakcie kursu. Korekta nie cofa sama z siebie
już wydanego zaświadczenia ani nie zgłasza z automatu, że kurs stał się
gotowy do jego wydania, to osobna decyzja szkoły, nie coś, co dzieje się
przy okazji.

**Data wynika z godziny rozpoczęcia**, więc korekta przenosząca jazdę na inny
dzień przenosi ją całą. Poprawienie godziny rozpoczęcia przelicza datę wpisu,
a poprawienie samej daty przenosi obie godziny na ten dzień, z zachowaniem pory
i długości jazdy. Rekord lekcji idzie za kartą, bo to karta jest dokumentem
oficjalnym i lekcja nie może twierdzić czegoś innego o tym, kiedy jazda się
odbyła. Bez tego korekta przenosząca jazdę przez północ zostawiała wpis mówiący
dwie rzeczy naraz: jeden dzień w dacie, drugi w godzinie rozpoczęcia. Korekta
samej daty nie zmienia długości jazdy, więc godzin zaliczonych kursantowi nie
rusza; korekta godziny rozpoczęcia zmienia długość i przelicza je jak wyżej.

Ten sam ślad zostawia **zwykła edycja przed podpisem**, i to droga łatwiejsza
z tych dwóch: do zamknięcia karty podniesienie jazdy z trzech godzin do czterech
nie wymaga ani zgłoszenia, ani zatwierdzającego. Zapis przechodzi, a zdarzenie
audytu dostaje ten sam opis przekroczenia co przy korekcie, więc edycja przed
podpisem nie jest cichszą drogą obejścia limitu niż korekta po nim.

Korekta, po której dzień przekracza **dobowy limit z § 11**, jest mimo to
zatwierdzana, ale **zostawia ślad**. Limit rządzi planowaniem, a karta
dokumentuje jazdę, która już się odbyła, więc odrzucanie korekty tak jak
planowania zostawiałoby szkołę z kartą albo niepoprawioną, albo świadomie
nieprawdziwą. Żeby podniesienie godzin korektą nie stało się cichą drogą
obejścia limitu, zatwierdzenie zapisuje w dzienniku dostępów dzień
przekroczenia, obowiązujący tego dnia limit i sumę udokumentowanych godzin.
Sumę dnia liczą wyłącznie karty zajęć, bo tylko one zmieniają się przy
korekcie, a dniem jest data rozpoczęcia jazdy. O tym, który limit obowiązuje,
decyduje faza szkolenia czytana tak samo jak przy planowaniu, czyli z licznika
kursu, a nie z kart. Szkoła, która przejęła kurs w trakcie i wpisała godziny z
papieru, nie ma na nie kart, więc liczenie fazy z kart cofnęłoby takiego
kursanta pod limit dwóch godzin i oznaczyłoby jako przekroczony dzień, który
mieścił się w limicie trzech. Sprawdzane są trzy pola korekty: jednostki
praktyczne oraz godziny rozpoczęcia i zakończenia, bo każde z nich zmienia
liczbę jednostek. Czas trwania nie zmienia ani liczby jednostek, ani dnia, więc
jego korekta nie może przekroczenia wywołać i nie jest nim znaczona.

Data lekcji w dokumentacji wynika z godziny rozpoczęcia: zmiana daty albo
godziny rozpoczęcia, po której data nie odpowiada dniowi startu, jest odrzucana
zdaniem „Data lekcji musi odpowiadać dniu rozpoczęcia jazdy.”. Czas trwania
liczy się z rzeczywistych godzin, także w nocy zmiany czasu: jazda 02:15-03:15
w nocy przejścia na czas zimowy trwa dwie godziny, w dokumentacji, w
kalendarzu i w sumie godzin tygodnia na ekranie zajęć w aplikacji mobilnej, bo
każde z nich dostaje długość jazdy od backendu.

Pod korektami stoi **dziennik dostępów**: kto czytał, edytował, podpisał i
zamknął kartę. Odczyt zbiorczej karty przeprowadzonych zajęć kursu, także jej
wydruk i każde archiwum dokumentów, to jeden wpis na kursie z osobą i jej
adresem; te wpisy widać dziś w panelu administracyjnym, nie przy jeździe. Jest
wyłącznie do odczytu, dziennik, do którego klient mógłby
pisać, nie byłby dziennikiem. Ma znaczenie także dlatego, że **przeżywa
zniszczenie samej karty** po okresie retencji i zostaje jako datowany dowód,
że podpis albo korekta w ogóle miały miejsce.

Kolejne odczyty jednej osoby historia pokazuje jako **jeden wpis** z liczbą
(„Wyświetlono dokumentację 3 razy”) i godziną ostatniego odczytu; dziennik w bazie
zapisuje każdy odczyt osobno, a zwija go dopiero odpowiedź dla historii. Wydruk
ma format „Wydruk”, a nie nazwę techniczną, i nie ma „Urządzenie: node”:
„node” to podpis serwera webu, który sam odpytuje backend, a nie czyjeś
urządzenie. Zmienione pola wpisu i notatki oraz pole korekty historia podaje
pod tymi samymi nazwami co lista korekt („Kilometry”, „Temat oficjalny”);
dziennik w bazie trzyma nazwy techniczne, a pole bez nazwy nie pokazuje się wcale.
Źródła zdarzenia historia nie pokazuje: przy korekcie powtarzało nazwę akcji,
a w danych demo oznaczało tylko wpis z seeda. Nie pokazuje też identyfikatora
korekty: lista korekt go nie wyświetla, a zdarzenie wskazują już pole korekty i czas.

Lista jest ucięta do trzydziestu wpisów (po zwinięciu odczytów) i **mówi o tym
wprost**. Cicho pokazane trzydzieści z dwustu czytałoby się jak cała historia.
