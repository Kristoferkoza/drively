# Egzaminy

> **Moduł działa, z jednym wyjątkiem.** Zdawalność WORD nie jest nigdzie
> pokazywana publicznie, bo profil szkoły i wyszukiwarka są domyślnie
> wyłączone (`PRODUCT.md` §13).

Moduł egzaminów zbiera w jednym miejscu egzaminy związane z kursem: wewnętrzne
egzaminy szkoły jazdy oraz państwowe egzaminy WORD - ich terminy, statusy i
wyniki. Kursant widzi swoje egzaminy przy szczegółach kursu, a szkoła prowadzi je
w panelu pracownika: **Kursanci > Egzaminy**.

Na razie nie ma automatycznej integracji z WORD, dlatego terminy i wyniki
egzaminów państwowych wpisuje się ręcznie.

## Rodzaje egzaminów

Każdy egzamin ma rodzaj i typ:

- **rodzaj** - wewnętrzny (egzamin w szkole jazdy) albo WORD (egzamin państwowy),
- **typ** - teoretyczny albo praktyczny.

## Kto co może zrobić

- **Kursant** - dodaje i aktualizuje własne terminy egzaminów WORD dla swoich
  kursów. Nie zakłada sobie egzaminów wewnętrznych.
  - **Wynik teorii w WORD wpisuje sam kursant**, w webie na zakładce Egzaminy
    trwającego kursu: przy terminie, który już minął, wybiera
    „Zdany” albo „Niezdany”, a potem może wynik poprawić przyciskiem „Zmień na
    zdany” lub „Zmień na niezdany”. „Co teraz?” reaguje na niezdaną teorię tak
    samo jak na każde niezdane podejście.
  - **Wyniku praktyki w WORD kursant nie wpisuje.** Ten wynik liczy się do
    zdawalności szkoły, którą szkoła pokazuje na zewnątrz, i archiwizuje profil
    PKK, więc nie może opierać się na deklaracji kursanta: backend przyjmuje go
    tylko po stronie administratora. Przy takim egzaminie kursant widzi zamiast
    pola zdanie, że wynik wpisuje szkoła, gdy dostanie go z WORD, a „Co teraz?”
    reaguje dopiero na ten wpis. Gdy wynik jest już wpisany, kursant nie zmienia
    też statusu, typu ani terminu tego egzaminu (serwer odmawia kodem
    `state_practical_result_locked`), bo każda z tych zmian wyjęłaby podejście
    ze zdawalności; notatkę może dalej uzupełnić.
- **Szkoła** - pracownicy z uprawnieniami do egzaminów prowadzą egzaminy
  wewnętrzne: ustawiają termin, status i wynik. Egzaminy WORD są w panelu szkoły
  widoczne, ale tylko do podglądu - szkoła ich nie edytuje. Rodzaj egzaminu nie
  zmienia się po utworzeniu, więc biuro nie zamieni egzaminu WORD na wewnętrzny
  (odmowa `internal_only`).

## Poprawa pomyłki przypisania

Jeśli egzamin wewnętrzny trafił do złego kursanta, biuro poprawia to z tego
samego okna edycji, bez proszenia o zmianę w bazie. Zmiana kursanta przenosi
egzamin na wskazaną osobę i wysyła powiadomienie obu stronom: temu, komu
egzamin zabrano, i temu, komu go przypisano - dotąd żadna z tych stron się o
takiej korekcie nie dowiadywała.

Egzaminu, którego arkusz przebiegu podpisał już egzaminator, nie da się w ten
sposób przepisać na innego kursanta: podpis potwierdza tożsamość konkretnej
osoby, więc poprawka po podpisie idzie przez nowe podejście, nie przez zmianę
właściciela.

