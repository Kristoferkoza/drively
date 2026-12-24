# Kursanci szkoly

Modul kursantow zbiera w panelu szkoly wszystkich zapisanych kursantow i pokazuje
stan kazdego kursu - postep, formalnosci, instruktora, jazdy i platnosci. Szkola
pracuje z sekcji **Szkoly > Kursanci**.

## Obszar kursantow

Obszar kursantow jest podzielony na zakladki. Domyslnie otwiera sie lista
aktywnych kursantow. Pozostale zakladki - **Kolejka do instruktora**, **Dokumenty**
i **Egzaminy** - widoczne sa tylko dla pracownikow z odpowiednimi uprawnieniami;
kto ma dostep wylacznie do podgladu kursantow, nie zobaczy kolejki ani nie otworzy
jej bezposrednio z adresu. Dokumenty i egzaminy celowo zyja wewnatrz obszaru
kursantow, a nie jako osobne sekcje szkoly. Kafelek **Kursanci** na pulpicie
pojawia sie, gdy pracownik moze otworzyc przynajmniej jedna z tych zakladek.

## Kogo pracownik widzi na liscie

Modul kursantow nie pokazuje kazdemu pracownikowi calej szkoly:

- **wlasciciel i manager** widza wszystkich kursantow szkoly,
- **biuro** widzi cala szkole albo - jesli ma przypisane oddzialy - kursantow
  swoich oddzialow,
- **instruktor** widzi wylacznie swoich kursantow: przypisanych do niego oraz
  tych, ktorych jazdy prowadzi (zastepstwo za kolege). Zastępstwo tworzy jazda
  zaproponowana, zaplanowana, odbyta albo z nieobecnością kursanta; odwołana i
  wygasła nie dają wglądu w kursanta. Kursanci czekajacy na
  przypisanie instruktora nalezaja jeszcze do nikogo, wiec zostaja w kolejce
  biura,
- pracownik z recznie nadanym samym podgladem kursantow, bez zadnej z powyzszych
  rol, widzi cala szkole - tak jak to uprawnienie znaczylo do tej pory.

Zakres obowiązuje wszędzie tam, gdzie moduł czyta kursanta: listę, wyszukiwarkę
(instruktor nie znajdzie po nazwisku kursanta, którego nie uczy), kartę kursanta,
checklistę gotowości, przypisywanie instruktora, czat kursu, kartę dokumentacji
jazd, raty i płatności oraz liczby analityki. Karta kursanta spoza zakresu nie
otwiera sie - strona pokazuje "nie znaleziono", a nie pusta karte.

Pracownik przypisany do **kilku oddziałów** wskazuje oddział w formularzu, gdy
zapisuje kursanta z panelu albo planuje zajęcia teoretyczne: pole jest wymagane
wtedy i tylko wtedy, gdy oddziałów jest więcej niż jeden, a lista podaje tylko
jego oddziały. Przy dokładnie jednym oddziale nic się nie zmienia, wpis trafia
do niego bez pytania. Wcześniej taki zapis lądował w oddziale domyślnym szkoły,
często poza zasięgiem osoby, która go założyła, i nowy kursant znikał z jej
listy tuż po zapisaniu (decyzja właściciela z 2026-09-05; odmowa zapisu bez
oddziału została odrzucona, bo dawałaby błąd zamiast pola do wypełnienia).
Oddział spoza zasięgu wpisującego jest odrzucany, żeby pole nie stało się
obejściem zakresu danych. Drugi zapis tej samej osoby na ofertę, w której ma już
aktywny kurs, kończy się zdaniem „Ta osoba ma już aktywny kurs w tej ofercie.
Znajdziesz go na liście kursantów.”; zakończony kurs nie blokuje ponownego zapisu.
Dwa jednoczesne zapisy tej samej nowej osoby dają jeden kurs; drugi dostaje to
samo zdanie, a nie błąd serwera.

Każda data wpisana w panelu szkoły mieści się w latach 1900–2100: start kursu,
termin raty i zadania biura, ważność przeglądu, ubezpieczenia, orzeczenia i
badań, termin egzaminu, data ogłoszenia, zajęcia teoretyczne, wolny termin w
kalendarzu i wpis dokumentacji jazdy. Spoza zakresu dostaje zdanie „Podaj datę z
lat 1900–2100.”, a data zapisana poprawnie, której nie ma w kalendarzu (29.02.2027,
31.04.2026), dostaje „Taka data nie istnieje.” zamiast komunikatu o złym formacie
(decyzja właściciela z 2026-10-08). Telefon kursanta wpisany przy zapisie z panelu
przechodzi tę samą kontrolę co w profilu i przy rejestracji, z tym samym zdaniem
„Podaj poprawny numer telefonu.”; formularz zapisu sprawdza go przed wysłaniem.

Trzy widoki działają w drugą stronę: **książka ewidencji osób szkolonych i oba
zgłoszenia do starosty wymagają zasięgu całej szkoły**. Pracownik z zakresem
oddziałów albo własnych kursantów dostaje odmowę, która nazywa powód, choćby
miał uprawnienie do zarządzania kursantami. Decyzja właściciela z 2026-09-05 i
jej uzasadnienie: książka ewidencji jest z mocy art. 27 jedna na ośrodek i
prowadzi ją kierownik, więc wersja po oddziale nie jest mniejszą książką, tylko
złym dokumentem z lukami w numeracji. Wariant z wyciągiem został odrzucony, bo
tworzy drugi dokument, który ktoś prędzej czy później złoży staroście jako
książkę. To samo dotyczy listy uczestników i rocznego sprawozdania, bo oba idą
do starosty za cały ośrodek.

## Lista kursantow

Pusta lista mówi to, co zmieni ją dla czytającego: osobie zapisującej, że
kursant pojawi się po zapisie, instruktorowi, że po przypisaniu go przez biuro.

Lista pokazuje kursy kursantow wraz z najwazniejszymi danymi: kursant i jego
kontakt, kategoria, kurs, status, instruktor, postep, cena, status platnosci oraz
daty ostatniej i najblizszej jazdy.

