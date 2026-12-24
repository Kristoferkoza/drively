# Kursanci szkoły

Moduł kursantów zbiera w panelu szkoły wszystkich zapisanych kursantów i pokazuje
stan każdego kursu - postęp, formalności, instruktora, jazdy i płatności. Szkoła
pracuje z sekcji **Szkoły > Kursanci**.

## Obszar kursantów

Obszar kursantów jest podzielony na zakładki. Domyślnie otwiera się lista
aktywnych kursantów. Pozostałe zakładki - **Kolejka do instruktora**, **Dokumenty**
i **Egzaminy** - widoczne są tylko dla pracowników z odpowiednimi uprawnieniami;
kto ma dostęp wyłącznie do podglądu kursantów, nie zobaczy kolejki ani nie otworzy
jej bezpośrednio z adresu. Dokumenty i egzaminy celowo żyją wewnątrz obszaru
kursantów, a nie jako osobne sekcje szkoły. Kafelek **Kursanci** na pulpicie
pojawia się, gdy pracownik może otworzyć przynajmniej jedną z tych zakładek.

## Kogo pracownik widzi na liście

Moduł kursantów nie pokazuje każdemu pracownikowi całej szkoły:

- **właściciel i manager** widza wszystkich kursantów szkoły,
- **biuro** widzi całą szkołę albo - jeśli ma przypisane oddziały - kursantów
  swoich oddziałów,
- **instruktor** widzi wyłącznie swoich kursantów: przypisanych do niego oraz
  tych, których jazdy prowadzi (zastępstwo za kolegę). Zastępstwo tworzy jazda
  zaproponowana, zaplanowana, odbyta albo z nieobecnością kursanta; odwołana i
  wygasła nie dają wglądu w kursanta. Kursanci czekający na
  przypisanie instruktora nalezaja jeszcze do nikogo, więc zostają w kolejce
  biura,
- pracownik z ręcznie nadanym samym podglądem kursantów, bez żadnej z powyższych
  ról, widzi całą szkołę - tak jak to uprawnienie znaczyło do tej pory.

Zakres obowiązuje wszędzie tam, gdzie moduł czyta kursanta: listę, wyszukiwarkę
(instruktor nie znajdzie po nazwisku kursanta, którego nie uczy), kartę kursanta,
checklistę gotowości, przypisywanie instruktora, czat kursu, kartę dokumentacji
jazd, raty i płatności oraz liczby analityki. Karta kursanta spoza zakresu nie
otwiera się - strona pokazuje "nie znaleziono", a nie pustą kartę.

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

## Lista kursantów

Pusta lista mówi to, co zmieni ją dla czytającego: osobie zapisującej, że
kursant pojawi się po zapisie, instruktorowi, że po przypisaniu go przez biuro.

Lista pokazuje kursy kursantów wraz z najważniejszymi danymi: kursant i jego
kontakt, kategoria, kurs, status, instruktor, postęp, cena, status płatności oraz
daty ostatniej i najbliższej jazdy.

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

Listę można filtrować i sortować:

- **szukaj** - po imieniu, nazwisku, e-mailu lub numerze telefonu,
- **kategoria** prawa jazdy,
- **status** kursanta - „Aktywny”, „Zawieszony” albo „Zakończony”, tymi samymi słowami co plakietka w wierszu i w aplikacji mobilnej,
- **instruktor**,
- **płatność** - „Z zaległością”, „Opłacone”, „Częściowo opłacone” albo „Brak wpłat”, czyli stan rozliczenia kursu opisany niżej, tymi samymi słowami co plakietka,
- **postęp** - „Praktyka ukończona”, „Praktyka w toku” albo „Bez pierwszej jazdy” (aktywny kurs z instruktorem, bez odbytej ani zaplanowanej jazdy; ta sama reguła co karta **Pierwsza jazda** w Operacjach),
- **sortowanie**.

Filtry są zapamiętane w adresie strony, a długa lista jest stronicowana.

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