Lista kursantów w oknie dodawania i edycji egzaminu pokazuje przy każdym
zapisie datę rozpoczęcia kursu („Natalia Kowal · Kat. B · od 03.11.2025"), bo
ta sama osoba bywa zapisana kilka razy na tę samą kategorię i bez tej daty jej
wiersze wyglądają identycznie. Data rozpoczęcia jest jedynym polem zawsze
wypełnionym i zawsze różnym między zapisami tej samej osoby: instruktor bywa
nieprzypisany, a nazwa kursu się powtarza. Granica tego rozróżnienia: dwa
zapisy tej samej osoby założone tego samego dnia (data rozpoczęcia domyślnie
to dzień zapisu) dostają ten sam wiersz, bo nic więcej ich nie różni.

## Terminy i statusy

Egzamin ma zaplanowaną datę i godzinę oraz status:

- **zaplanowany** - termin ustalony, egzamin przed nami,
- **zdany**,
- **niezdany**,
- **odwołany** - z ostrzegawczą plakietką, bo odwołany egzamin wciąż czeka na
  nowy termin.

Termin jest wymagany: ani egzamin wewnętrzny, ani termin WORD kursanta nie
zapisze się bez daty i godziny, także przy edycji wpisu zapisanego kiedyś bez
terminu. Poza tym termin podlega dwóm regułom, wspólnym dla egzaminu
wewnętrznego i terminu WORD wpisywanego przez kursanta:

- **nie wcześniej niż start kursu** - data egzaminu nie może wypaść przed
  dniem rozpoczęcia kursu, do którego należy,
- **bez kolizji** - dany kursant nie może mieć dwóch egzaminów na dokładnie tę
  samą datę i godzinę; odwołany egzamin zwalnia swój termin.

Obie reguły sprawdza zapis terminu, więc próba dodania albo edycji egzaminu z
takim błędem kończy się odmową, zanim wpis trafi na listę.

Wynik egzaminu wewnętrznego (zdany albo niezdany, punkty, wynik praktyki) i
wynik teorii w WORD zapisują się dopiero po terminie: dopóki termin jest w
przyszłości, zapis z wynikiem kończy się odmową serwera, także przez API, a sam
termin bez wyniku zapisuje się normalnie. Egzamin w odpowiedzi mówi, czy wynik
można już wpisać (termin minął i egzamin nie jest odwołany), i formularz wyniku
pokazuje się tylko wtedy. Odwołanego egzaminu WORD kursant nie zmienia wcale:
serwer odmawia każdej jego zmiany, także z wynikiem, a egzamin zdawany w innym
dniu kursant dodaje jako nowy termin.

Jeśli dwie osoby edytują ten sam egzamin niemal jednocześnie (na przykład dwóch
pracowników biura wpisuje wynik tego samego sprawdzianu), zapisuje się tylko
pierwsza zmiana. Druga osoba nie dostaje fałszywego potwierdzenia własnego
zapisu: widzi komunikat, że ktoś inny już zmienił ten egzamin, wraz z jego
aktualnym stanem, i musi otworzyć formularz ponownie, żeby wprowadzić swoją
zmianę na tym stanie.

## Wyniki

Wynik zależy od typu egzaminu:

- **teoria** - liczba punktów (na 74); egzamin wewnętrzny jest zdany od 68 pkt,
  jak państwowy, więc wynik sprzeczny z punktami (zdany z 10 pkt, niezdany z 74) zapis odrzuca,
- **praktyka** - zdany albo niezdany, można dodać notatkę lub powód,
- egzamin bez wyniku pokazuje myślnik.

Zdanie egzaminu przesuwa kurs do przodu: zdany wewnętrzny egzamin teoretyczny lub
praktyczny oraz zdana teoria WORD oznaczają dany etap kursu jako zaliczony. Liczy
się każde podejście - późniejszy niezdany albo anulowany termin nie kasuje
wcześniej zdanego egzaminu.

## Powiadomienia

Gdy zmieni się termin lub wynik egzaminu, kursant dostaje powiadomienie w
aplikacji z linkiem do szczegółów kursu. Na razie są to powiadomienia o zmianie,
a nie przypomnienia wysyłane przed terminem egzaminu. Treść powiadomienia
zawiera datę egzaminu, jeśli jest ustawiona, a przy wyniku egzaminu
teoretycznego także liczbę zdobytych punktów - dwa różne egzaminy tego samego
kursanta dają więc różne, rozpoznawalne wiadomości.

## Widok w panelu szkoły

Nad listą egzaminów szkoła widzi liczniki: egzaminy zaplanowane, zdane, niezdane
oraz **do potwierdzenia**, czyli zaplanowane, których termin już minął, a wyniku
jeszcze nie ma. Lista domyślnie zaczyna od tego, czym biuro się zajmuje:
najpierw zaplanowane od najbliższego terminu (te do potwierdzenia są na samej
górze), potem wyniki od najnowszych. Listę można filtrować i sortować:

- **szukaj** kursanta,
- **kategoria** prawa jazdy,
- **rodzaj** (wewnętrzny albo WORD),
- **typ** (teoria albo praktyka),
- **status** (zaplanowany, zdany, niezdany, anulowany),
- **zakres dat** terminu,
- **sortowanie**: „Najpierw zaplanowane” (domyślne), termin rosnąco albo
  malejąco, albo kursant A-Z.

Każdy egzamin jest powiązany z konkretnym kursem kursanta, więc przy egzaminie
widać imię i nazwisko kursanta, kurs i kategorię prawa jazdy.

Okno „Dodaj egzamin wewnętrzny” otwarte z listy zaczyna z pustym polem
„Kursant”: wynik egzaminu trafia do arkusza i książki ewidencji, więc kursanta
wybiera osoba, a nie kolejność listy. Zapis bez niego pokazuje „Wybierz
kursanta.”.

## Zdawalnosc

Zdawalnosc szkoły to procent zdanych praktycznych egzaminów WORD. Pokazujemy go
publicznie na profilu i w wyszukiwarce szkół. Publicznie widać tylko sam procent -
nigdy pojedynczych podejść konkretnych kursantów.

## Arkusz przebiegu egzaminu wewnętrznego

Egzamin wewnętrzny ma własny dokument: **arkusz przebiegu**. Zbiera zakres
egzaminu, przebieg i uwagi, wynik oraz egzaminatora, a na końcu miejsce na
podpis egzaminatora wraz z datą złożenia podpisu. Podpisu osoby szkolonej arkusz
nie ma. Nad linią podpisu zostają 3 cm wolnego papieru, a nazwisko stoi pod
linią. Linia wzoru na arkuszu mówi „układ roboczy v2”: to nadal układ roboczy,
który czeka na potwierdzenie praktyków OSK. Podpis
elektroniczny drukuje się z datą, a jego brak („Brak podpisu elektronicznego”)
widać tylko na ekranie. Wiersz „Wynik” przed wpisaniem wyniku mówi „jeszcze
brak”, a nie status egzaminu, a przy odwołanym egzaminie „brak, egzamin
odwołany”.

Podpis egzaminatora ma swoje warunki:

- arkusz podpisuje się **po zapisaniu wyniku** - podpis pod pustym wynikiem
  niczego nie potwierdza,
- arkusz podpisuje **przypisany egzaminator** - dopóki egzamin nie ma
  egzaminatora, backend odmawia podpisu, a strona arkusza zamiast przycisku
  prosi o przypisanie go w edycji egzaminu,
- podpisu nie składa się dwa razy.

Arkusz dotyczy wyłącznie egzaminów wewnętrznych; egzamin państwowy dokumentuje
WORD. Stronę można wydrukować lub zapisać jako PDF - w wydruku znikają przyciski.

**Dostęp do arkusza.** Przy każdym egzaminie wewnętrznym na liście **Kursanci >
Egzaminy** jest przycisk „Arkusz”, który otwiera dokument tego egzaminu; dostęp
do samego podglądu ma każdy, kto widzi listę egzaminów.

**Egzaminator i zakres.** Pracownik z uprawnieniem do zarządzania egzaminami
uzupełnia egzaminatora i zakres w tym samym oknie edycji egzaminu, w którym
ustawia termin, status i wynik. Egzaminator jest wymagany: egzamin wewnętrzny
bez niego nie zapisze się ani przy dodaniu, ani przy edycji, a zakres pozostaje
opcjonalny. Egzaminatora wybiera się z listy aktywnych
pracowników szkoły uprawnionych do zarządzania egzaminami - arkusz nie nazywa
osoby, która tego uprawnienia nie ma. Po podpisaniu arkusza przez egzaminatora
nie da się już zmienić egzaminatora, zakresu, terminu ani notatki z wyniku,
podobnie jak wyniku i kursanta, bo arkusz drukuje je wszystkie nad podpisem.
Ponowny zapis niezmienionego formularza przechodzi: termin porównuje się z
dokładnością do minuty, a notatkę po przycięciu spacji.

**Podpisanie arkusza.** Na stronie arkusza pracownik z uprawnieniem do
zarządzania egzaminami podpisuje go przyciskiem „Podpisz jako egzaminator”
(dostępnym dopiero po zapisaniu wyniku). Akcja potwierdza obecność egzaminatora,
a elektroniczny podpis nie zastępuje własnoręcznego złożonego poza panelem.
Backend przyjmuje tylko podpis egzaminatora: żądanie podpisu kursanta kończy się
odmową i niczego nie podpisuje.

## Egzaminy w aplikacji mobilnej

### Kursant sam podaje termin WORD

Termin egzaminu państwowego wydaje ośrodek, a szkoła musi go tylko znać. Do tej
pory kursant na telefonie mógł go wyłącznie przeczytać, więc przekazanie nowej
daty oznaczało telefon do biura.

Na telefonie kursant **dodaje i zmienia własny termin WORD**: typ (teoria albo
praktyka), datę, godzinę i opcjonalną notatkę, na przykład który to ośrodek.

Godzina jest wymagana razem z datą, a nie domyślana na północ. Termin w WORD ma
zawsze godzinę, a ciche 00:00 ustawiłoby przypomnienie w środku nocy przed
egzaminem w południe.

**Na telefonie wyniku egzaminu państwowego kursant nie wpisuje** (wynik teorii
wpisuje w webie, opis wyżej). Praktyczny wynik WORD uzupełnia się tylko po
stronie administratora, a egzamin wewnętrzny to ocena szkoły. Formularz mówi to
wprost i nigdy nie wysyła tych pól.

**Zmienić można tylko termin zaplanowany.** Egzamin zakończony ma wynik
przypisany do daty, w której się odbył, a wewnętrznego kursant nie rusza, więc
przy tych kartach przycisku nie ma.

Edycja używa tego samego formularza co dodanie. „Przenieśli mnie na 20." to to
samo zdanie co „mam termin", więc drugi formularz byłby pierwszym z innymi
etykietami.

### Zakres instruktora

Uprawnienie do podglądu egzaminów jest w presecie instruktora, a wiersz egzaminu
niesie nazwisko kursanta i kategorię. Lista egzaminów idzie więc za tym samym
zakresem co lista kursantów: **instruktor widzi egzaminy wyłącznie swoich
kursantów**. Liczniki nad listą liczą się z tego samego zapytania, bo lista
zawężona z ogólnoszkolnymi licznikami byłaby wyciekiem wyglądającym jak błąd
zaokrąglenia.

**Zdawalność zostaje ogólnoszkolna.** Ten wskaźnik publikuje starosta i produkt
pokazuje go w wyszukiwarce publicznej, więc zawężanie go per czytelnik
sprawiłoby, że panel szkoły kłóci się z jej własną wizytówką. Pojedyncze
podejścia, każde z nazwiskiem, idą za zakresem. Wpis i edycja terminów oraz
statusów WORD, a także pełny widok szkoły, wymagają uprawnienia do zarządzania
egzaminami (`EGZ-01`, decyzja 2026-07-16).