Nad listą widać liczniki: ilu kursantów w zakresie patrzącego, ilu aktywnych, ilu bez
instruktora i przy ilu płatność wymaga sprawdzenia. „Bez instruktora” widzi tylko
osoba, która może przypisać instruktora, a „Płatności do sprawdzenia” tylko osoba
z dostępem do finansów; instruktor widzi same dwa pierwsze. Na telefonie liczniki
stoją po dwa w rzędzie, a filtry listy w jednym rzędzie, więc pierwszy wiersz
listy jest na pierwszym ekranie. **Liczą całą szkołę, a u instruktora jego
kursantów, niezależnie od filtrów i wyszukiwania**, więc przesłany link z
filtrem nie udaje stanu szkoły (decyzja właściciela z 2026-10-08). Zakres nazywa
pierwszy kafel: „Kursanci w szkole”, „Kursanci oddziałów” albo „Twoi kursanci”.
Etykieta, a nie zdanie nad kaflami, bo dodatkowa linia zepchnęłaby pierwszy
wiersz listy z pierwszego ekranu telefonu. Przy zdawalności i przy kaflu
„Aktywni kursanci” w analityce zakres mówi zdanie „Liczone dla całej szkoły.”,
„Liczone dla kursantów Twoich oddziałów.” albo „Liczone dla Twoich kursantów.”.
Liczby idą z odpowiedzi backendu, nie ze strony na ekranie, więc przy
dziewięćdziesięciu kursantach nie liczą dziesięciu widocznych wierszy.

„Bez instruktora” to **aktywne** kursy, których nikt nie prowadzi, a kursy
zamknięte się w tej liczbie nie mieszczą. Tę samą populację liczą: licznik i
filtr „Bez instruktora” na liście, kafel w centrum szkoły, kolejka do instruktora
i etap „Oczekiwanie na instruktora” w analityce. Wszystkie czytają jeden warunek
backendu (`waiting_for_instructor_q`), więc pokazują tę samą liczbę.

Ta sama zasada obowiązuje w kolejce do instruktora: „z preferencją",
„propozycje w toku" i „długie oczekiwanie" liczą całą kolejkę. Poziom „długiego
oczekiwania" rozstrzyga ta sama funkcja progów, co ocena przy pojedynczym
wierszu, więc kafelek i wiersz, który podsumowuje, nie mogą się rozjechać.
Miejsce kursanta w kolejce liczy się zawsze wśród wszystkich czekających w
szkole na tego instruktora, także dla pracownika, który widzi tylko swój
oddział: kafelek liczy wyłącznie widoczne mu kursy, ale z tym samym miejscem,
które pokazuje ich wiersz.

Liste mozna filtrowac i sortowac:

- **szukaj** - po imieniu, nazwisku, e-mailu lub numerze telefonu,
- **kategoria** prawa jazdy,
- **status** kursanta - „Aktywny”, „Zawieszony” albo „Zakończony”, tymi samymi słowami co plakietka w wierszu i w aplikacji mobilnej,
- **instruktor**,
- **płatność** - „Z zaległością”, „Opłacone”, „Częściowo opłacone” albo „Brak wpłat”, czyli stan rozliczenia kursu opisany niżej, tymi samymi słowami co plakietka,
- **postęp** - „Praktyka ukończona”, „Praktyka w toku” albo „Bez pierwszej jazdy” (aktywny kurs z instruktorem, bez odbytej ani zaplanowanej jazdy; ta sama reguła co karta **Pierwsza jazda** w Operacjach),
- **sortowanie**.

Filtry sa zapamietane w adresie strony, a dluga lista jest stronicowana.

### Stan płatności kursu

Plakietka w kolumnie „Płatność”, nagłówek karty kursanta, filtr płatności,
licznik „Płatności do sprawdzenia”, ryzyka kursanta i etapy lejka czytają jeden
stan, który liczy backend. Wpłacone pieniądze to suma zapłaconych rat, płatności
z checkoutu po odjęciu zwrotów i wpłaty sprzed importu. Stany sprawdzane są w tej
kolejności:

1. **Zaległość** - kurs ma ratę po terminie, niezależnie od reszty wpłat,
2. **Brak wpłat** - szkoła nie odnotowała jeszcze żadnych pieniędzy,
3. **Opłacona** - wpłaty pokrywają cenę kursu,
4. **Częściowo opłacona** - wpłacono część ceny.

Odnotowanie wpłaty raty zmienia więc stan od razu, także przy kursancie
zapisanym z panelu, który nigdy nie przeszedł przez checkout. Zwrot z checkoutu
tylko obniża sumę wpłat, a raty odnotowane przez szkołę liczą się dalej. Licznik
„Płatności do sprawdzenia” liczy kursy, które nie są opłacone. Rata po terminie
daje ryzyko „Rata po terminie”, a kurs bez wpłat ryzyko „Brak wpłat za kurs”. W
lejku „Nowy zapis” to kurs bez wpłat, a „Płatność” to kurs z ratą po terminie.
Rejestr płatności na karcie dalej pokazuje każdą transakcję z jej własnym statusem
(„Opłacona”, „Zwrócona”, „Odrzucona”).
Dwa kursy jednego kursanta mają ustaloną kolejność, od najnowszego, tak samo
jak w oknie planowania jazdy.

### Lista kursantów w aplikacji mobilnej

Telefon dostaje dwa z tych filtrów, wybrane pod czynność wykonywaną w ruchu:
**wyszukiwanie** (imię, nazwisko, e-mail albo telefon; imię i nazwisko można wpisać razem, bo każde słowo szuka się osobno) oraz **status kursanta**
jako cztery przełączniki: „Wszyscy”, „Aktywni”, „Zawieszeni” i „Zakończeni”.

Oba pytają backend, a nie przeglądają wczytanej strony. Lista jest cięta na stu
wierszach, więc filtrowanie lokalne przeszukałoby pierwszą setkę i po cichu
pominęło resztę, co przy szkole z dziewięćdziesięcioma kursantami wygląda
identycznie jak poprawna odpowiedź.

Pusta lista rozróżnia **brak kursantów** od **braku wyników**: tylko to drugie
naprawia się zmianą frazy albo powrotem do „Wszyscy".

### Kolejka do instruktora w aplikacji mobilnej

Nad listą stoi wejście do **kolejki do instruktora**, widoczne tylko dla kogoś,
kto może na nią zadziałać (`students:manage`). Pokazywanie drogi do ekranu,
który odpowie „nie masz uprawnień", jest gorsze niż jej brak.

