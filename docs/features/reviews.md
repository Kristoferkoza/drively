# Opinie o szkołach

> **Moduł działa, jeden wyjątek do 2027.** Opinia nie ma dziś gdzie pomóc w
> wyborze szkoły, bo nie ma ani profilu publicznego, ani wyszukiwarki
> (`PRODUCT.md` §13). Wystawianie, moderacja i widok w panelu działają
> normalnie: opinia jest sygnałem zwrotnym dla szkoły, a nie materiałem
> porównawczym dla kupującego.

Opinie pozwalają kursantom podzielić się doświadczeniem z kursu. Kursant
wystawia je z poziomu swojego kursu, a szkoła czyta w panelu.

## Wystawianie opinii

Opinię może wystawić tylko kursant danej szkoły, ze swojego kursu. Zasady:

- opinię wystawia się do konkretnego kursu - jeden kurs to jedna opinia,
- o opinię prosi się po zamknięciu kursu: formularz stoi w bloku kursu na
  stronie głównej i w karcie „Opinia o kursie” na Przeglądzie kursu, a trwający
  kurs nie prosi o nią nigdzie. Serwer trzyma tę samą regułę: opinię trwającego
  kursu odrzuca komunikatem „Opinię możesz dodać, gdy szkoła zamknie Twój
  kurs.”, choćby kursant miał już przejechane godziny. Przypomnienie o opinii
  prowadzi do Przeglądu kursu,
- opinia składa się z oceny w gwiazdkach (1-5) i komentarza,
- po wysłaniu opinia od razu jest publiczna,
- gdy opinia już istnieje, formularz znika, a w jego miejscu, w obu tych
  miejscach, widać gotową opinię - ocenę, komentarz i status widoczności.
  Drugiej opinii do tego samego kursu nie da się dodać, a okno potwierdzenia
  przed wysłaniem mówi, że później nie da się jej zmienić ani wycofać.

Ocenę ustawia się klikając jedną z pięciu gwiazdek - wszystkie gwiazdki na lewo
od klikniętej zapełniają się automatycznie.

## Przeglądanie opinii

W panelu szkoły opinie czyta się na jej karcie. Krótki podgląd na profilu
szkoły i pełna lista pod „Opinie" to droga, która wraca razem z profilem
publicznym. Publicznie widoczne są tylko opinie opublikowane, a średnia ocena
liczona jest wyłącznie z nich.

Listę można:

- filtrować po ocenie (1-5 gwiazdek), kategorii prawa jazdy i frazie,
- sortować po dacie i ocenie.

Nad listą jest wykres rozkładu ocen (5-1 gwiazdek) - kliknięcie słupka filtruje
listę po wybranej ocenie. Lista zaczyna się daleko pod wykresem, więc nad
słupkami stoi wiersz stałej wysokości: bez filtra podpowiada, że słupek zawęża
listę, a z filtrem mówi „Lista opinii: tylko ocena N ★” i ma przycisk „Pokaż
wszystkie”.

## Zgłaszanie opinii

Każdy zalogowany użytkownik widzący opinię - nie tylko jej autor - może ją
zgłosić przyciskiem „Zgłoś" (na profilu szkoły i w panelu szkoły, na webie i w
aplikacji). Zgłoszenie wymaga wyboru powodu (obraźliwa treść, spam lub reklama,
nękanie, inny powód) i pozwala dodać opcjonalny opis. Zgłoszenie samo w sobie
niczego nie zmienia - opinia zostaje widoczna dokładnie tak jak wcześniej, aż
do decyzji moderatora.

Zgłoszenia trafiają do wewnętrznej kolejki widocznej wyłącznie dla personelu
Drively z uprawnieniem do moderacji treści - nigdy dla pracowników zgłoszonej
szkoły, niezależnie od ich uprawnień w panelu. To ten sam mechanizm, który
obsługuje zgłoszenia wiadomości w czacie kursu.

W czacie kursu kursant może zgłosić wiadomość od szkoły, a pracownik szkoły
tylko wiadomość kursanta. Wiadomość kogoś z zespołu tej samej szkoły to sprawa
szkoły, nie moderacji Drively: przycisk „Zgłoś” się przy niej nie pojawia (web i
aplikacja), a serwer odrzuca takie zgłoszenie z kodem
`staff_message_not_reportable`. Tak samo kursant nie zgłasza własnej wiadomości:
przycisku przy niej nie ma, a serwer odrzuca zgłoszenie z kodem
`own_message_not_reportable`.

## Panel szkoły - opinie i jakość

Pracownicy szkoły z odpowiednimi uprawnieniami mają wgląd w opinie w sekcji
„Opinie i jakość". Widok jest tylko do odczytu - szkoła opinie widzi, ale ich nie
zmienia. Sekcja zawiera:

