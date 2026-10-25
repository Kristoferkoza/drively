# Platnosci

> **Wyłączone do 2027.** Do końca 2026 kurs kupuje się u szkoły, poza Drively,
> więc checkout i płatności online nie są częścią produktu. Poniższy opis
> dotyczy kodu, który istnieje i jest zgaszony. Powód i termin powrotu:
> `PRODUCT.md` §13.

Drively laczy wszystkie platnosci w jednym checkoucie: zapis na kurs, uslugi
dodatkowe szkoly, subskrypcje teorii i platne materialy w Strefie kierowcy.
Uzytkownik placi, dostaje status platnosci i dostep do tego, co kupil, a
szkola rozlicza swoja czesc w panelu finansow.

## Co mozna kupic

- **Zapis na kurs** - jednorazowa platnosc za kurs w wybranej szkole.
- **Uslugi dodatkowe szkoly** - np. jazdy doszkalajace, badanie lekarskie, wynajem auta na egzamin; mozna je kupic razem z kursem albo samodzielnie.
- **Subskrypcja teorii** - dostep do modulu teorii na wybrany okres.

Płatne materiały w Strefie kierowcy stały tu wcześniej jako czwarta pozycja.
Nie są odroczone, tylko usunięte z kodu 2026-09-02 razem z atrybutem ceny
(`PRODUCT.md` §9), więc nie wracają w 2027 z resztą tej listy.

Drively Premium (subskrypcja obejmujaca teorie i materialy edukacyjne Drively)
jest w katalogu platnosci, ale odroczona zgodnie z `PRODUCT.md` par.9: strona
Cennik pokazuje ja tylko wtedy, gdy wdrozenie jawnie ustawi
`NEXT_PUBLIC_FEATURE_PREMIUM` na wlaczone, co nie jest wartoscia domyslna.

## Jak przebiega platnosc

Przy kazdym zakupie uzytkownik:

- wybiera produkt albo plan,
- akceptuje wymagane zgody (regulamin, polityka zwrotow, dostep do tresci cyfrowej, a przy subskrypcji - odnowienie),
- moze wpisac kod promocyjny i zobaczyc rabat, zanim zaplaci,
- przechodzi do platnosci i wraca na strone statusu platnosci.

Ponowne klikniecie "zaplac" nie tworzy drugiej platnosci - liczy sie jedna
proba zakupu.

Gdy platnosciami zajmuje sie prawdziwy operator (Przelewy24), "przechodzi do
platnosci" znaczy: uzytkownik trafia na strone operatora i tam wybiera BLIK,
przelew albo karte. Powrot z bramki **niczego nie potwierdza** - strona statusu
pokazuje "oczekuje" tak dlugo, az operator zglosi platnosc, a Drively te
zgloszenie potwierdzi u niego zapytaniem zwrotnym. Uzytkownik, ktory wrocil
szybciej niz zgloszenie, zobaczy status oczekujacy i odswiezy sie sam.

Kupujący dostaje to, za co zapłacił. Rodzaj produktu, tryb dostępu
(jednorazowy, dożywotni albo subskrypcja) i długość dostępu zapisują się w
płatności w chwili zakupu, razem z kwotą, więc zmiana produktu albo ceny w
panelu operatora przed potwierdzeniem płatności nie zmienia już nadanego
dostępu. Subskrypcja zaczyna się tylko wtedy, gdy w chwili zakupu produkt był
subskrypcją.

Przy zapisie na kurs w jednym kroku uzytkownik wybiera wariant kursu, sposob
realizacji teorii (online, stacjonarnie albo bez teorii) oraz dodatki.
Instruktora **przydziela szkoła**, i tak mówi podsumowanie zamówienia: wyboru
przy zapisie nie ma, bo lista, z której miał pochodzić, znikła razem z modelem,
który ją niósł. Darmowe dodatki sa domyslnie zaznaczone, ale mozna je odznaczyc. Na
kurs niedostepny dla danego uzytkownika nie da sie zapisac, nawet wchodzac
prosto do platnosci.

Uslugi samodzielne dzialaja jak koszyk: uzytkownik zaznacza uslugi i ilosci,
widzi sume i placi jedna platnoscia. Zalogowany kursant szkoly moze dostac
nizsza cene kursanta.

## Cennik teorii