Karta kolejki niesie cztery fakty: kto czeka, **od ilu dni**, na co czeka i co
z tym zrobić. Liczba dni jest odznaką, a nie drobnym drukiem, bo ktoś
przeglądający kolejkę na stacji benzynowej wybiera, którą sprawę załatwić dziś,
a odpowiedzią prawie zawsze jest ta czekająca najdłużej. Powyżej dwóch tygodni
odznaka zmienia kolor: to moment, w którym oczekiwanie przestaje być kolejką, a
zaczyna być traconym kursantem.

Zdanie „co zrobić" pochodzi z backendu, który już wie, czy wisi propozycja, czy
wskazano preferowanego instruktora, czy żadne z tych. Odtwarzanie tego na
telefonie oznaczałoby dwie kopie jednej reguły, rozjeżdżające się przy pierwszej
zmianie po którejkolwiek stronie.

**Samo przypisanie instruktora zostaje w panelu na komputerze** i ekran mówi to
wprost, zamiast udawać, że da się je zrobić w ruchu.

## Kolejka do instruktora

Kolejka pokazuje aktywne kursy, ktore nie maja jeszcze przypisanego
instruktora. Dla kazdego kursanta widac kategorie, liczbe dni oczekiwania i
szacowany czas oczekiwania, pozycje w kolejce, preferowanego instruktora,
podsumowanie formalnosci, status platnosci oraz ewentualna aktywna propozycje
przypisania.

Zaraz po kursancie stoi kolumna **Co dalej**: wysłana propozycja przypisania
(proponowany instruktor i termin ważności) oraz sugestia, co z kursantem zrobić,
a pod nią przycisk **Przypisz instruktora**, który otwiera zakładkę **Instruktor**
na karcie kursanta. Kurs stoi pod nazwiskiem, a formalności i płatność w jednej
kolumnie, więc przy 1440 px tabela nie przewija się w bok.

Szacunek oczekiwania bierze pod uwagę liczbę dni, pozycję w kolejce i obciążenie
preferowanego instruktora. Obciążenie to liczba jego aktywnych kursantów liczona
tak samo jak na liście kursantów, pulpicie i karcie pracownika: przypisani na
stałe albo prowadzeni w zastępstwie, na otwartym kursie. Kursant, który wolał
tego instruktora, ale dostał innego, obciąża tego, kto go uczy.

## Kolejka preferowanego instruktora

Z kolejki ogolnej albo z karty kursanta mozna otworzyc kolejke konkretnego
**preferowanego instruktora** - liste kursantow, ktorzy wskazali tego instruktora
i wciaz czekaja na przypisanie. Widok korzysta z tych samych zakladek, metryk i
tabeli co kolejka ogolna, a nad tabela pokazuje, ktorego instruktora dotyczy.
Metryki nazywają tego instruktora („Czekają na instruktora: …”), a licznika „Z
preferencją” nie ma, bo w tej kolejce zawsze równa się liczbie oczekujących.

## Karta kursanta

Karta kursanta to widok jednego kursu, podzielony na zakladki. U gory zawsze widac
skrocona karte z podstawowymi danymi: imie i nazwisko, kategoria, status, status
platnosci, e-mail, telefon, instruktor i najblizsza jazda. Ponizej otwieraja sie
zakladki:

- **Podsumowanie** - wartość kursu, postęp, ryzyka i notatki szkoły. Start kursu i najbliższą lekcję podaje karta u góry, więc podsumowanie ich nie powtarza. Zamknięty kurs zaczyna się od bloku „Kurs zamknięty”: powód zamknięcia, data, stan zaświadczenia o ukończeniu (numer i data wydania albo „niewydane”) i zwrotu profilu PKK do starostwa, z przejściem do formalności.
- **Instruktor** - obecne przypisanie, propozycje przypisania, szacowany czas oczekiwania (tylko dla kursanta, który nie ma jeszcze instruktora), historia zmian oraz jedna z dwoch drog dalej, zalezna od tego, co wybral kursant. Kursant, ktory oddal wybor szkole, dostaje instruktora przypisaniem. Kursant, ktory wskazal instruktora, dostaje wlasnie jego; przypisanie kogos innego wymaga jego zgody, czyli propozycji, a gdy szkola musi zdecydowac mimo wszystko (na przyklad wybrany instruktor odszedl), podaje powod, ktory zostaje w historii kursu jako osobne zdarzenie "Przypisano wbrew wyborowi kursanta". Zgoda kursanta na propozycje przypisuje instruktora sama i o zaden powod juz nie pyta. Zapis bez zmiany instruktora (sama notatka) nie pyta o powod i nie wysyla kursantowi powiadomienia, a potwierdzenie mowi o tym wprost. Czekająca propozycja stoi zaraz pod przypisaniem, a ryzyko „Propozycja instruktora czeka na decyzję” prowadzi wprost do niej. Przypisanie z panelu, które zmienia instruktora, anuluje czekającą propozycję z wpisem w historii, bo późna zgoda kursanta cofnęłaby nowszą decyzję biura; sama notatka propozycji nie rusza. Przycisk „Zadzwoń do instruktora” nie pokazuje się instruktorowi, który jest przypisany do tego kursanta: backend oznacza to polem `instructor.isViewer`.
- **Jazdy** - podsumowanie jazd, saldo godzin praktyki i jazdy kursu: najpierw te, które jeszcze się nie skończyły, od najbliższej, niżej minione, od najnowszej. Kolejność ustala backend. Jazdę prowadzoną przez osobę oglądającą kartę oznacza plakietka „Twoja jazda” (pole `isOwnLesson`).
- **Formalnosci** - checklista gotowosci, dokumenty, platnosci i egzaminy kursanta.
- **Historia** - os czasu kursu zbudowana ze zdarzen kursu, platnosci, instruktora, dokumentow, jazd i egzaminow.

Każda zakładka pobiera tylko to, co pokazuje: wspólne są dane kursanta i karta u
góry, a na przykład raty, dokumentacja szkolenia i opcje planowania jazd są
pobierane dopiero na zakładce, która ich używa.

Ryzyka sa tylko podgladem wyliczonym z danych kursu - nie sa osobna lista zadan.
Zamknięty kurs nie przyjmuje nowych jazd, egzaminów ani przypisań, więc nie
dostaje ryzyk, które by je podsuwały („Brak aktywności w jazdach”, „Brak
zaplanowanej pierwszej jazdy”, ryzyk instruktora i egzaminu); zostają tylko
ryzyka dokumentów i płatności.

