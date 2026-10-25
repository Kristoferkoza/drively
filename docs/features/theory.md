# Nauka teorii

> **Moduł działa, jeden wyjątek do 2027.** Kupno dostępu w Cenniku jest
> zgaszone razem z checkoutem (`PRODUCT.md` §13). Do końca 2026 czasowy dostęp
> do teorii nadaje biuro szkoły, co buduje wiersz `PANEL-04`. Sama nauka,
> egzaminy próbne i praca nad błędami działają bez zmian.

Nauka teorii pozwala kursantowi przygotować się do egzaminu teoretycznego:
uczyć się według kategorii, rozwiązywać egzaminy próbne na czas, robić szybkie
powtórki i pracować nad własnymi błędami. Znajdziesz ją w panelu po zalogowaniu,
jako **Teoria**.

Pulpit teorii to punkt startowy - pokazuje Twój postęp, szybkie tryby nauki,
kategorie i historię egzaminów. Konkretne ćwiczenia otwierasz z pulpitu.

## Wybór kategorii prawa jazdy

Cała nauka jest przypisana do wybranej kategorii prawa jazdy (domyślnie **B**).
Kategorię wybierasz na pulpicie teorii - i tam wracasz, żeby ją zmienić, bo
przełączanie kategorii w trakcie ćwiczenia zmieniałoby bank pytań. Każda
kategoria ma osobny postęp, osobne błędy i osobną historię egzaminów, więc nauka
do kilku kategorii się nie miesza.

## Twój postęp

Postęp liczy tylko pytania rozwiązane **poprawnie**, a nie samo udzielenie
odpowiedzi. Jeśli ostatnia odpowiedź na dane pytanie była błędna, pytanie
przestaje się liczyć jako opanowane - dlatego warto wracać do błędów. Na pulpicie
widzisz procent postępu dla wybranej kategorii.

Karta postępu objaśnia obie liczby jednym zdaniem. Pod „Skuteczność”: to
odsetek rozwiązanych pytań, na które ostatnia odpowiedź jest dobra. Pod „Jeszcze
N do mistrzostwa”: mistrzostwo to dobra ostatnia odpowiedź na każde pytanie, a
egzamin zdaje się od 68 z 74 pkt (próg z `theoryExamFacts`). Pulpit nie ma linii
„Następny krok”: start nauki zostaje neutralny.

## Nauka według kategorii

Materiał teorii jest podzielony na kategorie nauki (np. przepisy ruchu, obsługa
pojazdu) - bardziej szczegółowe niż jeden wspólny zestaw. Wybierasz kategorię i
ćwiczysz jej pytania po kolei, od razu z informacją zwrotną po każdej odpowiedzi.
Kolejka pytań zmienia się w miarę odpowiadania, więc skupiasz się na tym, czego
jeszcze nie umiesz. Gdy w kategorii nie zostało nic do zaliczenia, główny
przycisk „Następna: <kategoria>” otwiera nieukończoną kategorię z najniższym
postępem (przy remisie pierwszą w katalogu); gdy wszystkie są ukończone, zostaje
„Wróć do teorii”.

Ekran nauki zaczyna się od pytania, tak samo w kategorii, w szybkiej powtórce i w
pracy nad błędami. Nad pytaniem są tylko plakietki (numer, zakres, punkty) i
temat zwykłym tekstem („Temat: …”), bo temat tylko informuje i nie może wyglądać
jak przycisk, a tytuł strony nazywa już tryb albo kategorię; zdjęcie albo nagranie ma
proporcje 16:9, „Tak” i „Nie” stoją obok siebie, a opis trybu jest pod
przyciskiem. Na telefonie 390x844 pytanie podstawowe z odpowiedziami i
przyciskiem mieści się na pierwszym ekranie. Sprawdzenie bez wybranej odpowiedzi
pokazuje „Wybierz odpowiedź przed sprawdzeniem pytania.” pod odpowiedziami, w
miejscu zarezerwowanym na ten komunikat, więc przycisk się nie przesuwa, a fokus
przechodzi na pierwszą odpowiedź.

## Skąd bierze się pełny dostęp

Pełny dostęp do teorii można mieć na dwa sposoby, a do 2027 realny jest tylko
drugi, bo płatności w Drively są wyłączone.