Kolejka pokazuje aktywne kursy, które nie maja jeszcze przypisanego
instruktora. Dla każdego kursanta widać kategorię, liczbę dni oczekiwania i
szacowany czas oczekiwania, pozycje w kolejce, preferowanego instruktora,
podsumowanie formalności, status płatności oraz ewentualną aktywną propozycję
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

Z kolejki ogólnej albo z karty kursanta można otworzyć kolejkę konkretnego
**preferowanego instruktora** - listę kursantów, którzy wskazali tego instruktora
i wciąż czekają na przypisanie. Widok korzysta z tych samych zakładek, metryk i
tabeli co kolejka ogólna, a nad tabelą pokazuje, którego instruktora dotyczy.
Metryki nazywają tego instruktora („Czekają na instruktora: …”), a licznika „Z
preferencją” nie ma, bo w tej kolejce zawsze równa się liczbie oczekujących.

## Karta kursanta

Karta kursanta to widok jednego kursu, podzielony na zakładki. U góry zawsze widać
skróconą kartę z podstawowymi danymi: imię i nazwisko, kategoria, status, status
płatności, e-mail, telefon, instruktor i najbliższa jazda. Poniżej otwierają się
zakładki:

- **Podsumowanie** - wartość kursu, postęp, ryzyka i notatki szkoły. Start kursu i najbliższą lekcję podaje karta u góry, więc podsumowanie ich nie powtarza. Zamknięty kurs zaczyna się od bloku „Kurs zamknięty”: powód zamknięcia, data, stan zaświadczenia o ukończeniu (numer i data wydania albo „niewydane”) i zwrotu profilu PKK do starostwa, z przejściem do formalności.
- **Instruktor** - obecne przypisanie, propozycję przypisania, szacowany czas oczekiwania (tylko dla kursanta, który nie ma jeszcze instruktora), historia zmian oraz jedna z dwóch dróg dalej, zależna od tego, co wybrał kursant. Kursant, który oddal wybór szkole, dostaje instruktora przypisaniem. Kursant, który wskazał instruktora, dostaje właśnie jego; przypisanie kogoś innego wymaga jego zgody, czyli propozycji, a gdy szkoła musi zdecydować mimo wszystko (na przykład wybrany instruktor odszedł), podaje powód, który zostaje w historii kursu jako osobne zdarzenie "Przypisano wbrew wyborowi kursanta". Zgoda kursanta na propozycje przypisuje instruktora sama i o żaden powód już nie pyta. Zapis bez zmiany instruktora (sama notatka) nie pyta o powód i nie wysyła kursantowi powiadomienia, a potwierdzenie mówi o tym wprost. Czekająca propozycja stoi zaraz pod przypisaniem, a ryzyko „Propozycja instruktora czeka na decyzję” prowadzi wprost do niej. Przypisanie z panelu, które zmienia instruktora, anuluje czekającą propozycję z wpisem w historii, bo późna zgoda kursanta cofnęłaby nowszą decyzję biura; sama notatka propozycji nie rusza. Przycisk „Zadzwoń do instruktora” nie pokazuje się instruktorowi, który jest przypisany do tego kursanta: backend oznacza to polem `instructor.isViewer`.
- **Jazdy** - podsumowanie jazd, saldo godzin praktyki i jazdy kursu: najpierw te, które jeszcze się nie skończyły, od najbliższej, niżej minione, od najnowszej. Kolejność ustala backend. Jazdę prowadzoną przez osobę oglądającą kartę oznacza plakietka „Twoja jazda” (pole `isOwnLesson`).
- **Formalności** - checklista gotowości, dokumenty, płatności i egzaminy kursanta.
- **Historia** - oś czasu kursu zbudowana ze zdarzeń kursu, płatności, instruktora, dokumentów, jazd i egzaminów.

Każda zakładka pobiera tylko to, co pokazuje: wspólne są dane kursanta i karta u
góry, a na przykład raty, dokumentacja szkolenia i opcje planowania jazd są
pobierane dopiero na zakładce, która ich używa.

