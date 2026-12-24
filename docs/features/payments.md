# Płatności

> **Domyślnie wyłączone.** Kurs kupuje się u szkoły, poza Drively, a checkout i
> płatności online włącza flaga `marketplace`. Płatności działają na dostawcy
> demonstracyjnym. Powód: `PRODUCT.md` §13.

Drively łączy wszystkie płatności w jednym checkoucie: zapis na kurs, usługi
dodatkowe szkoły, subskrypcje teorii i płatne materiały w Strefie kierowcy.
Użytkownik płaci, dostaje status płatności i dostęp do tego, co kupił, a
szkoła rozlicza swoją część w panelu finansów.

## Co można kupić

- **Zapis na kurs** - jednorazowa płatność za kurs w wybranej szkole.
- **Usługi dodatkowe szkoły** - np. jazdy doszkalające, badanie lekarskie, wynajem auta na egzamin; można je kupić razem z kursem albo samodzielnie.
- **Subskrypcja teorii** - dostęp do modułu teorii na wybrany okres.

Płatne materiały w Strefie kierowcy stały tu wcześniej jako czwarta pozycja.
Nie są wyłączone, tylko usunięte z kodu 2026-09-02 razem z atrybutem ceny
(`PRODUCT.md` §9), więc nie włączy ich żadna flaga.

Drively Premium (subskrypcja obejmująca teorię i materiały edukacyjne Drively)
jest w katalogu płatności, ale wyłączona zgodnie z `PRODUCT.md` par.9: strona
Cennik pokazuje ją tylko wtedy, gdy wdrożenie jawnie ustawi
`NEXT_PUBLIC_FEATURE_PREMIUM` na włączone, co nie jest wartością domyślną.

## Jak przebiega płatność

Przy każdym zakupie użytkownik:

- wybiera produkt albo plan,
- akceptuje wymagane zgody (regulamin, polityka zwrotów, dostęp do treści cyfrowej, a przy subskrypcji - odnowienie),
- może wpisać kod promocyjny i zobaczyć rabat, zanim zapłaci,
- przechodzi do płatności i wraca na stronę statusu płatności.

Ponowne kliknięcie "zapłać" nie tworzy drugiej płatności - liczy się jedna
próba zakupu.

Gdy płatnościami zajmuje się prawdziwy operator (Przelewy24), "przechodzi do
płatności" znaczy: użytkownik trafia na stronę operatora i tam wybiera BLIK,
przelew albo kartę. Powrót z bramki **niczego nie potwierdza** - strona statusu
pokazuje "oczekuje" tak długo, aż operator zgłosi płatność, a Drively te
zgłoszenie potwierdzi u niego zapytaniem zwrotnym. Użytkownik, który wrócił
szybciej niż zgłoszenie, zobaczy status oczekujący i odświeży się sam.

Kupujący dostaje to, za co zapłacił. Rodzaj produktu, tryb dostępu
(jednorazowy, dożywotni albo subskrypcja) i długość dostępu zapisują się w
płatności w chwili zakupu, razem z kwotą, więc zmiana produktu albo ceny w
panelu operatora przed potwierdzeniem płatności nie zmienia już nadanego
dostępu. Subskrypcja zaczyna się tylko wtedy, gdy w chwili zakupu produkt był
subskrypcją.

Przy zapisie na kurs w jednym kroku użytkownik wybiera wariant kursu, sposób
realizacji teorii (online, stacjonarnie albo bez teorii) oraz dodatki.
Instruktora **przydziela szkoła**, i tak mówi podsumowanie zamówienia: wyboru
przy zapisie nie ma, bo lista, z której miał pochodzić, znikła razem z modelem,
który ją niósł. Darmowe dodatki są domyślnie zaznaczone, ale można je odznaczyć. Na
kurs niedostępny dla danego użytkownika nie da się zapisać, nawet wchodząc
prosto do płatności.

Usługi samodzielne działają jak koszyk: użytkownik zaznacza usługi i ilości,
widzi sumę i płaci jedną płatnością. Zalogowany kursant szkoły może dostać
niższą cenę kursanta.

## Cennik teorii