Pierwszy to zakup w Drively: dostęp trwa tyle, ile wykupiony plan. Cennik i
ekran wyniku płatności są schowane za flagą `marketplace`, więc w pilocie tych
adresów po prostu nie ma i żaden przycisk do nich nie prowadzi.

Drugi to **otwarcie dostępu przez szkołę**. Biuro robi to z karty kursanta,
przyciskiem „Otwórz dostęp do teorii", podając datę końca i powód. To jest
ścieżka dla kursanta, który zapłacił szkole poza systemem: szkoła sprzedała kurs
z teorią, więc szkoła otwiera teorię. Przycisk stoi w rzędzie akcji pod
podsumowaniem karty, z obrysem jak inne akcje drugorzędne, bo to wyjątek dla
części kursantów, a nie główna praca na karcie.

Dostęp od szkoły jest **zawsze na czas** i zawsze ma zapisany powód oraz osobę,
która go nadała. Dostęp bez końca byłby abonamentem, za który nikt się nie
umówił płacić, a dostęp bez powodu to wpis, którego rok później nikt nie umie
ocenić. Data końca jest najwcześniej dzisiejsza (dostęp trwa do końca wybranego
dnia) i najpóźniej za rok: dzień z przeszłości pole daty oznacza od razu jako
błędny, a serwer odrzuca koniec nie późniejszy niż teraz z kodem
`access_end_in_past`. Zajęcia teoretyczne, w przeciwieństwie do dostępu, można
wpisać z datą wsteczną. Kursant widzi datę końca u siebie, na karcie dostępu w
module teorii.
Powodu, notatki ani e-maila osoby, która nadała dostęp, kursant nie widzi w
aplikacji: to wpis dla szkoły i operatora. Powód trafia natomiast do kopii danych
konta (art. 15 RODO, sekcja `dostepy`) razem z referencją, bo notatka o osobie
bywa jej daną osobową. Dlatego okno nadania mówi pod polem „Powód”, że kursant go
zobaczy, a w polu nie powinno być nic, czego szkoła nie powiedziałaby mu wprost.
Kopia nie zawiera, kto nadał dostęp, ani metadanych nadania: to dane osoby
trzeciej (art. 15 ust. 4). Ten zakres czeka na potwierdzenie prawnika przy
przeglądzie umowy powierzenia.

Najdalsza data, jaką biuro może wskazać, to **rok od dziś**. Jedno naciśnięcie
klawisza robi z 2027 roku 2207, a stu lat darmowej teorii nic dalej by nie
podważyło. Kurs dłuższy niż rok wymaga otwarcia dostępu po raz drugi.

Nadanie nie skraca ani nie kasuje dostępu z innych źródeł: liczy się
najdalsza data spośród wszystkich uprawnień kursanta.

Szkoła ma dla kursanta **jedno nadanie naraz**. Karta kursanta pokazuje, do
kiedy trwa dostęp otwarty przez szkołę, a przycisk nazywa się wtedy „Zmień
termin dostępu do teorii": kolejne nadanie ustawia nową datę końca tego samego
wpisu, zamiast dokładać drugi.

**Szkoła cofa to, co sama otworzyła.** Z tej samej karty kursanta, przyciskiem
„Cofnij dostęp do teorii" i po potwierdzeniu. Cofnięcie dotyczy wyłącznie nadań
tej szkoły: dostęp kupiony przez kursanta albo pochodzący z promocji zostaje
nietknięty, nawet jeśli to ten sam rodzaj dostępu. Gdy szkoła nie ma nic
otwartego dla tego kursanta, panel mówi to wprost, zamiast udawać, że coś
cofnął.

Skrócenie dostępu to cofnięcie i otwarcie go na nowo z bliższą datą. Osobnej
edycji daty nie ma, bo nadania nie zmienia się po fakcie: wiersz zostaje w
bazie jako ślad tego, co szkoła otworzyła i kiedy to cofnęła.

## Egzamin próbny

Egzamin próbny odwzorowuje prawdziwy egzamin teoretyczny i jest **na czas** - z
odliczaniem dla poszczególnego pytania oraz dla całego podejścia, podzielonego na
etapy. Gdy czas na pytanie albo na cały egzamin się skończy, odpowiedź zostaje
zamknięta automatycznie i przechodzisz dalej. Po zakończeniu widzisz wynik, a
każde podejście trafia do historii egzaminów.