Ryzyka są tylko podglądem wyliczonym z danych kursu - nie są osobna lista zadań.
Zamknięty kurs nie przyjmuje nowych jazd, egzaminów ani przypisań, więc nie
dostaje ryzyk, które by je podsuwały („Brak aktywności w jazdach”, „Brak
zaplanowanej pierwszej jazdy”, ryzyk instruktora i egzaminu); zostają tylko
ryzyka dokumentów i płatności.

Okna edycji w obszarze kursantów (zapis kursanta, raty, godziny jazd, dostęp do
teorii, data urodzenia, dokumenty, zajęcia teoretyczne i egzaminy) pytają
„Odrzucić niezapisane zmiany?”, zanim zamkną się ze zmienionymi polami, a ich
przycisk zapisu zostaje u dołu okna. Krótkie formularze na karcie (przypisanie
i propozycja instruktora, zamknięcie kursu) mają zapis tuż pod polami.

## Postęp kursu

Postęp jest pogrupowany na trzy części: **teoria**, **pierwsza pomoc** i
**praktyka**. Każda część pokazuje, ile już zrobiono z wymaganej liczby.

## Checklista gotowości

Na zakładce **Formalności** szkoła prowadzi checkliste gotowości kursanta do
egzaminu. Ręcznie zaznacza spełnione wymagania formalne - m.in. numer i uzyskanie
PKK, badanie lekarskie, zgodę opiekuna, badanie psychologiczne, ukończoną teorię i
teorię zdaną w WORD, pierwsza pomoc oraz, jeśli wymagane, zdane wewnętrzne egzaminy
teoretyczny i praktyczny. Można też dopisać notatkę - to notatka wewnętrzna,
widoczna wyłącznie dla personelu szkoły; kursant jej nie widzi na własnej
karcie formalności (inaczej niż notatka przy dokumencie, która czyta kursant,
patrz `course-documents.md`). Checklista jest jedynym miejscem ręcznych
korekt gotowości; zaktualizowany stan od razu widać na liście kursantów i na
karcie.

Jeśli dwie osoby zapisują checklistę tego samego kursanta niemal jednocześnie
(na przykład w dwóch kartach przeglądarki), zapisuje się tylko pierwsza zmiana.
To samo dotyczy zapisu po tym, jak wynik egzaminu zmienił checklistę w tle.
Druga osoba nie dostaje fałszywego potwierdzenia: widzi komunikat, że ktoś
zapisał zmianę przed nią, a formularz pokazuje już zapisany stan, na którym może
wprowadzić swoją zmianę ponownie.

Edycja checklisty i wgrywanie dokumentów z karty kursanta są dostępne tylko dla
pracowników, którzy mogą zarządzać kursantami.

## Raty i wpłaty

Na zakładce **Formalności** szkoła prowadzi harmonogram rat uzgodniony z
kursantem: kwotę, termin i opis każdej raty. Wpłatę gotówką albo przelewem
odnotowuje biuro osobnym przyciskiem - to **harmonogram, nie bramka płatności**.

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

Karta pokazuje, ile uzgodniono, ile wpłacono i ile zostało. „Uzgodniono” to cena
kursu z zapisu, a nie suma rat, więc po zaliczce 1000 zł przy cenie 4200 zł
zostaje 3200 zł. „Wpłacono” i „Pozostało” liczą się tak samo jak stan płatności
kursu: raty zapłacone, checkout po zwrotach i wpłata sprzed importu. Pod
kwotami karta mówi, ile ceny pokrywają raty („Raty pokrywają 1000 zł z 4200 zł”).
Rata po terminie jest oznaczona, a nad listą pojawia się ostrzeżenie z łączną
zaległością.

