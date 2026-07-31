# Zapytanie kursanta do szkoły

Na publicznym profilu szkoły (`/szkoly-jazdy/{miasto}/{szkola}`) obok karty
kontaktowej stoi karta **„Zapytaj o kurs"**. Odpowiada na sytuację, której cała
reszta wyszukiwarki nie obsługuje: ktoś jest zainteresowany, ale nie jest gotowy
się zapisać ani nawet założyć konta.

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

## Co widzi szkoła

Zakładka **Operacje → Zapytania** pokazuje kolejkę: imię, kategorię, klikalny
telefon lub e-mail i treść pytania. Sekretariat oznacza wiersz jako
**Skontaktowano się** albo **Zamknięte**; zamknięte zostają dostępne pod
przełącznikiem „Razem z zamkniętymi", a przycisk **Przywróć** cofa je do kolejki.

Data i osoba, która wiersz obsłużyła, są zapisywane, żeby „nikt nie oddzwonił"
było stwierdzeniem sprawdzalnym. Cofnięcie do stanu nowego kasuje ten podpis -
inaczej wiersz twierdziłby, że ktoś się zajął sprawą, która znów czeka.

Zakładka wymaga uprawnienia **Kursanci: zarządzanie**, tak samo jak zadania
biura. Zapytania nigdy nie przekraczają granicy szkoły: szkoła widzi wyłącznie
te zaadresowane do niej.

## Pomiar

Wysłane zapytanie to krok lejka `LEAD_SUBMITTED` - jedyna konwersja, jaką profil
oferuje komuś, kto nie jest jeszcze gotowy kupić. Szczegóły lejka:
[`analytics-metrics-data-dictionary.md`](../development/analytics-metrics-data-dictionary.md).
