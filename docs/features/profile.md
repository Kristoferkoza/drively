# Profil uzytkownika

Profil to miejsce, w ktorym uzytkownik zarzadza swoim kontem: danymi
osobowymi, zdjeciem, bezpieczenstwem i ustawieniami. Strona: **Profil**.
Profil dzieli sie na zakladki opisane ponizej.

## Dane osobowe

Uzytkownik moze podejrzec i edytowac swoje dane:

- **imie** i **nazwisko**,
- **data urodzenia** - wplywa na dostepnosc kursow zaleznych od wieku,
- **numer telefonu**.

Adres **e-mail** oraz identyfikator konta są widoczne, ale tylko do odczytu -
nie zmienia się ich z tego formularza. Przy polu e-mail produkt nazywa
wprost, co zrobić zamiast tego: napisać na adres kontaktowy marki, który
obsługuje taką zmianę ręcznie. Przed zapisem trzeba potwierdzić, że dane są
poprawne. Imienia i nazwiska nie da się wyczyścić: odmawia tego formularz w
panelu i w aplikacji, a także sam backend, więc pustego imienia nie zapisze
też żaden inny klient API.

Pod danymi stoi karta **Profil kandydata na kierowcę** z numerem PKK i jego
stanem, ale tylko dla konta, które jest albo było kursantem (o tym rozstrzyga
backend, tak jak przy ekranie startowym), albo które ma już profil PKK.
Właściciel szkoły, instruktor czy biuro bez własnego kursu tej karty nie widzą.

## Zdjęcie profilowe

Użytkownik wgrywa własne zdjęcie profilowe i kadruje je do kwadratu: może
przesuwać obraz, przybliżać go kółkiem myszy lub suwakiem i wybrać wycinek.
Zdjęcie można zmieniać pięć razy na dobę. Usuwanie nie ma osobnego limitu, bo
przywrócenie zdjęcia i tak wymaga wgrania pliku, a to liczy się do limitu
zmian. Gdy limit jest wyczerpany, formularz pokazuje, od kiedy znów będzie
można wgrać nowe. Usunięcie zdjęcia wymaga potwierdzenia w oknie dialogowym.

## Konto

Zakladka pokazuje podstawowe informacje o koncie, tylko do odczytu:

- data założenia konta i ostatniego logowania, obie w formacie dd.mm.rrrr
  (ostatnie logowanie z godziną), jak pozostałe daty na tej karcie,
- status konta i status weryfikacji,
- kiedy zweryfikowano adres e-mail,
- czy wlaczone jest logowanie dwuskladnikowe,
- kiedy ostatnio zmieniano haslo.

Jesli konto nie jest jeszcze zweryfikowane, uzytkownik moze stad wyslac nowy
e-mail weryfikacyjny.

## Powiazania

Przegladowa lista powiazan uzytkownika ze szkolami - osobno jako kursant i jako
instruktor. To widok tylko do odczytu; samo zapisywanie sie na kursy czy
dolaczanie do szkol dzieje sie w innych miejscach aplikacji.

- **Jako kursant** - karty kursow z kategoria, statusem kursu, nazwa i miastem
  szkoly, danymi instruktora, data startu, ostatnia i najblizsza lekcja oraz
  postepem teorii, pierwszej pomocy i praktyki.
- **Jako instruktor** - karty szkol z kategoriami, ktorych uczy, liczba
  aktywnych kursantow, najblizsza lekcja i uprawnieniami.

## Bezpieczenstwo

Uzytkownik moze zmienic haslo - podaje obecne haslo, nowe oraz jego
potwierdzenie, a nowe haslo musi miec co najmniej 10 znakow. Zakladka pokazuje
tez historie logowan do konta.

## Preferencje

Ustawienia powiadomien i wygladu panelu maja osobna zakladke - opisano je w
[preferencjach profilu](profile-preferences.md).

## Akcje konta