Pytanie podstawowe ma, jak na egzaminie państwowym, **20 s na zapoznanie się z
treścią i 15 s na odpowiedź**; odpowiedzi odblokowują się dopiero po fazie
czytania. Pytanie specjalistyczne ma 50 s w jednym ciągu, a cały egzamin 25 minut.

Nad pytaniem stoją numer pytania, punkty i zakres, dwa zegary (cały egzamin i
bieżąca faza: zapoznanie, odpowiedź albo „czas minął”) i jedno zdanie o tym, co
można teraz zrobić. Na telefonie pytanie z odpowiedziami mieści się nad paskiem z
przyciskami „Wyczyść wybór” i „Dalej”, które stoją obok siebie.

Czas liczy serwer, więc biegnie także wtedy, gdy strona albo aplikacja jest
zamknięta, a po powrocie egzamin wraca w tym samym miejscu. Odpowiedź, która przez
brak połączenia nie dotarła do serwera, nie przepada po cichu: ekran mówi, że się
nie zapisała, i zostawia zaznaczenie do ponowienia. Pytanie, którego czas minął,
zanim połączenie wróciło, liczy się jako bez odpowiedzi.

Gdy podejście trwa, pulpit teorii i strona główna („Start”) pokazują w miejscu
startu przycisk „Wznów egzamin (pytanie N z 32, zostało mm:ss)”. Przycisk niesie
podejście w adresie, więc wraca do tego samego pytania także na innym urządzeniu
albo w przeglądarce, która go nie zapamiętała; czas jest stanem z chwili
wczytania strony. Zasada startu się nie zmienia: trwające darmowe podejście
nadal wykorzystuje dzienny limit, a przełącznika trybu przy wznowieniu nie ma,
bo tryb ustala się przy rozpoczęciu.

W aplikacji mobilnej ta sama etykieta zastępuje opis wiersza **Egzamin próbny**
na pulpicie teorii (licznik darmowych podejść wtedy znika, bo wznowienie niczego
nie zaczyna) i staje na górze listy „Co teraz” na Starcie, także u kogoś, kto
nie ma jeszcze kursu: czas egzaminu kończy się szybciej niż cokolwiek innego na
tej liście. Dotknięcie niesie podejście w adresie (`podejscie`), więc telefon,
który go nie zapamiętał, wraca do tego samego pytania i od tej chwili pamięta
je sam.

### Tryb przyspieszony

Przy przycisku startu jest przełącznik **Tryb przyspieszony**. Włączony usuwa
fazę czytania pytania podstawowego: odpowiedź można zaznaczyć od razu, a czas na
pytanie jest ten sam, **35 s** w jednym ciągu (suma 20 i 15). Pytanie
specjalistyczne i cały egzamin się nie zmieniają, a wynik liczy się tak samo.
Tryb jest dla kogoś, kto robi kilka egzaminów z rzędu i nie chce za każdym razem
czekać na odblokowanie odpowiedzi; nie odwzorowuje fazy czytania z prawdziwego
egzaminu.

- **Kto może:** tylko osoba z pełnym dostępem do teorii. Gość i darmowy egzamin
  dzienny go nie mają: przełącznik jest wtedy wyłączony, a wyjaśnienie pod
  przyciskiem „i” mówi, skąd wziąć dostęp. Serwer odrzuca próbę rozpoczęcia
  takiego egzaminu bez dostępu, zamiast po cichu uruchomić zwykły.
- **Na stałe dla podejścia:** tryb ustala się przy rozpoczęciu i nie zmienia się
  w trakcie, także po wznowieniu przerwanego egzaminu. Gdy przełącznik zmienił się
  od tamtej pory, ekran egzaminu w przeglądarce mówi, w jakim trybie wznowiono
  podejście i że wybór zadziała w następnym.
- **Zapamiętany na urządzeniu:** wybór zostaje na tym komputerze albo telefonie,
  domyślnie wyłączony.
- Działa też w egzaminie bez internetu na telefonie, a historia i wynik mówią,
  że podejście było w trybie przyspieszonym.

## Szybka powtórka