Okna edycji w obszarze kursantów (zapis kursanta, raty, godziny jazd, dostęp do
teorii, data urodzenia, dokumenty, zajęcia teoretyczne i egzaminy) pytają
„Odrzucić niezapisane zmiany?”, zanim zamkną się ze zmienionymi polami, a ich
przycisk zapisu zostaje u dołu okna. Krótkie formularze na karcie (przypisanie
i propozycja instruktora, zamknięcie kursu) mają zapis tuż pod polami.

## Postep kursu

Postep jest pogrupowany na trzy czesci: **teoria**, **pierwsza pomoc** i
**praktyka**. Kazda czesc pokazuje, ile juz zrobiono z wymaganej liczby.

## Checklista gotowosci

Na zakladce **Formalnosci** szkola prowadzi checkliste gotowosci kursanta do
egzaminu. Recznie zaznacza spelnione wymagania formalne - m.in. numer i uzyskanie
PKK, badanie lekarskie, zgode opiekuna, badanie psychologiczne, ukonczona teorie i
teorie zdana w WORD, pierwsza pomoc oraz, jesli wymagane, zdane wewnetrzne egzaminy
teoretyczny i praktyczny. Mozna tez dopisac notatke - to notatka wewnetrzna,
widoczna wylacznie dla personelu szkoly; kursant jej nie widzi na wlasnej
karcie formalnosci (inaczej niz notatka przy dokumencie, ktora czyta kursant,
patrz `course-documents.md`). Checklista jest jedynym miejscem recznych
korekt gotowosci; zaktualizowany stan od razu widac na liscie kursantow i na
karcie.

Jeśli dwie osoby zapisują checklistę tego samego kursanta niemal jednocześnie
(na przykład w dwóch kartach przeglądarki), zapisuje się tylko pierwsza zmiana.
To samo dotyczy zapisu po tym, jak wynik egzaminu zmienił checklistę w tle.
Druga osoba nie dostaje fałszywego potwierdzenia: widzi komunikat, że ktoś
zapisał zmianę przed nią, a formularz pokazuje już zapisany stan, na którym może
wprowadzić swoją zmianę ponownie.

Edycja checklisty i wgrywanie dokumentow z karty kursanta sa dostepne tylko dla
pracownikow, ktorzy moga zarzadzac kursantami.

## Raty i wplaty

Na zakladce **Formalnosci** szkola prowadzi harmonogram rat uzgodniony z
kursantem: kwote, termin i opis kazdej raty. Wplate gotowka albo przelewem
odnotowuje biuro osobnym przyciskiem - to **harmonogram, nie bramka platnosci**.

Kwotę raty i cenę uzgodnioną przy zapisie kursanta wpisuje się w pełnych
złotych, także ze spacją tysięcy („1 200”). Kwotę z groszami formularz odrzuca
zdaniem „Podaj kwotę w pełnych złotych, np. 1200.”, tym samym co w cenniku i w usługach.

Pieniądze kursu stoją na zakładce obok siebie, w dwóch blokach o dwóch
pojęciach: **Zapłata za kurs** (płatność online przez bramkę) i zaraz pod nią
**Harmonogram rat**. Kwoty rat to dane obsługi kursanta: widzi je każdy, kto
zarządza kursantami (`students:manage`), także biuro bez dostępu do finansów.
Płatność online jest finansowa, więc taka osoba widzi w „Zapłacie za kurs” tylko
komunikat, że płatności online widzi osoba z dostępem do finansów.

Ryzyko płatności prowadzi do bloku, w którym da się je obsłużyć: „Rata po
terminie” do harmonogramu rat, „Brak wpłat za kurs” do zapłaty za kurs.
Czytelnik, który nie otwiera żadnego z tych bloków (na przykład instruktor),
dostaje ryzyko bez przycisku i z opisem „Rozliczenie z kursantem prowadzi biuro
szkoły.” Decyduje o tym backend.

Karta pokazuje, ile uzgodniono, ile wplacono i ile zostalo. „Uzgodniono” to cena
kursu z zapisu, a nie suma rat, wiec po zaliczce 1000 zl przy cenie 4200 zl
zostaje 3200 zl. „Wplacono” i „Pozostalo” licza sie tak samo jak stan platnosci
kursu: raty zaplacone, checkout po zwrotach i wplata sprzed importu. Pod
kwotami karta mowi, ile ceny pokrywaja raty („Raty pokrywaja 1000 zl z 4200 zl”).
Rata po terminie jest oznaczona, a nad lista pojawia sie ostrzezenie z laczna
zalegloscia.

**Raty nie przekraczaja ceny.** Rate, ktora razem z pozostalymi ratami
przekroczylaby cene uzgodniona przy zapisie, backend odrzuca z kwota nadwyzki
(„Raty przekroczylyby cene kursu (4200 zl) o 300 zl.”), takze przy podwyzszeniu
raty. Pieniadze wplacone poza ratami (checkout, wplata sprzed importu) licza sie
do „Wplacono”, ale limitu rat nie zmniejszaja. Obnizenie raty zawsze przechodzi, wiec harmonogram
sprzed tej zasady da sie zmniejszyc. Cena 0 zl oznacza cene jeszcze
nieuzgodniona: taki kurs przyjmuje raty bez limitu, a karta nie pokazuje zdania
o pokryciu.

**Zaleglosc niczego nie blokuje.** Jazdy planuje sie dalej, a decyzje o
wstrzymaniu szkolenia podejmuje szkola. Produkt, ktory odmawia nauki z powodu
kilkudniowego opoznienia, psuje relacje szkoly z kursantem i niczego nie
poprawia w jej przeplywach.

Kurs zamkniety zachowuje historie rat, ale nowych rat sie do niego nie dopisuje.

## Nauka teorii w aplikacji

Na zakladce **Formalnosci** karta **Nauka teorii w aplikacji** pokazuje wyniki
egzaminow probnych, ktore kursant rozwiazal w bazie pytan Drively: date, wynik
punktowy i to, czy proba bylaby zdana.