Użytkownik może się wylogować oraz usunąć konto. Usunięcie konta wymaga
wpisania frazy potwierdzającej i obecnego hasła, żeby nie zrobić tego przez
pomyłkę. Profil mówi, czy konto ma hasło (`hasPassword`): w webie i w aplikacji
przycisk usunięcia konta z hasłem czeka na jego wpisanie, a konto założone przez
Google lub Facebook nie ma hasła, więc nie widzi tego pola i potwierdza samą
frazą. Ta sama reguła przycisku żyje w obu aplikacjach, a
`scripts/claude/validate-account-deletion-parity.mjs` pilnuje, żeby się nie
rozjechały.
Osoba, która jest ostatnią z pełnym dostępem w swojej szkole, nie usunie konta,
dopóki nie nada pełnego dostępu komuś innemu (reguła opisana w
`docs/features/school-staff.md`); ostrzeżenie w oknie mówi o tym z góry, a
odmowa nazywa szkołę.

**Pobranie swoich danych** stoi w Akcjach nad usunięciem konta, bo w tej
kolejności są potrzebne: najpierw zabierasz swoje dane, potem kasujesz konto.
Przycisk oddaje jeden plik JSON z kontem, historią logowań, ustawieniami
powiadomień, Strefą Kierowcy (przypomnienia, zapisane i ukończone materiały,
subskrypcje, deklaracje z notatką i własne wpisy), teorią, profilem kandydata z
numerem PKK, kursami, jazdami, dokumentami, ratami, płatnościami oraz
zgłoszeniami problemów i treści. Plik nie zawiera
haseł ani tokenów, a z danych szkoły obejmuje to, co należy do Ciebie: kursy,
lekcje, dokumenty i płatności. Dokumentacja, którą pracownik prowadzi w imieniu
szkoły, należy do szkoły i do pliku nie wchodzi. Limit to dwa pobrania na dobę,
bo jedno żądanie czyta dane ze wszystkich modułów. Każdy model, który wskazuje
na osobę, jest w pliku albo ma zapisany powód, dla którego go nie ma (np. wpis
prowadzony przez pracownika w imieniu szkoły), i test pilnuje, żeby nowy model
nie wypadł z pliku po cichu.
Plik sam mówi, czego nie zawiera i dlaczego (lista `czego-plik-nie-zawiera`):
danych logowania; formularzy wysłanych bez konta (pytań do szkół, zgłoszeń szkół
do Drively, problemów zgłoszonych bez logowania), bo po samym adresie nie da się
potwierdzić nadawcy; wpisów dokumentacji jazd, które prowadzi szkoła; adresu
na liście blokady wysyłki, która nie jest powiązana z kontem.

**Usunięcie jest usunięciem danych, nie dezaktywacją.** Produkt kasuje z konta
imię, nazwisko, telefon, datę urodzenia i zdjęcie, a hasła nie da się już użyć.
Adres e-mail zostaje odczepiony od konta i wraca do obiegu, więc ta sama osoba
może zarejestrować się nim ponownie i zaczyna od pustego konta. Wcześniej
usunięcie było dezaktywacją, a rejestracja tym samym adresem była odrzucana,
czyli odejście było drogą w jedną stronę.

Zostaje to, czego szkoła nie może usunąć: **księga ewidencji szkolonych** jest
dokumentem wymaganym przepisami, a czyta imię, nazwisko i datę urodzenia z
konta. Dlatego w chwili usunięcia produkt przepisuje te dane na kurs
(`student_name`, `student_birth_date`) i księga bierze je stamtąd, tak samo jak
już bierze nazwisko instruktora. Konto zostaje w bazie jako wpis bez danych
osobowych, oznaczony datą usunięcia, i w listach szkoły widać przy nim „Konto
usunięte". Gdy konto usuwa instruktor, z kursów jego kursantów znika skopiowany
przy przypisaniu numer telefonu; nazwisko instruktora zostaje, bo czyta je
księga.

