# Zapytanie kursanta do szkoły

> **Wejście wyłączone do 2027.** Karta „Zapytaj o kurs" stoi na profilu
> publicznym i w wyszukiwarce, a żadnego z nich do końca 2026 nie ma
> (`PRODUCT.md` §13), więc dziś nie ma jak złożyć zapytania. Kolejka, statusy i
> retencja opisane niżej to zachowanie panelu i wracają razem z wejściem, a nie
> zamiast niego. Do tego czasu pusta lista zapytań mówi właśnie to, a nie, że nikt
> nie zapytał.

Kiedy profil szkoły wróci, publiczny (`/szkoly-jazdy/{miasto}/{szkola}`) i ten w
wyszukiwarce po zalogowaniu, obok karty „Adres i godziny" stanie karta **„Zapytaj
o kurs"**. Odpowiada na sytuację, której cała reszta wyszukiwarki nie obsługuje:
ktoś jest zainteresowany, ale nie jest gotowy się zapisać ani nawet założyć
konta.

Od 01.08.2026 jest to **jedyna** ścieżka kontaktu przed transakcją: telefon i
e-mail szkoły zniknęły z profilu i z odpowiedzi API
(`docs/features/public-school-search.md`).

Nie mylić z leadem **szkoły** do Drively (`/dla-szkol-jazdy`) - to odwrotny
kierunek i inny odbiorca.

## Co widzi kursant

Cztery pola: imię, kategoria, telefon i e-mail oraz krótka wiadomość. Wysłanie
nie zakłada konta i nie zapisuje na kurs, i potwierdzenie mówi to wprost, żeby
nikt nie czekał na kurs, na który się nie zapisał.

**Wystarczy jeden kanał kontaktu.** Kursant zostawia telefon albo e-mail, a
szkoła odpowiada tym kanałem. Zapytania, na które nie da się odpowiedzieć, nie
powstają - to warunek sprawdzany także w bazie, nie tylko w formularzu.

**Zbieramy minimum i to jest decyzja, nie niedopatrzenie** (rozstrzygnięcie
właściciela z 31.07.2026). Powód jest podwójny: im mniej pól, tym więcej
wysłanych zapytań, a szkoła dostaje dane osobowe osoby, z którą nie ma jeszcze
żadnej relacji. Nazwisko, adres i data urodzenia należą do zapisu na kurs, czyli
do momentu, w którym kursant już wybrał.

Formularz przyjmuje zapytania tylko dla szkoły widocznej publicznie i jest
ograniczony limitem zgłoszeń z jednego adresu. Limit jest wyższy niż przy
formularzu dla szkół, bo jedna osoba zgodnie z przeznaczeniem pyta kilka szkół
za jednym posiedzeniem - po to jest porównywarka.

## Lista oczekujących na miejsce

Kiedy kurs jest w komplecie, ta sama karta stoi przy ofercie i nazywa się
**„Zapisz się na listę oczekujących"**. To ten sam akt (ktoś zostawia sposób,
żeby do niego oddzwonić) i ten sam wiersz w bazie, a rozróżnia je wskazana
oferta.

Formularz nie pyta wtedy o kategorię: wynika ona z oferty, a pytanie drugi raz
tworzyłoby tylko sposób, żeby obie odpowiedzi się rozjechały. Potwierdzenie mówi
wprost, że **nie rezerwujemy miejsca i nie pobraliśmy opłaty** - miejsce
rezerwuje dopiero zapis, czyli pieniądze.

Do kolejki nie da się dopisać przy ofercie, w której **są jeszcze miejsca**:
czekanie na coś, co jest dostępne od ręki, byłoby gorszą wersją zapisu. Backend
odrzuca takie zgłoszenie niezależnie od tego, co pokazał formularz.

## Co widzi szkoła

Zakładka **Operacje → Zapytania** pokazuje kolejkę: imię, kategorię albo nazwę
oferty, klikalny telefon lub e-mail i treść pytania. Sekretariat oznacza wiersz
jako **Skontaktowano się** albo **Zamknięte**; zamknięte zostają dostępne pod
przełącznikiem „Razem z zamkniętymi", a przycisk **Przywróć** cofa je do kolejki.
Oba oznaczenia da się cofnąć tym samym przyciskiem, który je wprowadził:
wiersz „Skontaktowano się" ma przycisk **Cofnij**, który zwraca go do „Nowe".