- pełną listę opinii z filtrami (fraza, ocena, kategoria, status) i sortowaniem,
- licznik „Oczekujące” nad listą, który otwiera listę przefiltrowaną do opinii
  oczekujących (kliknięty ponownie zdejmuje filtr),
- zdawalność - rzeczywisty procent zdanych egzaminów praktycznych WORD
  z ostatnich 365 dni wraz z listą podejść.

W panelu widoczne są wszystkie opinie - publiczne, oczekujące i ukryte - jako
zapis do wglądu. Wykres rozkładu ocen obejmuje wszystkie te opinie, ale średnia
dalej liczona jest tylko z opinii publicznych.

## Moderacja i widoczność

Opinia może mieć jeden z trzech statusów:

- publiczna - widoczna na profilu szkoły i wliczana do średniej,
- ukryta - niewidoczna publicznie po decyzji moderacji,
- oczekująca - zarezerwowana dla przyszłej kolejki moderacji.

Każda opinia kursanta jest publikowana od razu. Szkoła nie może publikować ani
ukrywać opinii - inaczej można by ukrywać negatywne oceny. Ukrywanie opinii jest
zarezerwowane dla oddzielnej moderacji administratora Drively: gdy opinia
zostanie zgłoszona (patrz „Zgłaszanie opinii" wyżej) i moderator uzna zgłoszenie
za zasadne, dopiero wtedy status zmienia się na ukryty. Opinie oczekujące i
ukryte pozostają w panelu szkoły jako zapis do wglądu, dla przejrzystości.

## Zdawalność według instruktora i kategorii

Pod podsumowaniem zdawalności szkoła widzi dwa podziały: **według instruktora**
(kursanci przypisani do danej osoby) i **według kategorii**. Liczone są
wyłącznie państwowe egzaminy praktyczne z wynikiem, te same co w liczbie
zbiorczej, ale tylko kursantów, których widzi patrzący: podział niesie nazwiska
instruktorów obok wyników ich kursantów.

Ekran nazywa oba zakresy. Nad liczbą zbiorczą stoi „Liczone dla całej szkoły.",
nad podziałem zakres patrzącego: „Liczone dla Twoich kursantów." albo „Liczone
dla kursantów Twoich oddziałów.", a przy pełnym widoku szkoły również „Liczone
dla całej szkoły.". Podpis czyta pole `scope`, które backend odsyła przy każdej
z dwóch liczb, więc zmiana zakresu po stronie serwera zmienia i podpis.

Pod podziałem lista podejść nazywa kursanta. Kto może otwierać karty kursantów,
dostaje jego imię i nazwisko jako link do karty; bez tego prawa nazwisko zostaje
zwykłym tekstem. Lista podejść obejmuje tylko kursantów z zakresu patrzącego,
więc link nie prowadzi do karty, której ten ktoś nie zobaczy. Zdanie „W tym
okresie zapisano N podejść, w tym zaplanowane i odwołane” liczy całą szkołę,
więc stoi przy kaflach podsumowania, a nie pod listą, która przy zawężonym
zakresie pokazuje tylko własnych kursantów i z tą liczbą by się nie zgadzała.

Instruktor, którego kursanci nie podchodzili jeszcze do egzaminu, ma wpisane
„brak podejść", a nie 0%. Zero procent byłoby werdyktem, którego dane nie
potwierdzają.

Procent, zbiorczy i w każdym wierszu podziału, pojawia się od 5 podejść
z wynikiem, czyli od tego samego progu, od którego profil szkoły publikuje
zdawalność. Poniżej ekran pisze „za mało wyników", a wiersz podziału zostawia
liczby („1 z 1 podejść…") bez paska: procent z jednego czy dwóch egzaminów
opisuje osobę, a nie instruktora ani szkołę. Próg ustala backend, który odsyła
wtedy `passRate: null`.

Cała strona (podsumowanie, podział i lista podejść) obejmuje podejścia
z ostatnich 365 dni, czyli z tego samego roku, z którego liczy lejek „Od
zapytania do egzaminu" w analityce. Podejście liczy się według daty egzaminu,
a bez daty według dnia wpisania; nadchodzące terminy zostają na liście. Okres
stoi obok zakresu, na przykład „Liczone dla całej szkoły. Podejścia z ostatnich
365 dni.", a jego długość przychodzi z backendu w polu `windowDays`. Lejek
liczy osoby zapisane w tym roku, a strona zdawalności podejścia, więc liczby
mogą się różnić: jedna osoba podchodzi czasem kilka razy, a egzamin z tego roku
może należeć do kursanta zapisanego wcześniej. Profil publiczny szkoły i
kafelek na pulpicie liczą wszystkie podejścia bez okresu, więc ich procent może
się różnić od tej strony.

Podział pozwala porównać własne liczby z analizą zdawalności, którą starosta
publikuje dla ośrodków i kategorii (art. 43 ust. 1 pkt 6 ustawy).