Podglad jest **wylacznie informacyjny**. Rozwiazanie bazy pytan nie jest zdaniem
egzaminu, o ktorym mowi ustawa, wiec nic tutaj nie zaznacza checklisty gotowosci
ani nie zblizajac kursanta do zaswiadczenia. Formalne pozycje pozostaja decyzja
pracownika.

Konto teorii kursanta jest **globalne** - istnieje niezaleznie od szkoly.
Dlatego szkola widzi te dane wylacznie przez kursanta, ktorego szkoli: inna
szkola nie odczyta jego postepow tylko dlatego, ze konto istnieje.

## Umowa o szkolenie

Z pakietu zakonczenia kursu otwiera sie **umowa o szkolenie**: strony, zakres
szkolenia z liczba godzin, cena i harmonogram rat, obowiazki obu stron oraz
miejsce na dwa podpisy.

Ustawa **nie wymaga** pisemnej umowy - to wartosc dla kursanta, nie obowiazek
prawny. Umowa porzadkuje to, co szkola i kursant i tak ustalili.

Warunki platnosci biora sie z **ceny kursu i harmonogramu rat**, a kwote, ktorej
harmonogram nie pokrywa, umowa bierze z tego samego podsumowania rat co karta.
Gdy harmonogram nie pokrywa calej ceny, umowa podaje sume harmonogramu i osobna
linie z kwota, ktora pozostaje do uzgodnienia poza harmonogramem. Gdy szkola nie
ustalila rat, umowa podaje sama cene i o ratach milczy - wymyslenie warunkow,
ktorych nikt nie uzgodnil, byloby gorsze niz ich brak.

Wzor jest **projektem do weryfikacji prawnej** i nosi to wprost w naglowku.
Produkt nigdzie nie twierdzi, ze tresc zostala sprawdzona przez prawnika.

Umowa zawiera tez **informacje o przetwarzaniu danych osobowych**. Szkola nie
prosi kursanta o zgode, bo nie na zgodzie opiera przetwarzanie: podstawa jest
wykonanie umowy oraz obowiazek prawny - ksiazka ewidencji osob szkolonych i
zgloszenia do starosty. Zgoda sugerowalaby prawo do wycofania jej i usuniecia
danych, ktorego przy tej dokumentacji nie ma (art. 17 ust. 3 lit. b RODO).
Dlatego produkt **informuje**, zamiast zbierac zgode, ktorej i tak nie moglby
uszanowac.

Umowe otwiera pracownik zarzadzajacy kursantami - dokument niesie cene i warunki
platnosci, co nie nalezy do pracy instruktora.

## Pakiet zakonczenia kursu

Na zakladce **Formalnosci** karta **Pakiet zakonczenia kursu** zbiera w jednym
miejscu wszystko, co szkola wydaje kursantowi na koniec: zaswiadczenie o
ukonczeniu szkolenia, harmonogram zajec teoretycznych, karte przeprowadzonych
zajec, arkusz egzaminu wewnetrznego i rozliczenie.

Pakiet **niczego nowego nie generuje** - kazdy z tych dokumentow juz istnieje w
panelu. Brakowalo jednego miejsca, do ktorego biuro zaglada w chwili konczenia
kursu.

Dokument, ktorego jeszcze nie da sie wydac, **mowi dlaczego** zamiast po cichu
znikac: "brak" i "jeszcze niespelnione przeslanki" to dwie rozne odpowiedzi.

Kazda pozycja ma **wlasne uprawnienie**. Rozliczenie kursanta widzi wylacznie
pracownik z dostepem do finansow - kto prowadzi tylko dokumentacje jazd, nie
zobaczy, ile kursant zaplacil.

Rozliczenie podaje kwotę, która zostaje do zapłaty za kurs, policzoną tak samo jak
na karcie rat i na liście finansów. Od ceny kursu odejmuje wszystko, co wpłynęło:
opłacone raty (także zaliczkę), płatność online po zwrotach i kwotę wpłaconą przed
importem. Część ceny, której nie rozpisano jeszcze na raty, też jest do zapłaty.

## Zakonczenie kursu

Na zakładce **Formalności** zaświadczenie o ukończeniu, pakiet zakończenia i
zamknięcie kursu stoją w jednej sekcji „Zaświadczenie i zamknięcie kursu”.
Dopóki kursant nie odbył całej praktyki, sekcja jest zwinięta: jej nagłówek
podaje, ile przesłanek zaświadczenia jest spełnionych, a całość otwiera się
jednym kliknięciem. Rozwinięta jest od chwili, w której backend uzna praktykę za
odbytą (etap „Gotowy do egzaminu” i dalej), a także przy wydanym zaświadczeniu i
zamkniętym kursie. Granicę czyta panel z przesłanki zaświadczenia, której stan
liczy backend; niczego nie przelicza sam.

Kierownik szkoły zamyka kurs jednym z dwóch przycisków. Nie ma pola z powodem
do wybrania, więc nie ma też powodu zaznaczonego z góry.

- **Zakończ szkolenie** to akcja główna. Jest aktywna tylko wtedy, gdy kurs
  spełnia te same przesłanki, które sprawdza wydanie zaświadczenia (80% teorii,
  cała praktyka, zdany egzamin wewnętrzny). Dopóki czegoś brakuje, przycisk jest
  nieaktywny, a pod nim stoi jedno zdanie odsyłające do przesłanek w karcie
  zaświadczenia, czytelne także z klawiatury i na ekranie dotykowym. Każda
  przesłanka jest na zakładce wymieniona raz. Backend sprawdza to samo i
  odrzuca zakończenie z listą braków, nawet gdy żądanie ominie panel.
- **Przerwij szkolenie** to akcja destrukcyjna o mniejszej wadze wizualnej.
  Jest aktywna zawsze, bo przerwanie nie ma przesłanek.

Zamknięcie zapisuje datę, liczbę zrealizowanych godzin teorii i praktyki oraz
osobę, która go dokonała.