Plany teorii sa na stronie **Cennik**. Uzytkownik widzi, czy ma juz aktywny
dostep, wybiera plan klikniciem w karte i placi z jednym panelem zgod i kodu
promocyjnego. Gdy Premium jest wlaczone (patrz „Co mozna kupic" wyzej), ta sama
strona dolacza jego plany.

Karta planu pokazuje czas dostępu wyliczony z planu („Dostęp do teorii na 30
dni.”), cenę, jej przeliczenie na miesiąc i jedną cechę produktu. Odznak w
rodzaju „Najpopularniejszy” nie ma, bo żadne dane ich nie potwierdzają.

Plany teorii:

- 2 tygodnie - 10 PLN,
- miesiac - 15 PLN,
- 3 miesiace - 30 PLN,
- rok - 75 PLN.

W module teorii darmowy uzytkownik moze zrobic jedno podejscie do egzaminu
probnego dziennie. Pytania w kategoriach, quizy, szybka powtorka i praca nad
bledami wymagaja aktywnego dostepu do teorii (albo do Premium, gdy jest
wlaczone); bez niego uzytkownik widzi zachete do cennika.

## Status platnosci

Po zakupie uzytkownik trafia na strone statusu danej platnosci. Widzi tam:

- produkt oraz plan albo zrodlo zakupu,
- status platnosci: sukces, oczekiwanie, wymagane dzialanie, odrzucenie, anulowanie albo wygasniecie,
- kwote, ewentualny rabat i uzyty kod promocyjny,
- zwrocona kwote i liste zwrotow, jesli byly,
- informacje, czy dostep jest juz aktywny,
- status zamowienia i jego pozycje,
- rachunki i faktury z numerem, data, kwota i nabywca,
- zaakceptowane zgody,
- reklamacje i zgloszenia powiazane z ta platnoscia,
- komunikat bledu przy platnosci odrzuconej, anulowanej, wygaslej albo wymagajacej dzialania.

Dla platnosci oczekujacych i wymagajacych dzialania strona sama odswieza status,
wiec uzytkownik nie musi jej przeladowywac. Zwykle widoki uzytkownika nie
pokazuja prowizji Drively ani kosztow operatora - to zostaje w rozliczeniach
szkoly i obslugi.

## Pieniądze za kurs przy wyłączonym checkoucie

Wszystko powyżej opisuje płatność przez Drively, której do 2027 nie ma. Za kurs
kursant płaci szkole poza systemem, gotówką albo przelewem, a biuro odnotowuje
to jako raty na karcie kursanta, w zakładce **Formalności**.

„Odnotuj wpłatę” przy racie najpierw pyta, podając kwotę i ratę („Odnotować wpłatę 1000 zł? Rata „Druga rata” z terminem 03.10.2026 zostanie oznaczona jako opłacona dzisiaj”), tak jak „Cofnij wpłatę” i „Usuń”. Wpłata zapisuje się dopiero po potwierdzeniu.

Kursant widzi ten sam harmonogram u siebie, na karcie kursu w **Moje kursy**:
kwotę uzgodnioną (cenę kursu), wpłaconą i pozostałą, ile ceny pokrywają raty, a
pod nimi listę rat z terminami i oznaczeniem, które są zapłacone, a które po
terminie. Przy racie po terminie karta mówi, co zrobić: „Masz ratę po terminie.
Płatności ustalasz ze szkołą, napisz, jak ją uregulować.”, z przyciskiem do
wiadomości ze szkołą. Dopóki płatności online są wyłączone, zakładka profilu pod
adresem `/profil/platnosci` nazywa się **Dostęp do teorii** i pokazuje tylko
kartę dostępów z informacją, że pełny dostęp do teorii otwiera szkoła: kodu
promocyjnego, wykorzystanych kodów, subskrypcji, podsumowania i historii
płatności nie ma, bo w pilocie nie da się nic kupić. Dostęp nadany przez szkołę
widać tam tak samo jak przy włączonym marketplace. Gdy płatności online są
włączone, zakładka nazywa się **Płatności** i pokazuje wszystkie te karty, a
płatność „Wymaga działania” ma w historii przycisk „Dokończ płatność”, który
prowadzi tam, gdzie backend wskazuje dalszy krok (strona operatora albo
podsumowanie płatności). Wcześniej ten ekran
pokazywał wyłącznie transakcję z checkoutu, więc kursantowi zapisanemu przez
szkołę mówił „Brak płatności", podczas gdy panel w tej samej chwili pokazywał
kurs opłacony w części.

W panelu szkoły raty, checkout i wpłata sprzed importu składają się na jeden stan
rozliczenia kursu („Zaległość”, „Opłacona”, „Częściowo opłacona”, „Brak wpłat”),
który czytają lista kursantów, karta, filtr, licznik i ryzyka; reguły opisuje
`school-students.md`, sekcja „Stan płatności kursu”.

Opis raty widzi wyłącznie biuro. To pole, w którym szkoła pisze do samej siebie,
i nie jest przeznaczone dla kursanta.

## Kody promocyjne

Sa dwa rodzaje kodow:

- **Kod przy checkoucie** - obniza cene procentowo, kwotowo albo do 0 PLN. Przed platnoscia uzytkownik moze sprawdzic kod i zobaczyc kwote przed rabatem, rabat, kwote koncowa oraz warunki kampanii (minimalna kwota, produkt, plan, waznosc, limity uzyc). Sprawdzenie kodu nie rezerwuje jego uzycia.
- **Samodzielny kod bonusowy** - wpisywany w profilu platnosci, nie tworzy platnosci, tylko nadaje dostep promocyjny, np. kilka dni teorii.

Kod moze tez dac bonus po zakupie - np. przy zapisie na kurs nie obniza ceny, ale
po udanej platnosci dodaje bonusowy dostep, taki jak tydzien teorii. Rabat zawsze
wylicza system; kwota rabatu i warunki kampanii sa widoczne na stronie statusu i
w historii profilu.

Bonus nadaje się taki, jaki kod obiecywał w chwili zakupu: rodzaj dostępu, czas
jego trwania i produkt zapisują się w płatności razem z kodem. Zmiana bonusu
kodu w panelu operatora przed potwierdzeniem płatności dotyczy tylko kolejnych
zakupów.

## Zwroty

Zwrot koryguje platnosc bez kasowania jej historii. Nowy zwrot zaczyna sie w
statusie oczekujacym: operator dopiero przyjal zlecenie, pieniadze jeszcze nie
wrocily. Dopiero potwierdzenie operatora (automatyczne w tle albo reczne przez
obsluge, patrz "Obsluga i administracja") przestawia zwrot na zrealizowany
albo nieudany - dostep i status zamowienia zmieniaja sie dopiero wtedy.

- **Pelny zwrot zrealizowany** - oznacza zamowienie jako zwrocone, odbiera dostep z tego zakupu, razem z bonusem z kodu promocyjnego uzytego przy tej platnosci, i anuluje powiazana subskrypcje.
- **Czesciowy zwrot zrealizowany** - zwraca czesc kwoty, ale nie odbiera dostepu ani bonusu.
- **Zwrot nieudany** - operator nie potwierdzil zwrotu; dostep i status zamowienia zostaja bez zmian, a uzytkownik dostaje powiadomienie z prosba o kontakt z obsluga.

Zwrot najczesciej powstaje po zaakceptowanej reklamacji z prosba o zwrot.
Uzytkownik widzi kwote i status zwrotu (oczekuje, zrealizowany, nieudany) na
stronie statusu platnosci oraz dostaje powiadomienie o kazdej zmianie statusu.

## Reklamacje i zgloszenia

Do kazdej platnosci uzytkownik moze zlozyc zgloszenie: prosbe o zwrot, prosbe o
fakture albo inna sprawe do obslugi. Podaje temat, opis i ewentualnie kwote.
Kwota większa niż wartość płatności jest zgłaszana pod polem kwoty („Podaj kwotę
do N zł.”), z fokusem na nim, bez przesuwania przycisku „Wyślij zgłoszenie”.
W powiadomieniach, w kolejce obsługi i w monitoringu sprawa ma jedną nazwę:
„zgłoszenie płatności”.

- Samo zlozenie zgloszenia nie wykonuje zwrotu i nie zmienia statusu platnosci - decyzje podejmuje zespol obslugi.
- Uzytkownik moze anulowac swoje zgloszenie, dopoki obsluga go nie zamknie.
- Do jednej płatności może być otwarte tylko jedno zgłoszenie: kolejne da się wysłać, gdy obsługa rozpatrzy obecne albo gdy użytkownik je anuluje. Drugie odrzuca serwer („Ta płatność ma już otwartą reklamację. Poczekaj na odpowiedź albo ją anuluj.”), a web i aplikacja czytają tę regułę z płatności (`canComplain`) i zamiast formularza mówią, że sprawa jest w toku.
- Zwrot z decyzji obsługi powstaje tylko przy prośbie o zwrot. Przy innym rodzaju zgłoszenia serwis go odrzuca („Automatyczny zwrot jest dostępny tylko dla prośby o zwrot.”), także wtedy, gdy decyzja nie przychodzi z formularza.
- Po decyzji obslugi uzytkownik widzi status sprawy, notatke decyzji i ewentualny zwrot, a takze dostaje powiadomienie.
- Decyzja zamyka sprawę: rozwiązanej, odrzuconej ani anulowanej reklamacji nie zmieni kolejna decyzja („Ta reklamacja jest już zamknięta. Aby zmienić decyzję, najpierw otwórz ją ponownie.”). Obsługa może ją otworzyć ponownie osobną akcją: sprawa wraca do weryfikacji bez notatki poprzedniej decyzji, a użytkownik dostaje powiadomienie. Reklamacji, która utworzyła zwrot, nie da się otworzyć ponownie, bo zwrotu nie można cofnąć.

## Subskrypcje

Subskrypcje teorii (i Premium, gdy jest wlaczone) widac w profilu platnosci.
Uzytkownik moze anulowac odnowienie aktywnej subskrypcji, ktora jeszcze sie
odnawia; o tym, czy przycisk jest dostępny, decyduje serwer (`canCancel`).
Wygasłej, anulowanej ani zaległej subskrypcji anulować się nie da („Ta
subskrypcja nie jest już aktywna, więc nie można jej anulować.”), a ponowne
anulowanie już anulowanej odpowiada bez zmian. Po anulowaniu:

- dostep zostaje aktywny do konca oplaconego okresu, a okno potwierdzenia w webie i w aplikacji podaje date, do ktorej dostep zostaje,
- nie ma automatycznego zwrotu (UI wyraznie to komunikuje),
- po koncu okresu subskrypcja jest oznaczana jako wygasla, a ponowny zakup planu zaczyna nowy okres.

Przed koncem okresu uzytkownik dostaje przypomnienie, ze subskrypcja niedlugo
sie konczy.

## Profil platnosci

W zakladce **Profil > Platnosci** uzytkownik ma w jednym miejscu:

- historie platnosci ze statusem zamowienia, kodem promocyjnym, rabatem i numerami dokumentow sprzedazy,
- aktywne i historyczne dostepy z przyjazna etykieta zrodla (zakup, promocja, obsluga klienta albo reczne nadanie) i powodem. „Aktywny” znaczy to samo co dla teorii: dostęp nadany przez szkołę, z kodu albo ręcznie po dacie końca jest „Wygasły”, choć jego zapis dalej ma status aktywny,
- subskrypcje teorii (i Premium, gdy jest wlaczone) z data konca okresu i stanem anulowania odnowienia,
- formularz samodzielnego wpisania kodu bonusowego,
- liste wykorzystanych kodow promocyjnych.

## Twoje uslugi i jazdy doszkalajace

Kupione uslugi samodzielne uzytkownik znajduje na stronie swoich uslug. Widzi
tam status platnosci, status realizacji przez szkole, szkole, rodzaj uslugi,
ilosc, kwote i ewentualne notatki. Jedna platnosc za kilka uslug pokazuje sie
jako osobne pozycje, zeby szkola mogla obsluzyc kazda oddzielnie.

Uslugi typu jazdy doszkalajace tworza saldo godzin. Na osobnej stronie
uzytkownik widzi liczbe godzin kupionych, zaplanowanych, wykorzystanych i
aktualnie dostepnych. Zaplanowanie i odbycie jazdy z salda aktualizuje te dane
razem z lista jazd.

## Panel finansow szkoly

Szkola rozlicza sprzedaz w panelu finansow. Panel pokazuje:

- kwote brutto platnosci,
- prowizje Drively i koszt obslugi platnosci,
- kwote nalezna szkole,
- kwote oczekujaca na wyplate i kwote juz wyplacona,
- status konta rozliczeniowego szkoly oraz status i date ostatniej wyplaty.

Osobny widok rozliczen pokazuje historie wyplat i transakcje skladajace sie na
saldo; te same wartosci sa w podsumowaniu i eksporcie CSV. Srodki szkoly
rozdziela operator platnosci - Drively nie przyjmuje wnioskow o wyplate i nie
trzyma pieniedzy szkoly na wlasnym rachunku. Jezyk panelu jest biznesowy:
"wyplaty", "koszt obslugi platnosci", "konto rozliczeniowe", "srodki szkoly".

Szkola zarzadza tez realizacja zamowien uslug. Status platnosci (oplacone,
anulowane, zwrocone) jest tylko informacja finansowa, a osobny status realizacji
(oczekuje, w toku, zrealizowane, anulowane) szkola ustawia sama. Jedna platnosc
za koszyk uslug tworzy osobne zamowienie dla kazdej pozycji.

## Obsluga i administracja

Zespol obslugi i administracji Drively ma osobne, wewnetrzne widoki platnosci:

- **Kolejka reklamacji** - lista zgloszen z filtrem po statusie; obsluga podejmuje decyzje (przyjecie, odrzucenie, zamkniecie) z notatka, a przy zaakceptowanej prosbie o zwrot moze od razu utworzyc zwrot w dostepnym limicie. Brak typu zwrotu albo kwota spoza limitu („Podaj kwotę od 1 zł do N zł.”) są zgłaszane pod tym polem, z fokusem na nim, bez przesuwania przycisku zapisu. Karta zamkniętej sprawy pokazuje decyzję bez formularza, a przycisk „Otwórz ponownie” (z potwierdzeniem) ma tylko sprawa bez zwrotu. Filtr „Otwarte” obejmuje sprawy nowe i w weryfikacji, czyli dokładnie to, co liczy karta otwartych reklamacji w monitoringu, i do niego prowadzi jej link. Lista zaczyna się od otwartych spraw, najdłużej czekająca na górze, a każda otwarta mówi, ile czeka („czeka od dziś”, „czeka 3 dni”); zamknięte idą po nich, od najnowszej.
- **Monitoring operacyjny** - liczniki przeterminowanych i za dlugo oczekujacych platnosci, otwartych reklamacji, zwrotow wymagajacych uwagi i zaleglych subskrypcji. Sekcja zwrotow prowadzi do ich recznego rozstrzygniecia, nie tylko do podgladu.
- **Reczne rozstrzygniecia** - obsluga moze recznie oznaczyc utknieta platnosc jako oplacona, odrzucona, anulowana albo wygasla (powod wpisany przez obsluge zostaje w zapisie rozstrzygniecia i w zdarzeniu, a placacy widzi staly komunikat dla statusu, nie te notatke), utworzyc reczny zwrot (pelny albo czesciowy) oraz recznie potwierdzic albo odrzucic zwrot oczekujacy na operatora, gdy automatyczne sprawdzenie nie jest dostepne; kazda akcja wymaga podania powodu. Odrzucenie zwrotu najpierw pyta operatora o jego stan i odmawia, gdy operator podaje zwrot jako w toku albo wykonany, bo odrzucony zwrot zwalnia kwote do kolejnego i pieniadze moglyby wyjsc dwa razy; gdy operatora nie da sie zapytac, odrzucenie przechodzi z adnotacja. Werdykt operatora sprzeczny z juz rozstrzygnietym zwrotem (np. spozniony „wykonany” po recznym odrzuceniu) trafia do monitoringu jako zdarzenie operatora wymagajace uwagi, a nie tylko do logu.
- **Zarzadzanie kampaniami i katalogiem** - administracja tworzy i edytuje kody promocyjne (limity, zakres, dezaktywacja), sprawdza ich wykorzystanie oraz zarzadza produktami, cenami, politykami prowizji i oplat operatora, kontami sprzedajacych i rozliczeniami. Zasady kont sprzedajacych i wyplat (akceptacja tylko po zlozeniu danych firmy, niezmienny wlasciciel konta, zamrozona wyplata po wyplaceniu, slad autora kazdego zapisu) opisuje `finances.md`, sekcja „Konto rozliczeniowe szkoly”.

Widoki obslugi i administracji sa dostepne tylko dla staffu; zwykly uzytkownik
jest z nich przekierowywany do wlasnej historii platnosci.

Monitoring operacyjny jest strona startowa tej roli, wiec nie ma linku powrotu
do konsumenckiego ekranu platnosci, a kolejka reklamacji wraca do monitoringu.
Konto, które ma tylko obsługę płatności (bez pracy w szkole, kursu i czekającej
prośby o dołączenie), po zalogowaniu trafia ze strony głównej prosto do
monitoringu. Pozycja „Operacje płatności” jest w menu każdego konta z tym
uprawnieniem, także takiego, które ma stronę główną z innych powodów.
Sekcje, ktorych obsluga odbywa sie w panelu administracyjnym Django (zdarzenia
operatora, zwroty, subskrypcje, sesje platnosci), otwieraja go pod adresem
backendu w nowej karcie, zamiast prowadzic do nieistniejacej strony weba.
Statusu, kwot ani dat ważności nie zmienia się tam: robią to widoki obsługi
i serwisy płatności, które zapisują autora zmiany.

## Płatności w aplikacji mobilnej

Kursant znajduje płatności w profilu, pod pozycją **Płatności**. Ekran
pokazuje dwie rzeczy, w tej kolejności:

1. **Subskrypcje**, bo to jedyna pozycja, która **jeszcze pobierze**
   pieniądze. Schowanie jej pod historią rzeczy już rozliczonych stawiałoby
   na końcu to, z czym da się coś zrobić.
2. **Historia płatności**, każda pozycja czyta się jak paragon: co, kiedy,
   ile, czy się udało.

Nieudana płatność **mówi dlaczego**, a nie tylko że się nie udała: kursant,
któremu przelew nie przeszedł, jest przekonany, że zapłacił, a samo
„Nieudane" nie mówi mu, co zmienić. Przy zwrocie widać, ile wróciło, kwota
wyżej przestała już opisywać to, co się stało.

**Dokument sprzedaży otwiera się w telefonie**, a nie w aplikacji: to PDF
wystawiony przez dostawcę płatności, a czytnik systemowy radzi sobie z nim
lepiej niż cokolwiek, co warto byłoby tu zbudować.

**Anulowanie subskrypcji** kończy ją z końcem opłaconego okresu, nie
natychmiast, potwierdzenie podaje **konkretną datę**, do której dostęp
zostaje. Pomyłka w którąkolwiek stronę to zgłoszenie do obsługi: „zabraliście
mi pieniądze" albo „odcięliście mnie za wcześnie".

**Reklamację** można złożyć do każdej płatności, tak jak w webie, ale tylko
jedną naraz: drugie otwarte zgłoszenie do tej samej transakcji rozbija
odpowiedź na dwa wątki. Sprawę już rozstrzygniętą można zgłosić ponownie, bo
zwrot potrafi się zepsuć po zamknięciu pierwszej. Rozstrzyga serwer
(`canComplain`): aplikacja pokazuje przycisk i formularz tylko wtedy, gdy on
na to pozwala, a licznik „w toku” liczy płatności z otwartym zgłoszeniem.

Rodzaj zgłoszenia wybiera się z czterech kategorii backendu (zwrot, brak
dostępu, dokument, inna sprawa), a nie wpisuje własnymi słowami, dzięki temu
kolejka obsługi zostaje sortowalna.

### Powrót z bramki płatności na telefonie

Zapłata odbywa się na stronie operatora, poza aplikacją. Po powrocie kursant
ląduje na ekranie stanu płatności, dostępnym też jako link głęboki
(`drively://platnosc/<uuid>`).

**Powrót z bramki niczego nie potwierdza.** Wiarygodny jest wyłącznie webhook,
więc ekran nie wyciąga żadnego wniosku z samego faktu, że przeglądarka
wróciła: pyta serwer, jak wygląda transakcja **teraz**. Odświeża się przy
powrocie aplikacji na pierwszy plan (bo tak wygląda wyjście z przeglądarki), a
dopóki odpowiedź brzmi „w trakcie", dopytuje z rosnącym odstępem, do pół
minuty.

Stan „w trakcie" jest **pełnoprawnym ekranem z własnym tekstem**, a nie
mignięciem w drodze do sukcesu. Płatność, która wyszła z aplikacji i nie
została jeszcze potwierdzona, jest naprawdę nieznana, a napisanie w tym
momencie „gotowe" byłoby obietnicą, której nikt nie złożył.

Status, którego aplikacja nie zna, też czyta się jako „w trakcie", nie jako
sukces. Przyznanie dostępu na nieznanym statusie to jedyny błąd w tym
przepływie, którego nie da się cofnąć.

Strona operatora otwiera się **w arkuszu podpiętym do aplikacji**, nie w osobnej
przeglądarce. Zamknięcie arkusza wraca prosto do ekranu stanu, więc kursant nie
musi szukać Drively w przełączniku zadań.

To zmienia **kiedy pytamy**, a nie **komu wierzymy**: zamknięcie arkusza mówi
wyłącznie, że został zamknięty, i nadal nie jest dowodem zapłaty. Po każdym
powrocie ekran odczytuje sesję z serwera.

Cztery zakończenia mówią różne rzeczy: **opłacone** (dostęp aktywny),
**wymaga potwierdzenia** (bank czeka na kursanta), **nieudane** (z powodem od
banku, nie ogólnikiem) i **przerwane** („nic nie zostało pobrane").
