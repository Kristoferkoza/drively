# Zajęcia teoretyczne i obecności

Sekcja **Szkoły > Kursanci > Teoria** prowadzi zajęcia teoretyczne szkoły:
terminy, miejsce, godziny i listę obecności każdego spotkania. Do tej pory
teoria po stronie szkoły istniała wyłącznie jako ręcznie wpisywany licznik
godzin na karcie kursanta.

## Lista zajęć

Każde zajęcia pokazują temat, miejsce, datę z godzinami oraz plakietkę
obecności: frekwencję („Obecnych: 3 z 4") po odnotowaniu obecności,
„Zaplanowane" dla zajęć, które jeszcze się nie zaczęły, i ostrzeżenie
„Obecność do uzupełnienia" dla zajęć już rozpoczętych bez listy. Granicę
wyznacza backend polem `attendanceOpen`, tą samą regułą, która od początku
zajęć pozwala zapisać obecność. Wiersz prowadzi do listy obecności.

Zajęcia planuje biuro przyciskiem **Zaplanuj zajęcia**. Formularz pyta o temat,
miejsce, dzień oraz godziny rozpoczęcia i zakończenia - dokładnie o to, czego
ustawa wymaga od harmonogramu zajęć teoretycznych. Notatka jest opcjonalna.
Formularz pyta też o **prowadzącego** (aktywny pracownik w zasięgu
planującego: biuro z zakresem całej szkoły wybiera spośród wszystkich, biuro z
zakresem oddziałów spośród pracowników swoich oddziałów): pole jest
opcjonalne, ale bez niego zajęcia nie pojawią się na koncie żadnego
instruktora - patrz „Kto co widzi i kto zapisuje" niżej.
Biuro przypisane do kilku oddziałów wskazuje też **oddział** zajęć; przy
jednym oddziale zajęcia trafiają do niego bez pytania, a oddział spoza zasięgu
planującego jest odrzucany (ta sama reguła co przy zapisie kursanta, patrz
`docs/features/school-students.md`).

## Lista obecności

Na zajęciach każdy aktywny kursant szkoły może mieć jeden wpis: **Obecny**,
**Nieobecny** albo **Usprawiedliwiony**. Kursant bez wpisu ma przy sobie
**Bez wpisu**, które nie jest odpowiedzią: nie zapisuje się, a nieruszony
wiersz wygląda neutralnie, bez wypełnionego przycisku. Przy **Nieobecny** i
**Usprawiedliwiony** można dopisać krótki powód.

Cała lista zapisuje się jednym przyciskiem, tak jak wypełnia się ją w sali.
**Zapisz obecność** i licznik **Zaznaczono X z N** są przyklejone do dołu
ekranu, więc przy liście kilkudziesięciu kursantów widać je cały czas.
**Zaznacz wszystkich obecnych** i **Wyczyść listę** skracają typową robotę;
przy wyszukiwaniu działają tylko na widocznych kursantach („Zaznacz widocznych
jako obecnych”, „Wyczyść widocznych”). Zapis listy, na której nikt nie ma
wpisu i nic wcześniej nie zapisano, niczego nie zmienia, więc lista mówi
„Nic nie zapisano: nikt na liście nie ma jeszcze wpisu.” zamiast udawać sukces.

Obecność odnotowuje się dopiero od rozpoczęcia zajęć (trwające zajęcia już
można zapisać). Zapis listy zajęć, które jeszcze się nie zaczęły, kończy się
odmową „Obecność można odnotować dopiero po rozpoczęciu zajęć.”

Zapisana lista jest jedynym źródłem prawdy o obecności: wpis, który zniknie z
listy przy kolejnym zapisie, znika też z ewidencji. Lista zaznaczona, ale
niezapisana, nie przepada po cichu: link w panelu i wyjście ze strony najpierw
pytają „Odrzucić niezapisane zmiany?”.

## Kto co widzi i kto zapisuje

- **Biuro, manager i właściciel** widzą wszystkie zajęcia szkoły i mogą je
  planować oraz odnotowywać obecność.
- **Instruktor** widzi wyłącznie zajęcia, które sam prowadzi, i tylko na nich
  zapisuje obecność. Zajęcia kolegi nie są dla niego widoczne.
- Wskazanie prowadzącego to więcej niż etykieta: ta osoba dostaje prawo zapisu
  obecności na tych zajęciach, a więc widzi tam listę wszystkich aktywnych
  kursantów szkoły (oddziału zajęć i bez oddziału) wraz z imionami i
  nazwiskami, także wtedy, gdy jej zakres danych to „tylko własne" i na liście
  kursantów nie widzi cudzych osób. To **świadomy wyjątek od zakresu danych**
  (decyzja właściciela z 2026-09-05): zajęcia teoretyczne nie są przypisywane
  per kursant, więc taki instruktor nie ma na teorii żadnych „własnych"
  kursantów, a lista zawężona po jego zakresie byłaby pusta i odebrałaby mu
  odhaczanie obecności na zajęciach, które sam prowadzi. Wyjątek dotyczy listy
  kandydatów; jego granice od strony kodu opisuje
  `docs/development/permissions.md`.
- Instruktor bez przypisanych zajęć widzi inny pusty stan niż biuro: „Nie
  prowadzisz żadnych zajęć teoretycznych", bez zaproszenia do zaplanowania
  pierwszych zajęć, bo ta czynność jest zarezerwowana dla biura. Lista
  zawężona do zera wierszy to co innego niż szkoła bez żadnych zajęć.

## Widok kursanta

Zanim ktokolwiek odnotuje obecność, kursant widzi w swoim „Moim kalendarzu"
(`/kalendarz`) termin i miejsce każdych zaplanowanych zajęć teoretycznych, obok
swoich jazd. Wpis pokazuje temat i miejsce, a po zajęciach zmienia opis na „Zajęcia
się odbyły" - obecność jako taka (kto był, kto nie) zostaje wyłącznie na koncie
szkoły, kursant widzi tu jedynie fakt terminu i miejsca, nie cudzej frekwencji.

Kursant widzi wyłącznie zajęcia swojej szkoły: swojego oddziału oraz zajęcia bez
przypisanego oddziału (czyli dla całej szkoły) - dokładnie ten sam zakres, który
biuro widzi jako kandydatów do listy obecności. Kursant bez przypisanego
oddziału widzi zajęcia każdego oddziału tej szkoły, tak samo jak biuro
traktowałoby go jako kandydata do obecności na dowolnym z nich. Zajęcia innej
szkoły nigdy się nie pojawiają.

## Po co to szkole

Obecność na zajęciach teoretycznych jest przesłanką ustawową zaświadczenia o
ukończeniu szkolenia (art. 27 ust. 4: co najmniej 80% zajęć). Ręcznie wpisanego
licznika nie da się obronić przy kontroli - listy obecności tak.

Przy zaświadczeniu próg 80% liczy się względem **planu kursu** (liczby godzin
teorii zapisanej na karcie kursanta), nie względem liczby zajęć, które szkoła
zdążyła dotąd odnotować. Dwa odnotowane zajęcia, oba z obecnością, na kursie
trzydziestogodzinnym to nie „100%" - to tyle godzin, ile faktycznie odbyto,
podzielone przez cały plan.

## Obecność a gotowość kursanta

Checklista gotowości na karcie kursanta ma pozycję **Obecność na zajęciach
teoretycznych**: pokazuje, na ilu z odnotowanych zajęć kursant był obecny, ile
to godzin z planu kursu i jaki to procent planu, ten sam co na zaświadczeniu.
Pozycja jest „Spełnione” od 80% godzin z planu, więc jedne zajęcia z obecnością
nie spełniają jej, choć to obecność na wszystkich dotąd odnotowanych.

Kurs, któremu szkoła nie odnotowała żadnych zajęć teoretycznych, ma tę pozycję w
stanie „brak danych”, bo „brak odnotowanych zajęć” to inna informacja niż „0%
obecności”.

## Źródło liczby godzin teorii bez list obecności

Bez list obecności liczba godzin teorii pochodzi z licznika, który szkoła
prowadzi na karcie kursanta, i zaświadczenie ją przyjmuje bez blokady progu
(decyzja z 2026-10-08). Każde miejsce, które tę liczbę pokazuje, podpisuje
wtedy jej źródło tymi samymi słowami: „z licznika szkoły, brak list
obecności”. Pozycja gotowości i pakiet zakończenia mówią „Godziny teorii z
licznika szkoły, brak list obecności.”, karta zaświadczenia i wydruk dopisują
źródło przy procencie, a harmonogram teorii podaje to zdanie zamiast pustej
tabeli i podsumowania z 0%. Zaświadczenie wydane wcześniej podpisuje źródło
tak samo, bo wydruk odczytuje je z zamrożonej liczby odnotowanych zajęć.

## Harmonogram zajęć teoretycznych kursu

Karta kursanta (zakładka **Formalności**) prowadzi do dokumentu **Harmonogram
zajęć teoretycznych kursu**. Dokument zbiera zajęcia, na których kursant został
odnotowany, i dla każdych podaje termin, godziny, temat, miejsce oraz obecność,
a pod tabelą - liczbę zajęć, liczbę obecności z procentem i łączny czas. Kurs
bez list obecności dostaje w miejscu tabeli zdanie o źródle godzin (wyżej).

Harmonogram wynika z listy obecności, a nie z osobnego planu: plan, na który
nikt nie przyszedł, i lista obecności, której nikt nie zaplanował, to dokładnie
te dwa dokumenty, które kontrola zestawia ze sobą.

Stronę można wydrukować lub zapisać jako PDF; w wydruku znikają przyciski, a
tabela nie łamie się w poprzek wiersza. Dokument niesie jawną wersję układu i
**nigdzie nie twierdzi, że jest zgodny z urzędowym wzorem** - to czeka na
potwierdzenie praktyków OSK.

Procent obecności jest informacją, nie oceną: ustawowy próg 80% rozstrzyga się
przy zaświadczeniu o ukończeniu szkolenia, nie tutaj.