Szybka powtórka to krótki, dopasowany zestaw do przypomnienia materiału. Działa
jak mały egzamin bez czasu: odpowiadasz na **5 pytań** po kolei, a wynik i
przegląd odpowiedzi widzisz dopiero po ostatnim pytaniu. Wynik nazywa tryb
„Szybka powtórka”, a nie egzaminem. Gdy któraś odpowiedź była błędna, pod wynikiem
stoi przycisk **Popraw błędy**, który otwiera pracę nad błędami. W aplikacji
przycisku nie ma przy nauce bez internetu: takie odpowiedzi czekają na telefonie
i nie trafiły jeszcze na listę błędów.

## Praca nad błędami

W pracy nad błędami ćwiczysz pytania, na które wcześniej odpowiedziałeś błędnie.
Przechodzisz je po kolei, z informacją zwrotną, aż je poprawisz. Poprawne
rozwiązanie takiego pytania sprawia, że znów liczy się ono do postępu.
Pod przyciskiem odpowiedzi nie ma linku do egzaminu próbnego: wejście na egzamin
od razu uruchamia czas, więc start jest na pulpicie teorii i w pustym stanie
quizu.

Nagłówek „Quiz z błędów (N)" liczy pytania, które zostały w quizie: po poprawnej
odpowiedzi maleje razem z licznikiem pytania, bez odświeżania strony. Quiz bierze
najwyżej **50** najnowszych błędów; gdy jest ich więcej, nagłówek mówi to wprost,
np. „Quiz z błędów (50 z 51)”, a pełną liczbę bierze z podsumowania teorii. W
aplikacji ten sam licznik stoi przy „Pozostało” („50 z 51”). Po
przejściu zestawu kolejne błędy pojawią się przy następnym wejściu.

## Nauka bez internetu (telefon)

W aplikacji na telefon możesz pobrać bazę pytań na urządzenie i uczyć się bez
zasięgu: w metrze, w pociągu albo na wyczerpanym pakiecie danych. Znajdziesz to
w zakładce **Teoria**, pozycja **Nauka bez internetu**.

Wybierasz, co pobrać. Same pytania i odpowiedzi są zawsze w komplecie, bo bez nich
nie ma czego się uczyć. Zdjęcia i filmy są osobnymi pozycjami do zaznaczenia, a
przy każdej widzisz, ile pytań udostępnia i ile miejsca zajmie. Ekran porównuje
sumę z wolnym miejscem na telefonie, zanim cokolwiek zacznie się pobierać.

**Pytanie, którego materiału nie pobrałeś, nie pojawi się w nauce offline.**
Odpowiadanie na pytanie o sytuację na drodze bez zobaczenia tej sytuacji to
zgadywanie, więc aplikacja nie udaje, że takie pytanie jest dostępne. Filmy są
największą częścią pobrania i domyślnie nie są zaznaczone; jeśli je wybierzesz,
aplikacja przypomni, żeby zrobić to przez Wi-Fi.

Pobieranie można wstrzymać i wznowić. Materiały idą plik po pliku, więc przerwane
pobieranie zachowuje to, co już zeszło, i nie zaczyna od zera.

**Pobrana baza pilnuje własnej aktualności.** Przy każdym połączeniu z internetem
pytania wycofane przez ministerstwo znikają z telefonu, jeszcze zanim zdecydujesz
o pobraniu czegokolwiek innego. Znikają też z Twojej listy błędów: nie ma sensu
poprawiać pytania, którego nikt już nie zada. Nowe i zmienione pytania dochodzą,
gdy pobierzesz aktualizację.

Gdy jest nowsze wydanie katalogu, ekran mówi które, z jakiej daty i **ile pytań
się różni** od tego, co masz. Jeśli zmienił się tylko numer wydania, a treść
pytań nie, dowiesz się i tego, żeby nie wydawać pakietu danych na aktualizację,
która niczego nie zmienia. Aktualizacja wymienia całą treść pytań, ale zdjęcia i
filmy pobiera wyłącznie te, których nie masz.

Nauka bez internetu działa tak długo, jak Twój opłacony dostęp do teorii, a datę
widzisz na tym samym ekranie. Po wygaśnięciu pobrane pliki zostają jeszcze przez
jakiś czas, żeby odnowienie subskrypcji nie oznaczało pobierania wszystkiego od
nowa. Bazę możesz usunąć w każdej chwili jednym przyciskiem.

