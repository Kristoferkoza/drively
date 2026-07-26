# Egzaminy

Modul egzaminow zbiera w jednym miejscu egzaminy zwiazane z kursem: wewnetrzne
egzaminy szkoly jazdy oraz panstwowe egzaminy WORD - ich terminy, statusy i
wyniki. Kursant widzi swoje egzaminy przy szczegolach kursu, a szkola prowadzi je
w panelu pracownika: **Kursanci > Egzaminy**.

Na razie nie ma automatycznej integracji z WORD, dlatego terminy i wyniki
egzaminow panstwowych wpisuje sie recznie.

## Rodzaje egzaminow

Kazdy egzamin ma rodzaj i typ:

- **rodzaj** - wewnetrzny (egzamin w szkole jazdy) albo WORD (egzamin panstwowy),
- **typ** - teoretyczny albo praktyczny.

## Kto co moze zrobic

- **Kursant** - dodaje i aktualizuje wlasne terminy oraz wyniki egzaminow WORD dla
  swoich kursow. Nie zaklada sobie egzaminow wewnetrznych.
- **Szkola** - pracownicy z uprawnieniami do egzaminow prowadza egzaminy
  wewnetrzne: ustawiaja termin, status i wynik. Egzaminy WORD sa w panelu szkoly
  widoczne, ale tylko do podgladu - szkola ich nie edytuje.

## Terminy i statusy

Egzamin ma zaplanowana date i godzine oraz status:

- **zaplanowany** - termin ustalony, egzamin przed nami,
- **zdany**,
- **niezdany**,
- **anulowany**.

## Wyniki

Wynik zalezy od typu egzaminu:

- **teoria** - liczba punktow (na 74),
- **praktyka** - zdany albo niezdany, mozna dodac notatke lub powod,
- egzamin bez wyniku pokazuje myslnik.

Zdanie egzaminu przesuwa kurs do przodu: zdany wewnetrzny egzamin teoretyczny lub
praktyczny oraz zdana teoria WORD oznaczaja dany etap kursu jako zaliczony. Liczy
sie kazde podejscie - pozniejszy niezdany albo anulowany termin nie kasuje
wczesniej zdanego egzaminu.

## Powiadomienia

Gdy zmieni sie termin lub wynik egzaminu, kursant dostaje powiadomienie w
aplikacji z linkiem do szczegolow kursu. Na razie sa to powiadomienia o zmianie,
a nie przypomnienia wysylane przed terminem egzaminu.

## Widok w panelu szkoly

Nad lista egzaminow szkola widzi liczniki: egzaminy zaplanowane, zdane, niezdane
oraz nadchodzace. Liste mozna filtrowac i sortowac:

- **szukaj** kursanta,
- **kategoria** prawa jazdy,
- **rodzaj** (wewnetrzny albo WORD),
- **typ** (teoria albo praktyka),
- **status** (zaplanowany, zdany, niezdany, anulowany),
- **zakres dat** terminu,
- **sortowanie** po dacie albo po kursancie.

Kazdy egzamin jest powiazany z konkretnym kursem kursanta, wiec przy egzaminie
widac imie i nazwisko kursanta, kurs i kategorie prawa jazdy.

## Zdawalnosc

Zdawalnosc szkoly to procent zdanych praktycznych egzaminow WORD. Pokazujemy go
publicznie na profilu i w wyszukiwarce szkol. Publicznie widac tylko sam procent -
nigdy pojedynczych podejsc konkretnych kursantow.


## Arkusz przebiegu egzaminu wewnetrznego

Egzamin wewnetrzny ma wlasny dokument: **arkusz przebiegu**. Zbiera zakres
egzaminu, przebieg i uwagi, wynik oraz egzaminatora, a na koncu miejsca na
podpis egzaminatora i osoby szkolonej wraz z data zlozenia podpisu.

Kolejnosc podpisow nie jest przypadkowa:

- arkusz podpisuje sie **po zapisaniu wyniku** - podpis pod pustym wynikiem
  niczego nie potwierdza,
- kursant podpisuje **po egzaminatorze** - arkusz, ktorego egzaminator nie
  zamknal, nie jest dokumentem, ktory kursant potwierdza,
- podpisu nie sklada sie dwa razy.

Arkusz dotyczy wylacznie egzaminow wewnetrznych; egzamin panstwowy dokumentuje
WORD. Strone mozna wydrukowac lub zapisac jako PDF - w wydruku znikaja przyciski.