**Raty nie przekraczają ceny.** Ratę, która razem z pozostałymi ratami
przekroczyłaby cenę uzgodnioną przy zapisie, backend odrzuca z kwotą nadwyżki
(„Raty przekroczyłyby cenę kursu (4200 zł) o 300 zł.”), także przy podwyższeniu
raty. Pieniądze wpłacone poza ratami (checkout, wpłata sprzed importu) liczą się
do „Wpłacono”, ale limitu rat nie zmniejszają. Obniżenie raty zawsze przechodzi, więc harmonogram
sprzed tej zasady da się zmniejszyć. Cena 0 zł oznacza cenę jeszcze
nieuzgodniona: taki kurs przyjmuje raty bez limitu, a karta nie pokazuje zdania
o pokryciu.

**Zaległość niczego nie blokuje.** Jazdy planuje się dalej, a decyzję o
wstrzymaniu szkolenia podejmuje szkoła. Produkt, który odmawia nauki z powodu
kilkudniowego opóźnienia, psuje relację szkoły z kursantem i niczego nie
poprawia w jej przepływach.

Kurs zamknięty zachowuje historię rat, ale nowych rat się do niego nie dopisuje.

## Nauka teorii w aplikacji

Na zakładce **Formalności** karta **Nauka teorii w aplikacji** pokazuje wyniki
egzaminów próbnych, które kursant rozwiązał w bazie pytań Drively: datę, wynik
punktowy i to, czy próba byłaby zdana.

Podgląd jest **wyłącznie informacyjny**. Rozwiązanie bazy pytań nie jest zdaniem
egzaminu, o którym mówi ustawa, więc nic tutaj nie zaznacza checklisty gotowości
ani nie zbliżając kursanta do zaświadczenia. Formalne pozycje pozostają decyzją
pracownika.

Konto teorii kursanta jest **globalne** - istnieje niezależnie od szkoły.
Dlatego szkoła widzi te dane wyłącznie przez kursanta, którego szkoli: inna
szkoła nie odczyta jego postępów tylko dlatego, że konto istnieje.

## Umowa o szkolenie

Z pakietu zakończenia kursu otwiera się **umowa o szkolenie**: strony, zakres
szkolenia z liczbą godzin, cena i harmonogram rat, obowiązki obu stron oraz
miejsce na dwa podpisy.

Ustawa **nie wymaga** pisemnej umowy - to wartość dla kursanta, nie obowiązek
prawny. Umowa porządkuje to, co szkoła i kursant i tak ustalili.

Warunki płatności biorą się z **ceny kursu i harmonogramu rat**, a kwotę, której
harmonogram nie pokrywa, umowa bierze z tego samego podsumowania rat co karta.
Gdy harmonogram nie pokrywa całej ceny, umowa podaje sumę harmonogramu i osobną
linię z kwotą, która pozostaje do uzgodnienia poza harmonogramem. Gdy szkoła nie
ustaliła rat, umowa podaje samą cenę i o ratach milczy - wymyślenie warunków,
których nikt nie uzgodnił, byłoby gorsze niż ich brak.

Wzór jest **projektem do weryfikacji prawnej** i nosi to wprost w nagłówku.
Produkt nigdzie nie twierdzi, że treść została sprawdzona przez prawnika.

Umowa zawiera też **informacje o przetwarzaniu danych osobowych**. Szkoła nie
prosi kursanta o zgodę, bo nie na zgodzie opiera przetwarzanie: podstawa jest
wykonanie umowy oraz obowiązek prawny - książka ewidencji osób szkolonych i
zgłoszenia do starosty. Zgoda sugerowałaby prawo do wycofania jej i usunięcia
danych, którego przy tej dokumentacji nie ma (art. 17 ust. 3 lit. b RODO).
Dlatego produkt **informuje**, zamiast zbierać zgodę, której i tak nie mógłby
uszanować.

Umowę otwiera pracownik zarządzający kursantami - dokument niesie cenę i warunki
płatności, co nie należy do pracy instruktora.

## Pakiet zakończenia kursu