### Jak wygląda nauka bez zasięgu

Nie trzeba niczego przełączać. Gdy aplikacja nie może połączyć się z serwerem, a
masz pobraną bazę, zakładka **Teoria** sama pokazuje, z czego możesz korzystać:
wersję katalogu, datę pobrania i dwie pozycje, które paczka obsługuje sama.

- **Egzamin próbny** losuje się na telefonie, według tego samego schematu i tych
  samych limitów czasu co egzamin online. Wynik widzisz od razu, razem z
  przeglądem pytań i poprawnymi odpowiedziami. Rozpoczęty egzamin przeżywa
  zamknięcie aplikacji: wracasz do tego samego pytania, a czas biegnie dalej.
- **Szybka powtórka** bierze pytania z pobranej bazy i od razu mówi, czy
  odpowiedź była dobra.

**Nic z tego nie przepada.** Odpowiedzi i wyniki czekają na telefonie i idą na
serwer przy pierwszym połączeniu, same, bez szukania przycisku. Do tego czasu
ekran pokazuje, ile pozycji czeka. Wynik egzaminu widoczny offline jest
podglądem: do historii trafia przeliczenie serwera, bo to serwer, a nie telefon,
jest źródłem prawdy o Twoich wynikach.
Telefon liczy czas pytania i próg zaliczenia tak samo jak serwer: obie strony
czytają te same wektory testowe (`apps/backend/tests/theory/exam_parity_vectors.json`),
więc zmiana reguły po jednej stronie wywraca testy drugiej.

Wysłanie tej samej rzeczy dwa razy niczego nie dubluje, więc zerwane połączenie w
połowie wysyłki nie zostawia dwóch egzaminów w historii.

**Twoje błędy** i **nauka z kategorii** wymagają połączenia, bo opierają się na
Twoich wynikach, których nie ma w paczce.

Jeśli pobrałeś samą warstwę tekstową, egzamin próbny może się nie ułożyć.
Pytania sytuacyjne za trzy punkty to właśnie te ze zdjęciem albo filmem, a
pytanie bez pobranego materiału nie jest offline oferowane. Aplikacja powie o tym
wprost i odeśle po dobranie zdjęć i filmów.

## Skąd biorą się pytania

Pytania pochodzą z urzędowego katalogu Ministerstwa Infrastruktury, tego samego,
z którego korzysta egzamin państwowy. Katalog ma swoją wersję (na przykład
lipiec 2026) i zmienia się zwykle raz albo dwa razy w roku, po zmianach w
przepisach ruchu drogowego. Osobno zdarza się, że komisja ministerialna wycofuje
pojedyncze pytanie od razu, poza tym rytmem.

Kiedy pytanie zostaje wycofane, przestaje się pojawiać w nauce, w powtórkach i w
egzaminach próbnych, i znika też z Twojej listy błędów. Nie uczysz się z treści,
o którą już nikt nie zapyta.

## Pytania i informacja zwrotna

Pytania mogą zawierać zdjęcia lub filmy (pytania sytuacyjne) - ten sam materiał
widzisz we wszystkich trybach nauki. Po odpowiedzi (w trybach poza egzaminem na
czas) od razu widzisz, czy była poprawna, która odpowiedź była właściwa oraz -
jeśli jest - krótkie wyjaśnienie.

## Historia egzaminów

Na pulpicie widzisz **3 ostatnie** podejścia do egzaminu próbnego, każde z
wynikiem i datą. Pozycja **Historia egzaminów** otwiera pełny zapis dla wybranej
kategorii, także wtedy, gdy masz za sobą dopiero jedno podejście.