Kursu, który ma jeszcze zaplanowaną jazdę w przyszłości, nie da się zamknąć.
Serwer odmawia z listą terminów tych jazd (pięć pierwszych i liczba pozostałych),
a biuro odwołuje je świadomie przed zamknięciem, bo po nim jazdy nie dałoby się
już rozliczyć. Tak samo zatrzymuje zamknięcie jazda zaplanowana, która już się
zaczęła, a nikt jej nie rozliczył: serwer odmawia osobnym kodem z listą jej
terminów, a biuro kończy ją, oznacza nieobecność albo ją odwołuje, bo godziny praktyki
zapisane przy zamknięciu liczą tylko jazdy rozliczone. Jazda odwołana nie
przeszkadza. Przypomnienia o jazdach nie idą do kursów zamkniętych.
Ta sama zasada dotyczy zaplanowanego egzaminu wewnętrznego w przyszłości: serwer
odmawia z jego terminem, bo po zamknięciu nie dałoby się wpisać wyniku. Egzamin
wewnętrzny, który wciąż jest zaplanowany, choć jego termin minął albo nigdy go nie
wpisano, też zatrzymuje zamknięcie: serwer odmawia osobnym kodem z listą terminów
(„bez terminu” dla egzaminu bez daty), a biuro wpisuje wynik albo odwołuje egzamin,
bo zamknięty kurs nie przyjmuje już żadnej z tych zmian. Egzamin oceniony albo
odwołany nie przeszkadza.

Zamkniecie jest **jednokierunkowe**. Od tego momentu:

- wpis trafia do ksiazki ewidencji osob szkolonych (wymog § 17),
- kurs przestaje przyjmowac nowe jazdy - proba zaplanowania konczy sie jasnym
  komunikatem, a nie „nie znaleziono kursanta". Ten sam komunikat, „Kurs jest
  zamknięty, więc nie można już w nim niczego zmieniać.”, odpowiada na każdą
  zmianę zamkniętego kursu (raty, egzaminu, instruktora, godzin), więc nie
  wspomina o jazdach,
- kurs nie przyjmuje nowego egzaminu, z tym samym komunikatem; egzaminu
  zamkniętego kursu nie da się też zmienić, ocenić ani przenieść na inny kurs,
  a egzaminu innego kursu nie da się przenieść na zamknięty,
- jazdy umowionej przed zamknieciem nie da sie juz zakonczyc ani oznaczyc
  nieobecnosci: przyciski znikaja w webie i w aplikacji, a serwer odrzuca taka
  probe tym samym komunikatem, bo rozliczenie zmieniloby zapisany wpis,
- wznowienie szkolenia wymaga nowego zapisu kursanta, tak jak w papierowej
  ksiazce ewidencji.

Godziny zapisane przy zamknieciu to **stan na ten dzien**. Pozniejsze korekty
licznikow nie zmieniaja wpisu, ktory szkola juz wykazala.

Każdy przycisk otwiera własne potwierdzenie, którego tytuł i przycisk nazywają
skutek („Zakończyć szkolenie?”, „Przerwać szkolenie?”), a treść wymienia wpis do
książki ewidencji i koniec przyjmowania jazd. Okno „Zakończyć szkolenie?” wymienia dodatkowo to, czego pakietowi
zakończenia jeszcze brakuje: niewydane zaświadczenie i kwotę do rozliczenia, tymi
samymi zdaniami co pakiet. Kwotę widzi tylko osoba z dostępem do finansów. To
ostrzeżenie, nie blokada: kurs można zakończyć, a zaświadczenie wydać i
rozliczenie domknąć później.

## Zaswiadczenie o ukonczeniu szkolenia

Na zakladce **Formalnosci** karta kursanta pokazuje stan zaswiadczenia o
ukonczeniu szkolenia wraz z trzema przeslankami z ustawy: uczestnictwem w co
najmniej 80% zajec teoretycznych, odbyciem calosci praktyki i zdanym egzaminem
wewnetrznym. Przy kazdej przeslance widac, czy jest spelniona, a pod spodem
liczby, z ktorych to wynika.

Zaswiadczenie wydaje **kierownik szkoly** - biuro widzi stan, ale nie podpisuje.
Dopóki któraś przesłanka nie jest spełniona, przycisk **Wydaj zaświadczenie**
jest nieaktywny i odsyła czytnik ekranu do listy przesłanek nad nim, zamiast
powtarzać ją pod spodem. Backend sprawdza to samo:
próba wydania z pominięciem panelu kończy się odmową z listą braków i zostawia
ślad w rejestrze, więc późniejsze pytanie „dlaczego kursant tego nie dostał” ma
odpowiedź. Wydane zaswiadczenie ma numer kolejny w szkole i roku, date oraz
osobe wydajaca; jednemu kursowi odpowiada jedno zaswiadczenie.

Ustawienie szkoly „egzamin wewnetrzny wymagany" dotyczy checklisty gotowosci i
nie zwalnia z ustawowego warunku zdanego egzaminu wewnetrznego.