Na zakładce **Formalności** karta **Pakiet zakończenia kursu** zbiera w jednym
miejscu wszystko, co szkoła wydaje kursantowi na koniec: zaświadczenie o
ukończeniu szkolenia, harmonogram zajęć teoretycznych, kartę przeprowadzonych
zajęć, arkusz egzaminu wewnętrznego i rozliczenie.

Pakiet **niczego nowego nie generuje** - każdy z tych dokumentów już istnieje w
panelu. Brakowało jednego miejsca, do którego biuro zagląda w chwili kończenia
kursu.

Dokument, którego jeszcze nie da się wydać, **mówi dlaczego** zamiast po cichu
znikać: "brak" i "jeszcze niespełnione przesłanki" to dwie różne odpowiedzi.

Każda pozycja ma **własne uprawnienie**. Rozliczenie kursanta widzi wyłącznie
pracownik z dostępem do finansów - kto prowadzi tylko dokumentację jazd, nie
zobaczy, ile kursant zapłacił.

Rozliczenie podaje kwotę, która zostaje do zapłaty za kurs, policzoną tak samo jak
na karcie rat i na liście finansów. Od ceny kursu odejmuje wszystko, co wpłynęło:
opłacone raty (także zaliczkę), płatność online po zwrotach i kwotę wpłaconą przed
importem. Część ceny, której nie rozpisano jeszcze na raty, też jest do zapłaty.

## Zakończenie kursu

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

Zamknięcie jest **jednokierunkowe**. Od tego momentu:

- wpis trafia do książki ewidencji osób szkolonych (wymóg § 17),
- kurs przestaje przyjmować nowe jazdy - próba zaplanowania kończy się jasnym
  komunikatem, a nie „nie znaleziono kursanta". Ten sam komunikat, „Kurs jest
  zamknięty, więc nie można już w nim niczego zmieniać.”, odpowiada na każdą
  zmianę zamkniętego kursu (raty, egzaminu, instruktora, godzin), więc nie
  wspomina o jazdach,
- kurs nie przyjmuje nowego egzaminu, z tym samym komunikatem; egzaminu
  zamkniętego kursu nie da się też zmienić, ocenić ani przenieść na inny kurs,
  a egzaminu innego kursu nie da się przenieść na zamknięty,
- jazdy umówionej przed zamknięciem nie da się już zakończyć ani oznaczyć
  nieobecności: przyciski znikają w webie i w aplikacji, a serwer odrzuca taka
  probe tym samym komunikatem, bo rozliczenie zmieniłoby zapisany wpis,
- wznowienie szkolenia wymaga nowego zapisu kursanta, tak jak w papierowej
  książce ewidencji.

Godziny zapisane przy zamknięciu to **stan na ten dzień**. Późniejsze korekty
liczników nie zmieniają wpisu, który szkoła już wykazała.

Każdy przycisk otwiera własne potwierdzenie, którego tytuł i przycisk nazywają
skutek („Zakończyć szkolenie?”, „Przerwać szkolenie?”), a treść wymienia wpis do
książki ewidencji i koniec przyjmowania jazd. Okno „Zakończyć szkolenie?” wymienia dodatkowo to, czego pakietowi
zakończenia jeszcze brakuje: niewydane zaświadczenie i kwotę do rozliczenia, tymi
samymi zdaniami co pakiet. Kwotę widzi tylko osoba z dostępem do finansów. To
ostrzeżenie, nie blokada: kurs można zakończyć, a zaświadczenie wydać i
rozliczenie domknąć później.

## Zaświadczenie o ukończeniu szkolenia

Na zakładce **Formalności** karta kursanta pokazuje stan zaświadczenia o
ukończeniu szkolenia wraz z trzema przesłankami z ustawy: uczestnictwem w co
najmniej 80% zajęć teoretycznych, odbyciem całości praktyki i zdanym egzaminem
wewnętrznym. Przy każdej przesłance widać, czy jest spełniona, a pod spodem
liczby, z których to wynika.