Ze Strefy kierowcy usunięcie konta kasuje to, co osoba prowadziła dla siebie:
deklaracje z notatką, przypomnienia, subskrypcje zmian prawa oraz zapisane i
ukończone materiały. Opublikowane wpisy zostają, bo czytają je inni, ale bez
autora i bez jego adresu e-mail i telefonu kontaktowego. Profil kandydata z numerem PKK zostaje, bo numer trafia na urzędową
dokumentację szkoły. Dla każdego modelu wskazującego na osobę zapisana jest
decyzja (usunąć, odłączyć albo zachować), a test wykrywa model bez decyzji.
Tak samo, z powodem, zapisana jest decyzja dla każdej kolumny tekstowej, która
nazwą (`email`, `phone`, `_name`) wygląda na kopię imienia albo kontaktu, i
drugi test wykrywa kolumnę bez decyzji.

Formularz nie zapisuje konta, więc kopie wysłane z formularzy produkt znajduje
po adresie e-mail konta. Usunięcie konta kasuje pytania do szkół wysłane z tego
adresu, we wszystkich szkołach, a zgłoszenie szkoły do Drively traci imię,
telefon i adres tak samo jak po okresie retencji. Pytanie zostawione z samym
telefonem zostaje, bo numeru w profilu nikt nie potwierdza: znika po 24
miesiącach albo przyciskiem „Usuń dane” w sekretariacie. Zostają nazwiska na
wpisach dokumentacji jazd, w księdze ewidencji i przy zamknięciu kursu, bo
wymagają ich przepisy, dane nabywcy na wystawionych fakturach i rachunkach,
bo to dowód księgowy, oraz adres na liście blokady wysyłki, żeby nie pisać
ponownie na adres, który odbił wiadomość albo zgłosił spam.

Historia logowań zostaje tylko z datą: adres IP, przeglądarka, urządzenie i
miejsce są czyszczone, bo adres IP sam jest daną osobową. Powiadomienia są
kasowane, bo ich tytuł i treść to wolny tekst o osobie. Historia nauki teorii i
egzaminów próbnych, ustawienia powiadomień, stan przeczytania czatu kursu i
wpisy płatności zostają przy koncie bez danych osobowych: płatności z obowiązku
rachunkowego (reklamacja płatności traci tylko podany w niej adres e-mail),
reszta dla statystyk. Polityka prywatności mówi to samo w
„Okresie przechowywania”.

## Profil w aplikacji mobilnej

Aplikacja daje te same możliwości co panel, w układzie natywnym: zakładki
zamieniają się w listę, a każda pozycja otwiera własny ekran.

Ekran **Twoje konto** pokazuje, kim jesteś, i prowadzi dalej:

- **Dane**, imię, nazwisko, telefon i data urodzenia. Datę wpisuje się jako
  `DD.MM.RRRR` na klawiaturze numerycznej; adres e-mail jest tylko do odczytu,
  tak samo jak w panelu.
- **Powiadomienia**, kanał (e-mail) i tematy. Przełącznik
  reaguje od razu, a jeśli zapis się nie powiedzie, wraca do poprzedniego stanu
  i mówi dlaczego.
- **Bezpieczeństwo**, zmiana hasła i historia ostatnich logowań, z oznaczeniem
  bieżącego urządzenia.

**Zmiana hasła wylogowuje pozostałe urządzenia**, bo unieważnia wszystkie
sesje. Telefon, na którym zmieniasz hasło, loguje się od razu z nowym hasłem i
zostajesz w aplikacji; gdyby to się nie udało, aplikacja wylogowuje cię wprost,
zamiast czekać, aż sesja wygaśnie w tle.

**Usunięcie konta** ma własny ekran otwierany z Bezpieczeństwa, a nie okno
dialogowe: wymaga wpisania frazy potwierdzającej, a konto z hasłem także
obecnego hasła. Konto z logowaniem społecznościowym nie widzi pola hasła. Pod
przyciskiem stoi, czego jeszcze brakuje: potwierdzenia albo hasła.

Zdjęcia profilowego nie zmienia się jeszcze z aplikacji, zostaje to w panelu.