Wydane zaswiadczenie mozna **otworzyc jako wydruk** - ustawa dopuszcza
elektroniczna dokumentacje kursu z wylaczeniem zaswiadczenia, wiec wydruk jest ta
forma, ktora kursant faktycznie otrzymuje. Dokument nosi numer, date wydania,
dane szkoly i osoby szkolonej, zakres i przebieg szkolenia oraz miejsce na pieczęć
ośrodka i odręczny podpis kierownika: nad każdą linią zostają 3 cm wolnego papieru,
a nazwisko kierownika stoi pod linią. Ten układ to wersja 2 wzoru zaświadczenia
(„wersja szablonu 2” na wydruku). Procent obecności na teorii kursu bez list
obecności stoi na wydruku ze źródłem liczby, opisanym w
[teorii szkoły](school-theory.md#źródło-liczby-godzin-teorii-bez-list-obecności).

Wydanie **zamraża treść zaświadczenia**: imię i nazwisko oraz datę urodzenia
kursanta, osobę wydającą, dane ośrodka i kursu (kategorię, nazwę, datę
rozpoczęcia i zamknięcia), obok godzin i obecności zmierzonych w chwili wydania.
Każdy kolejny wydruk pod tym samym numerem pokazuje dokładnie to, nawet gdy
kursant zmieni nazwisko, szkoła poprawi swoje dane albo ktoś usunie konto. Konto
usunięte przed wydaniem nie zamienia się na wydruku w „Konto usunięte”:
zaświadczenie niesie tożsamość, którą przy usunięciu konta zachowała książka
ewidencji. Kurs otwarty w chwili wydania zostaje na zaświadczeniu bez daty
zamknięcia.

Przed wydaniem **nie ma czego drukowac** - trasa wydruku odpowiada "nie
znaleziono". Arkusz wygladajacy jak zaswiadczenie bylby zaswiadczeniem dla
kazdego, kto go dostanie.

Uklad wydruku jest **robocza wersja z jawna adnotacja**; produkt nigdzie nie
twierdzi, ze dokument jest zgodny z urzedowym wzorem.

Wszystkie wydruki kursu otwiera się z „Formalności” (zaświadczenie, umowa,
harmonogram teorii, karta dokumentacji, arkusz egzaminu wewnętrznego), więc
„Wróć do kursanta” na każdym z nich prowadzi na tę zakładkę, a nie na
„Podsumowanie”. Okno „Zmień status” dokumentu kursanta zamyka się po udanym zapisie,
a lista pokazuje nowy status.

## Saldo godzin praktyki

Zakladka **Jazdy** pokazuje saldo godzin praktyki: liczbe godzin wymaganych w
kursie, zrealizowanych, zaplanowanych, odwolanych i pozostalych. Obok pokazuje
aktywne salda dodatkowych godzin jazd doszkalajacych w tej samej kategorii oraz
osobna metryke **nieobecnosci**.

Godziny **odwołane** to jazdy odwołane naprawdę: jazda przełożona na inny
termin, którą zastąpiła nowa, się w nich nie liczy.

### Dodawanie godzin jazd do kursu

Gdy godziny z kursu się kończą, a kursant chce jeździć dalej, biuro dopisuje je
na karcie kursanta przyciskiem **Dodaj godziny jazd** w karcie salda godzin
(zakładka „Jazdy”). Podaje liczbę godzin (od 0,5 do 20, co pół godziny) i powód,
a jeśli kursant za nie płaci, także kwotę w pełnych złotych i termin raty.

- Limit praktyki kursu rośnie o dodane godziny, najwyżej do 100. Planowanie jazdy
  ponad dawny limit przechodzi, a kursant widzi nowy limit u siebie w webie i w
  aplikacji, bo obie strony czytają ten sam limit kursu.
- Dodane godziny są częścią kursu: zaświadczenie o ukończeniu, gotowość i etap
  kursu liczą je tak samo jak godziny z oferty, czyli czekają na ich wyjeżdżenie.
- Z kwotą: cena kursu rośnie o tę kwotę, a w „Harmonogramie rat” pojawia się rata z
  powodem jako opisem. Gdy cena kursu nie jest jeszcze uzgodniona (0 zł), zostaje
  zerowa, a rata i tak powstaje.
- Wpis „Dodano godziny jazd” z liczbą godzin, powodem i osobą, która je dodała,
  zostaje w historii kursu. Kwoty tam nie ma, bo historię czyta też osoba bez
  wglądu w finanse; kwota jest w „Harmonogramie rat”. Wpisu nie da się cofnąć; pomyłkę w racie
  poprawia się w „Harmonogramie rat”.
- Robi to osoba z prawem edycji kursantów, tylko na otwartym kursie. Serwer
  sprawdza uprawnienie, szkołę i zakres danych, niezależnie od przycisku.

## Planowanie jazd z karty kursanta

Z zakladki **Jazdy** pracownik, ktory moze zarzadzac jazdami, otwiera to samo okno
planowania co w module lekcji, ale juz zawezone do biezacego kursu i kategorii, z
instruktorem ustawionym domyslnie na obecnie przypisanego. Instruktorów i pojazdy
tej kategorii zawęża backend (parametr `category` opcji planowania), a karta nie
filtruje ich drugi raz. Przy planowaniu lub
przekladaniu jazdy mozna ustawic **temat** jazdy oraz miejsce i notatke o miejscu
startu. Ostatnie i najblizsze jazdy pokazuja etykiete tematu, a zakonczone jazdy -
notatke po jezdzie.

Liste jazd obsluguje tez akcje **Nieobecnosc** dla zaplanowanej jazdy - zamyka ja
bez zwiekszania postepu praktyki, z opcjonalna notatka. Nieobecnosci widac w
przeszlych jazdach, na zakladce **Jazdy** i jako metryke w saldzie godzin.

## Dokumenty, egzaminy i platnosci

Karta kursanta jest widokiem zbiorczym - pokazuje powiazane dokumenty, egzaminy,
platnosci i jazdy, ale nie zastepuje ich wlasciwych modulow. Wgrac dokument mozna
z karty w kontekscie kursu, natomiast weryfikacja dokumentow, tworzenie i edycja
egzaminow oraz umawianie i zamykanie jazd dziala w swoich zakladkach i modulach.
Zmiany tam wprowadzone od razu odswiezaja karte kursanta.

## Karta kursanta w aplikacji mobilnej

Pracownik otwiera kursanta z listy. Ekran **zaczyna od tego, co nie gra**,
ryzyk operacyjnych, a nie od nazwiska i liczb. Kto sięga po telefon, zwykle
pyta „co jest z tym kursantem nie tak"; imię i postęp są kontekstem dla tej
odpowiedzi, nie samą odpowiedzią. Panel na biurku może sobie pozwolić na oś
czasu; ekran w ręku musi zacząć od problemu.

**Ryzyka są tylko malowane, nie liczone.** Backend je układa i nazywa, a
aplikacja dobiera kolor. Przeliczanie ich po stronie klienta byłoby drugą
opinią o tym, co pilne, i rozjechałoby się przy pierwszej zmianie reguł szkoły.
Waga, której aplikacja nie zna, czyta się jako **spokojna**, krzyczenie o
czymś, czego się nie rozumie, jest gorsze niż pokazanie tego zwyczajnie.

Telefon i e-mail są **przyciskami**, z tego samego powodu, co przy jeździe
instruktora: pracownik otwiera kartę, żeby się z kursantem skontaktować, a nie
żeby przeczytać książkę adresową.

Część kursu, której ten kurs **nie wymaga** (`required: 0`), w ogóle nie jest
rysowana. Pusty pasek mówiłby „zaległość", a to nie jest zaległość, tylko
część, o którą nikt nie prosił.

W grupie „Formalności” status dokumentu stoi w wierszu, a notatka przy
dokumencie pod nim, na całą szerokość ekranu, więc notatka dowolnej długości
nie zasłania statusu.

Ładunek z backendu jest znacznie większy (dokumenty, płatności, egzaminy,
notatki, historia przypisań, propozycje, oś czasu, szacowany czas oczekiwania).
Telefon bierze z niego to, czego potrzebuje ktoś stojący naprzeciw kursanta;
reszta to praca zza biurka.

## Wiadomości szkoły: czeka na odpowiedź

Rozmowa **czeka na odpowiedź**, gdy ostatnią wiadomość napisał kursant. Decyduje
backend (pole `awaitingReply` na liście wątków), tak samo dla weba i telefonu.
Przeczytanie nie zdejmuje oznaczenia, bo przeczytanie nie jest odpowiedzią;
zdejmuje je dopiero odpowiedź kogokolwiek ze szkoły, także koleżanki z biura.
Rozmowa nieprzeczytana, na którą ktoś ze szkoły już odpisał, nie czeka.

W panelu szkoły na webie taka rozmowa ma plakietkę „Czeka na odpowiedź” i stoi
nad pozostałymi. W wątku wiadomość pracownika szkoły ma odcień strony szkoły i
podpis „Szkoła”, tak samo u kursanta i u innego pracownika, więc wiadomość
koleżanki nie wygląda jak wiadomość kursanta.

Odmowa wysłania (pusta treść albo błąd serwera) stoi pod polem wiadomości, w
miejscu zarezerwowanym na jedną linię, więc przycisk „Wyślij” się nie przesuwa;
fokus wraca do pola, a pole wskazuje komunikat czytnikowi ekranu. Tak samo w
wątku kursanta i szkoły, bo oba używają jednego pola wiadomości.

## Wiadomości szkoły w aplikacji mobilnej

Rozmowy są ułożone według tego, **czyj jest ruch**: najpierw te, które czekają
na odpowiedź (opis wyżej), potem odpowiedziane. Kolejka ułożona po samym czasie
zakopałaby jedno niezałatwione pytanie pod dziesięcioma skończonymi rozmowami.

W obrębie grupy najnowsze są na górze: stara wiadomość bez odpowiedzi wciąż
jest bez odpowiedzi, ale przy tej świeżej ktoś siedzi z telefonem w ręku.

Otwarcie rozmowy **oznacza ją jako przeczytaną**. Licznik mówi o tym, co ten
pracownik obejrzał, więc zerowanie go w chwili nadejścia wiadomości gasiłoby
plakietkę, której nikt nie zobaczył.

W wątku na telefonie wiadomość pracownika szkoły ma przy nazwisku podpis
„Szkoła”, a wiadomość kursanta go nie ma, tak samo u kursanta w wątku kursu i
u pracownika w rozmowie szkoły. Podpis wynika z `senderRole` w odpowiedzi
backendu, jak na webie.

### Strona kursanta: licznik nieprzeczytanych

Do `L26-MOB-C03` kursant miał na telefonie rozmowę, ale **nie miał licznika**:
o wiadomości od szkoły dowiadywał się wyłącznie wtedy, gdy sam otworzył wątek.
Backend nosił tę liczbę od początku (`chatUnreadCount` na zapisie i
`unreadCount` w samym wątku), a aplikacja ją odrzucała.

Odznaka jest teraz w dwóch miejscach: na karcie kursu (pod statusem, bo oba są
prawdziwe naraz) i na wierszu „Wiadomości" w karcie kursu. Brak liczby czyta się
jako zero, a nie jako zepsuty kurs, starsze odpowiedzi i cache mają tę samą
ścieżkę, a karta kursu nie może zniknąć przez jedną brakującą liczbę.

Otwarcie wątku odświeża listę kursów i sam kurs. **Licznik, który przeżywa
przeczytanie wiadomości, jest gorszy niż jego brak**, bo uczy ignorowania
odznaki.

Po stronie szkoły liczbę nieprzeczytanych na liście rozmów i w otwartym wątku
liczy ta sama reguła, więc obie liczby się zgadzają.

## Karta kursanta na telefonie: formalności i pieniądze

Pracownik w terenie otwiera kartę kursanta z jednym z trzech pytań: co jest z
nim nie tak, czy ma papiery i czy zapłacił. Ryzyka i postęp były już na
telefonie; teraz są też **formalności** i **płatność z saldem godzin**.

**Formalności są ułożone tym, co trzeba zrobić, nie typem dokumentu.** Wymagany
dokument brakujący albo odrzucony blokuje kurs, więc jest pierwszy. Dostarczony,
na który nikt jeszcze nie spojrzał, jest drugi, bo to czyjeś zadanie.
Załatwione spada na dół, bo nie wymaga decyzji. W obrębie jednej grupy
zachowana jest kolejność z backendu, żeby ta sama lista nie przetasowywała się
między dwoma czytelnikami.

Licznik w nagłówku liczy **tylko dokumenty wymagane**. Opcjonalny, którego nikt
nie dostarczył, nie jest problemem, a doliczanie go sprawiłoby, że komplet
wygląda na brak.

**Skanów i akceptacji dokumentów na telefonie nie ma.** Akceptacja to ocena
pliku, którego z tego ekranu nikt nie otworzył. Karta mówi to wprost.

**Pieniądze respektują klasyfikację danych.** Status płatności zostaje dla
każdego, kto widzi kursanta, bo to informacja operacyjna i biuro układa wokół
niej harmonogram. Kwoty są finansowe, więc czytelnik bez dostępu do finansów
dostaje je jako `null`. Karta mówi wtedy, że płatności online widzi osoba z
dostępem do finansów (kwoty rat są w harmonogramie, patrz wyżej), zamiast pokazać puste miejsce, które czyta się jak zepsuty ekran, albo
„0 zł", które byłoby nieprawdą o księgach szkoły.

Rejestr płatności z tej samej odpowiedzi jest świadomie **nieczytany**: backend
zatrzymuje go w całości, więc pusty oznacza albo „zatrzymany", albo „nigdy nie
zapłacono". Pojedynczy obiekt płatności odpowiada na oba pytania bez tej
dwuznaczności, bo status przechodzi przez klasyfikację, a kwota nie.

**Saldo godzin rozdziela dwie różne reszty.** „Do przejechania" i „do umówienia"
rozjeżdżają się w chwili, gdy coś jest zaplanowane, i właśnie ta różnica jest
odpowiedzią na pytanie „czy mam z nim jeszcze jeździć". Godziny są liczone w
jednostkach po pół godziny, więc „12,5" musi przeżyć, ale „12,0" dla liczby
całkowitej to szum na telefonie.