**„Usuń dane"** kasuje jeden wiersz trwale, na żądanie osoby, która zostawiła
zapytanie - niezależnie od tego, ile zostało z dwudziestoczteromiesięcznego
okresu przechowywania. Dostępna w obu widokach, wymaga potwierdzenia w oknie
nazywającym skutek, i tej operacji nie da się cofnąć. Bramkowana tym samym
uprawnieniem co pozostałe akcje na wierszu.

**Osoby czekające na miejsce stoją na początku listy i od najstarszej** -
kolejka, która obsługuje ostatniego przybysza, nie jest kolejką. Zwykłe pytania
zostają w porządku od najnowszego, bo tam świeże jest to, które ktoś zadał
przed chwilą. Wiersz oczekującego niesie odznakę „Czeka na miejsce" i nazwę
kursu, więc nie da się go pomylić z pytaniem.

Data i osoba, która wiersz obsłużyła, są zapisywane, żeby „nikt nie oddzwonił"
było stwierdzeniem sprawdzalnym. Cofnięcie do stanu nowego kasuje ten podpis -
inaczej wiersz twierdziłby, że ktoś się zajął sprawą, która znów czeka.
Ustawienie stanu, w którym wiersz już jest (na przykład z drugiej karty albo
drugiego urządzenia z nieświeżym widokiem), niczego nie zapisuje, więc podpis
zostaje przy osobie, która obsłużyła wiersz pierwsza. Przejście do innego stanu
obsłużonego podpisuje osoba, która je zrobiła.

Zakładka wymaga uprawnienia **Kursanci: zarządzanie**, tak samo jak zadania
biura. Zapytania nigdy nie przekraczają granicy szkoły: szkoła widzi wyłącznie
te zaadresowane do niej.

## Jak długo trzymamy zapytanie

**24 miesiące od wpłynięcia, potem kasujemy** (rozstrzygnięcie właściciela z
31.07.2026). W przeciwieństwie do logu lejka ta tabela **potrafi nazwać
człowieka**: trzyma imię i kanał kontaktu osoby, która zwykle nigdy nie została
kursantem. Trzymanie tego bez końca znaczyłoby, że szkole przybywa danych
kontaktowych obcych ludzi bez żadnego powodu.

Dwa lata to ten sam okres, którego używa już dokumentacja kursu, więc produkt ma
jedną odpowiedź na pytanie „jak długo trzymamy coś o człowieku", a nie inną
liczbę przy każdej tabeli.

**Kasujemy, nie anonimizujemy.** Zapytanie pozbawione kanału kontaktu to wiersz,
na który nie da się odpowiedzieć i którego nie da się policzyć jako człowieka,
zostałby po nim tylko śmieć wyglądający jak dane.

**Zegar liczy się od wpłynięcia, nie od obsłużenia.** Zapytanie, którego nikt
nigdy nie tknął, jest dokładnie tym, które nie ma powodu przetrwać; liczenie od
zamknięcia dawałoby najdłuższe życie najgorszym wierszom.

Czyszczenie robi codziennie `purge_expired_student_leads` w schedulerze.
Konsekwencja jest jawna: licznik zapytań w lejku operacyjnym (`AN-07`) czyta te
wiersze na żywo, więc skasowany miesiąc przestaje być liczony. Nie da się
jednocześnie skasować danych i dalej o nich raportować.

**To zegar prywatności, a nie jedyna droga do usunięcia** (QA-WEB-052).
Sekretariat może usunąć pojedyncze zapytanie przyciskiem **„Usuń dane"** od
razu, na żądanie osoby, która je zostawiła - retencja odpowiada wyłącznie na
pytanie „jak długo trzymamy, jeśli nikt nie poprosił", nie na żądanie
konkretnej osoby. Usunięcie konta kasuje też zapytania wysłane z jego adresu
e-mail, we wszystkich szkołach (`docs/features/profile.md`).

## Pomiar

Wysłane zapytanie to krok lejka `LEAD_SUBMITTED` - jedyna konwersja, jaką profil
oferuje komuś, kto nie jest jeszcze gotowy kupić. Szczegóły lejka:
[`analytics-metrics-data-dictionary.md`](../development/analytics-metrics-data-dictionary.md).