Nagłówek historii mówi, ile podejść zaliczyłeś (na przykład „Zdane 2 z 5"), a
każdy wiersz niesie cały zapis jednego podejścia: wynik, próg zaliczenia, liczbę
poprawnych odpowiedzi i czas, obok daty rozpoczęcia.

Próg podawany jest **przy każdym podejściu osobno**, bo nie zawsze jest taki sam.
Egzamin rozwiązany bez internetu oceniamy według pytań, które faktycznie się w
nim znalazły: jeśli w międzyczasie ministerstwo wycofało pytanie, podejście ma
mniejszą pulę punktów i proporcjonalnie niższy próg.

Werdykt i zegar to dwie różne rzeczy. **Zdany** albo **niezdany** wynika z
porównania wyniku z progiem tego podejścia, a **czas minął** mówi tylko tyle, że
skończył się czas na cały egzamin. Podejście, w którym czas minął, może więc być
zdane, i wtedy wiersz mówi jedno i drugie.

Kiedy nie masz jeszcze żadnego podejścia, ekran proponuje rozpoczęcie egzaminu
próbnego, zamiast zostawiać pustą listę.

## Dostęp, plany i Premium

Część trybów jest darmowa, część wymaga aktywnego dostępu:

- **za darmo** - jeden egzamin próbny dziennie; liczy się rozpoczęcie, więc
  egzamin przerwany w połowie też zużywa dzisiejsze podejście (tak samo dla
  gościa i dla zalogowanego bez dostępu). Do limitu liczą się tylko egzaminy
  rozpoczęte bez dostępu: komu dostęp wygasł w ciągu dnia, ten nadal ma
  dzisiejsze darmowe podejście, nawet jeśli rano zrobił egzamin w okresie
  płatnym,
- **z dostępem do teorii lub Premium** - nauka według kategorii, szybka
  powtórka, praca nad błędami oraz dodatkowe podejścia do egzaminu próbnego.

Na pulpicie widzisz swój aktualny dostęp i ile darmowych podejść zostało dziś do
wykorzystania. Każdy przycisk startu egzaminu (karta egzaminu próbnego, pusta
historia podejść, pusta lista błędów) pyta backend o to samo: po wyczerpaniu
dziennego limitu wszystkie mówią „Limit na dziś wykorzystany" zamiast prowadzić
do egzaminu, który i tak by się nie zaczął. Subskrypcję teorii oraz Drively Premium wybiera się i opłaca w
**Cenniku**, bo nauka teorii nie ma własnego checkoutu.

W pilocie cennik jest wyłączony razem z resztą marketplace'u, więc karta dostępu
nie proponuje zakupu, tylko mówi wprost, że pełny dostęp otwiera szkoła jazdy ze
swojego panelu. To samo mówią nagłówek karty i zablokowana sekcja kategorii,
zamiast odsyłać do cennika albo planów. Publiczny egzamin próbny prowadzi wtedy
rejestrację do modułu teorii, a nie do cennika.

Strony publiczne (strona główna i egzamin teoretyczny) obiecują o koncie jedno:
**„Konto zapisuje Twoje wyniki, pełną naukę teorii otwiera Twoja szkoła.”**
Zdanie stoi w jednej stałej (`ACCOUNT_PROMISE` w `lib/theory-exam-facts.ts`) i
nie mówi ani o „bezpłatnym dostępie do teorii”, ani o „pełnej bazie pytań” za
samo założenie konta. Rejestracja ma to samo zdanie w podtytule, a ekran
wyczerpanego limitu gościa obok przycisku „Załóż konto”.

O pytaniach strony publiczne mówią dwa zdania z tego samego pliku: skąd
pochodzą (`QUESTION_SOURCE`, urzędowy katalog Ministerstwa Infrastruktury) i
jaki format ma test (`EXAM_FORMAT`: 32 pytania, 25 minut, punktacja jak na
egzaminie). Nie piszą, że baza jest „aktualizowana” ani że test jest
„identyczny” z egzaminem, bo bez daty wydania i bez kontroli egzaminatora to
obietnica bez dowodu. Strony publiczne, logowanie i rejestracja nie obiecują
też synchronizacji kalendarzy, egzaminu jako „formalności” ani statystyk o
„większości kursantów”; pilnuje tego test `account-promise.test.ts`.

Wejście na `/egzamin-teoretyczny/start` od razu zakłada sesję gościa i zużywa
dzisiejsze podejście, więc oba przyciski „Rozpocznij darmowy egzamin” mają nad
sobą zasady: jeden pełny egzamin próbny dziennie, 32 pytania w 25 minut,
przerwany egzamin też zużywa podejście (`GUEST_EXAM_RULES` w tym samym pliku).
Ekran wyczerpanego limitu gościa mówi, kiedy wrócić: „Kolejne darmowe podejście
możesz zacząć jutro od 00:00.”, bo backend liczy podejścia według dnia
kalendarzowego w strefie Europe/Warsaw.