Zaświadczenie wydaje **kierownik szkoły** - biuro widzi stan, ale nie podpisuje.
Dopóki któraś przesłanka nie jest spełniona, przycisk **Wydaj zaświadczenie**
jest nieaktywny i odsyła czytnik ekranu do listy przesłanek nad nim, zamiast
powtarzać ją pod spodem. Backend sprawdza to samo:
próba wydania z pominięciem panelu kończy się odmową z listą braków i zostawia
ślad w rejestrze, więc późniejsze pytanie „dlaczego kursant tego nie dostał” ma
odpowiedź. Wydane zaświadczenie ma numer kolejny w szkole i roku, datę oraz
osobę wydającą; jednemu kursowi odpowiada jedno zaświadczenie.

Ustawienie szkoły „egzamin wewnętrzny wymagany" dotyczy checklisty gotowości i
nie zwalnia z ustawowego warunku zdanego egzaminu wewnętrznego.

Wydane zaświadczenie można **otworzyć jako wydruk** - ustawa dopuszcza
elektroniczną dokumentację kursu z wyłączeniem zaświadczenia, więc wydruk jest ta
forma, która kursant faktycznie otrzymuje. Dokument nosi numer, datę wydania,
dane szkoły i osoby szkolonej, zakres i przebieg szkolenia oraz miejsce na pieczęć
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

Przed wydaniem **nie ma czego drukować** - trasa wydruku odpowiada "nie
znaleziono". Arkusz wyglądający jak zaświadczenie byłby zaświadczeniem dla
każdego, kto go dostanie.

Układ wydruku jest **robocza wersja z jawną adnotacją**; produkt nigdzie nie
twierdzi, że dokument jest zgodny z urzędowym wzorem.

Wszystkie wydruki kursu otwiera się z „Formalności” (zaświadczenie, umowa,
harmonogram teorii, karta dokumentacji, arkusz egzaminu wewnętrznego), więc
„Wróć do kursanta” na każdym z nich prowadzi na tę zakładkę, a nie na
„Podsumowanie”. Okno „Zmień status” dokumentu kursanta zamyka się po udanym zapisie,
a lista pokazuje nowy status.

## Saldo godzin praktyki

Zakładka **Jazdy** pokazuje saldo godzin praktyki: liczbę godzin wymaganych w
kursie, zrealizowanych, zaplanowanych, odwołanych i pozostałych. Obok pokazuje
aktywne salda dodatkowych godzin jazd doszkalających w tej samej kategorii oraz
osobną metrykę **nieobecności**.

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

Z zakładki **Jazdy** pracownik, który może zarządzać jazdami, otwiera to samo okno
planowania co w module lekcji, ale już zawężone do bieżącego kursu i kategorii, z
instruktorem ustawionym domyślnie na obecnie przypisanego. Instruktorów i pojazdy
tej kategorii zawęża backend (parametr `category` opcji planowania), a karta nie
filtruje ich drugi raz. Przy planowaniu lub
przekładaniu jazdy można ustawić **temat** jazdy oraz miejsce i notatkę o miejscu
startu. Ostatnie i najbliższe jazdy pokazują etykietę tematu, a zakończone jazdy -
notatkę po jeździe.

Listę jazd obsługuje też akcję **Nieobecność** dla zaplanowanej jazdy - zamyka ją
bez zwiększania postępu praktyki, z opcjonalną notatką. Nieobecności widać w
przeszłych jazdach, na zakładce **Jazdy** i jako metrykę w saldzie godzin.

## Dokumenty, egzaminy i płatności

Karta kursanta jest widokiem zbiorczym - pokazuje powiązane dokumenty, egzaminy,
płatności i jazdy, ale nie zastępuje ich właściwych modułów. Wgrać dokument można
z karty w kontekście kursu, natomiast weryfikacja dokumentów, tworzenie i edycja
egzaminów oraz umawianie i zamykanie jazd działa w swoich zakładkach i modułach.
Zmiany tam wprowadzone od razu odświeżają kartę kursanta.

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