Plany teorii są na stronie **Cennik**. Użytkownik widzi, czy ma już aktywny
dostęp, wybiera plan kliknięciem w kartę i płaci z jednym panelem zgód i kodu
promocyjnego. Gdy Premium jest włączone (patrz „Co można kupić" wyżej), ta sama
strona dołącza jego plany.

Karta planu pokazuje czas dostępu wyliczony z planu („Dostęp do teorii na 30
dni.”), cenę, jej przeliczenie na miesiąc i jedną cechę produktu. Odznak w
rodzaju „Najpopularniejszy” nie ma, bo żadne dane ich nie potwierdzają.

Plany teorii:

- 2 tygodnie - 10 PLN,
- miesiąc - 15 PLN,
- 3 miesiące - 30 PLN,
- rok - 75 PLN.

W module teorii darmowy użytkownik może zrobić jedno podejście do egzaminu
próbnego dziennie. Pytania w kategoriach, quizy, szybka powtórka i praca nad
błędami wymagają aktywnego dostępu do teorii (albo do Premium, gdy jest
włączone); bez niego użytkownik widzi zachętę do cennika.

## Status płatności

Po zakupie użytkownik trafia na stronę statusu danej płatności. Widzi tam:

- produkt oraz plan albo źródło zakupu,
- status płatności: sukces, oczekiwanie, wymagane działanie, odrzucenie, anulowanie albo wygaśnięcie,
- kwotę, ewentualny rabat i użyty kod promocyjny,
- zwróconą kwotę i listę zwrotów, jeśli były,
- informację, czy dostęp jest już aktywny,
- status zamówienia i jego pozycje,
- rachunki i faktury z numerem, data, kwota i nabywca,
- zaakceptowane zgody,
- reklamacje i zgłoszenia powiązane z tą płatnością,
- komunikat błędu przy płatności odrzuconej, anulowanej, wygasłej albo wymagającej działania.

Dla płatności oczekujących i wymagających działania strona sama odświeża status,
więc użytkownik nie musi jej przeładowywać. Zwykłe widoki użytkownika nie
pokazują prowizji Drively ani kosztów operatora - to zostaje w rozliczeniach
szkoły i obsługi.

## Pieniądze za kurs przy wyłączonym checkoucie

Wszystko powyżej opisuje płatność przez Drively, która jest domyślnie wyłączona. Za kurs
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

Są dwa rodzaje kodów:

- **Kod przy checkoucie** - obniża cenę procentowo, kwotowo albo do 0 PLN. Przed płatnością użytkownik może sprawdzić kod i zobaczyć kwotę przed rabatem, rabat, kwotę końcową oraz warunki kampanii (minimalna kwota, produkt, plan, ważność, limity użyć). Sprawdzenie kodu nie rezerwuje jego użycia.
- **Samodzielny kod bonusowy** - wpisywany w profilu płatności, nie tworzy płatności, tylko nadaje dostęp promocyjny, np. kilka dni teorii.

Kod może też dać bonus po zakupie - np. przy zapisie na kurs nie obniża ceny, ale
po udanej płatności dodaje bonusowy dostęp, taki jak tydzień teorii. Rabat zawsze
wylicza system; kwota rabatu i warunki kampanii są widoczne na stronie statusu i
w historii profilu.

Bonus nadaje się taki, jaki kod obiecywał w chwili zakupu: rodzaj dostępu, czas
jego trwania i produkt zapisują się w płatności razem z kodem. Zmiana bonusu
kodu w panelu operatora przed potwierdzeniem płatności dotyczy tylko kolejnych
zakupów.

## Zwroty

Zwrot koryguje płatność bez kasowania jej historii. Nowy zwrot zaczyna się w
statusie oczekującym: operator dopiero przyjął zlecenie, pieniądze jeszcze nie
wróciły. Dopiero potwierdzenie operatora (automatyczne w tle albo ręczne przez
obsługę, patrz "Obsługa i administracja") przestawia zwrot na zrealizowany
albo nieudany - dostęp i status zamówienia zmieniają się dopiero wtedy.

- **Pełny zwrot zrealizowany** - oznacza zamówienie jako zwrócone, odbiera dostęp z tego zakupu, razem z bonusem z kodu promocyjnego użytego przy tej płatności, i anuluje powiązaną subskrypcję.
- **Częściowy zwrot zrealizowany** - zwraca część kwoty, ale nie odbiera dostępu ani bonusu.
- **Zwrot nieudany** - operator nie potwierdził zwrotu; dostęp i status zamówienia zostają bez zmian, a użytkownik dostaje powiadomienie z prośbą o kontakt z obsługą.

Zwrot najczęściej powstaje po zaakceptowanej reklamacji z prośbą o zwrot.
Użytkownik widzi kwotę i status zwrotu (oczekuje, zrealizowany, nieudany) na
stronie statusu płatności oraz dostaje powiadomienie o każdej zmianie statusu.

## Reklamacje i zgłoszenia

Do każdej płatności użytkownik może złożyć zgłoszenie: prośbę o zwrot, prośbę o
fakturę albo inną sprawę do obsługi. Podaje temat, opis i ewentualnie kwotę.
Kwota większa niż wartość płatności jest zgłaszana pod polem kwoty („Podaj kwotę
do N zł.”), z fokusem na nim, bez przesuwania przycisku „Wyślij zgłoszenie”.
W powiadomieniach, w kolejce obsługi i w monitoringu sprawa ma jedną nazwę:
„zgłoszenie płatności”.

- Samo złożenie zgłoszenia nie wykonuje zwrotu i nie zmienia statusu płatności - decyzję podejmuje zespół obsługi.
- Użytkownik może anulować swoje zgłoszenie, dopóki obsługa go nie zamknie.
- Do jednej płatności może być otwarte tylko jedno zgłoszenie: kolejne da się wysłać, gdy obsługa rozpatrzy obecne albo gdy użytkownik je anuluje. Drugie odrzuca serwer („Ta płatność ma już otwartą reklamację. Poczekaj na odpowiedź albo ją anuluj.”), a web i aplikacja czytają tę regułę z płatności (`canComplain`) i zamiast formularza mówią, że sprawa jest w toku.
- Zwrot z decyzji obsługi powstaje tylko przy prośbie o zwrot. Przy innym rodzaju zgłoszenia serwis go odrzuca („Automatyczny zwrot jest dostępny tylko dla prośby o zwrot.”), także wtedy, gdy decyzja nie przychodzi z formularza.
- Po decyzji obsługi użytkownik widzi status sprawy, notatkę decyzji i ewentualny zwrot, a także dostaje powiadomienie.
- Decyzja zamyka sprawę: rozwiązanej, odrzuconej ani anulowanej reklamacji nie zmieni kolejna decyzja („Ta reklamacja jest już zamknięta. Aby zmienić decyzję, najpierw otwórz ją ponownie.”). Obsługa może ją otworzyć ponownie osobną akcją: sprawa wraca do weryfikacji bez notatki poprzedniej decyzji, a użytkownik dostaje powiadomienie. Reklamacji, która utworzyła zwrot, nie da się otworzyć ponownie, bo zwrotu nie można cofnąć.

## Subskrypcje

Subskrypcje teorii (i Premium, gdy jest włączone) widać w profilu płatności.
Użytkownik może anulować odnowienie aktywnej subskrypcji, która jeszcze się
odnawia; o tym, czy przycisk jest dostępny, decyduje serwer (`canCancel`).
Wygasłej, anulowanej ani zaległej subskrypcji anulować się nie da („Ta
subskrypcja nie jest już aktywna, więc nie można jej anulować.”), a ponowne
anulowanie już anulowanej odpowiada bez zmian. Po anulowaniu:

- dostęp zostaje aktywny do końca opłaconego okresu, a okno potwierdzenia w webie i w aplikacji podaje datę, do której dostęp zostaje,
- nie ma automatycznego zwrotu (UI wyraźnie to komunikuje),
- po końcu okresu subskrypcja jest oznaczana jako wygasła, a ponowny zakup planu zaczyna nowy okres.

Przed końcem okresu użytkownik dostaje przypomnienie, że subskrypcja niedługo
się kończy.

## Profil płatności

W zakładce **Profil > Płatności** użytkownik ma w jednym miejscu:

- historię płatności ze statusem zamówienia, kodem promocyjnym, rabatem i numerami dokumentów sprzedaży,
- aktywne i historyczne dostępy z przyjazną etykietą źródła (zakup, promocja, obsługa klienta albo ręczne nadanie) i powodem. „Aktywny” znaczy to samo co dla teorii: dostęp nadany przez szkołę, z kodu albo ręcznie po dacie końca jest „Wygasły”, choć jego zapis dalej ma status aktywny,
- subskrypcje teorii (i Premium, gdy jest włączone) z datą końca okresu i stanem anulowania odnowienia,
- formularz samodzielnego wpisania kodu bonusowego,
- listę wykorzystanych kodów promocyjnych.

## Twoje usługi i jazdy doszkalające

Kupione usługi samodzielne użytkownik znajduje na stronie swoich usług. Widzi
tam status płatności, status realizacji przez szkołę, szkołę, rodzaj usługi,
ilość, kwotę i ewentualne notatki. Jedna płatność za kilka usług pokazuje się
jako osobne pozycje, żeby szkoła mogła obsłużyć każdą oddzielnie.

Usługi typu jazdy doszkalające tworzą saldo godzin. Na osobnej stronie
użytkownik widzi liczbę godzin kupionych, zaplanowanych, wykorzystanych i
aktualnie dostępnych. Zaplanowanie i odbycie jazdy z salda aktualizuje te dane
razem z lista jazd.

## Panel finansów szkoły

Szkoła rozlicza sprzedaż w panelu finansów. Panel pokazuje:

- kwotę brutto płatności,
- prowizję Drively i koszt obsługi płatności,
- kwotę należną szkole,
- kwotę oczekującą na wypłatę i kwotę już wypłaconą,
- status konta rozliczeniowego szkoły oraz status i datę ostatniej wypłaty.

Osobny widok rozliczeń pokazuje historię wypłat i transakcje składające się na
saldo; te same wartości są w podsumowaniu i eksporcie CSV. Środki szkoły
rozdziela operator płatności - Drively nie przyjmuje wniosków o wypłatę i nie
trzyma pieniędzy szkoły na własnym rachunku. Język panelu jest biznesowy:
"wypłaty", "koszt obsługi płatności", "konto rozliczeniowe", "środki szkoły".

Szkoła zarządza też realizacją zamówień usług. Status płatności (opłacone,
anulowane, zwrócone) jest tylko informacją finansową, a osobny status realizacji
(oczekuje, w toku, zrealizowane, anulowane) szkoła ustawia sama. Jedna płatność
za koszyk usług tworzy osobne zamówienie dla każdej pozycji.

## Obsługa i administracja

Zespół obsługi i administracji Drively ma osobne, wewnętrzne widoki płatności:

- **Kolejka reklamacji** - lista zgłoszeń z filtrem po statusie; obsługa podejmuje decyzję (przyjęcie, odrzucenie, zamknięcie) z notatką, a przy zaakceptowanej prośbie o zwrot może od razu utworzyć zwrot w dostępnym limicie. Brak typu zwrotu albo kwota spoza limitu („Podaj kwotę od 1 zł do N zł.”) są zgłaszane pod tym polem, z fokusem na nim, bez przesuwania przycisku zapisu. Karta zamkniętej sprawy pokazuje decyzję bez formularza, a przycisk „Otwórz ponownie” (z potwierdzeniem) ma tylko sprawa bez zwrotu. Filtr „Otwarte” obejmuje sprawy nowe i w weryfikacji, czyli dokładnie to, co liczy karta otwartych reklamacji w monitoringu, i do niego prowadzi jej link. Lista zaczyna się od otwartych spraw, najdłużej czekająca na górze, a każda otwarta mówi, ile czeka („czeka od dziś”, „czeka 3 dni”); zamknięte idą po nich, od najnowszej.
- **Monitoring operacyjny** - liczniki przeterminowanych i za długo oczekujących płatności, otwartych reklamacji, zwrotów wymagających uwagi i zaległych subskrypcji. Sekcja zwrotów prowadzi do ich ręcznego rozstrzygnięcia, nie tylko do podglądu.
- **Ręczne rozstrzygnięcia** - obsługa może ręcznie oznaczyć utkniętą płatność jako opłaconą, odrzuconą, anulowaną albo wygasłą (powód wpisany przez obsługę zostaje w zapisie rozstrzygnięcia i w zdarzeniu, a płacący widzi stały komunikat dla statusu, nie tę notatkę), utworzyć ręczny zwrot (pełny albo częściowy) oraz ręcznie potwierdzić albo odrzucić zwrot oczekujący na operatora, gdy automatyczne sprawdzenie nie jest dostępne; każda akcja wymaga podania powodu. Odrzucenie zwrotu najpierw pyta operatora o jego stan i odmawia, gdy operator podaje zwrot jako w toku albo wykonany, bo odrzucony zwrot zwalnia kwotę do kolejnego i pieniądze mogłyby wyjść dwa razy; gdy operatora nie da się zapytać, odrzucenie przechodzi z adnotacją. Werdykt operatora sprzeczny z już rozstrzygniętym zwrotem (np. spóźniony „wykonany” po ręcznym odrzuceniu) trafia do monitoringu jako zdarzenie operatora wymagające uwagi, a nie tylko do logu.
- **Zarządzanie kampaniami i katalogiem** - administracja tworzy i edytuje kody promocyjne (limity, zakres, dezaktywacja), sprawdza ich wykorzystanie oraz zarządza produktami, cenami, politykami prowizji i opłat operatora, kontami sprzedających i rozliczeniami. Zasady kont sprzedających i wypłat (akceptacja tylko po złożeniu danych firmy, niezmienny właściciel konta, zamrożona wypłata po wypłaceniu, ślad autora każdego zapisu) opisuje `finances.md`, sekcja „Konto rozliczeniowe szkoły”.

Widoki obsługi i administracji są dostępne tylko dla staffu; zwykły użytkownik
jest z nich przekierowywany do własnej historii płatności.

Monitoring operacyjny jest strona startowa tej roli, wiec nie ma linku powrotu
do konsumenckiego ekranu płatności, a kolejka reklamacji wraca do monitoringu.
Konto, które ma tylko obsługę płatności (bez pracy w szkole, kursu i czekającej
prośby o dołączenie), po zalogowaniu trafia ze strony głównej prosto do
monitoringu. Pozycja „Operacje płatności” jest w menu każdego konta z tym
uprawnieniem, także takiego, które ma stronę główną z innych powodów.
Sekcje, których obsługa odbywa się w panelu administracyjnym Django (zdarzenia
operatora, zwroty, subskrypcje, sesje płatności), otwierają go pod adresem
backendu w nowej karcie, zamiast prowadzić do nieistniejącej strony weba.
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
