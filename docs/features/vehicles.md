# Pojazdy

Pozwala szkole prowadzić flotę pojazdów używanych na jazdach - dodawać auta i
motocykle, pilnować ich stanu oraz przeglądów i ubezpieczeń, i decydować, które
pojazdy są dostępne do planowania jazd. Strona: **Szkoła > Pojazdy**.

Podgląd floty widzą pracownicy z dostępem do pojazdów. Dodawanie, edycja i
wycofywanie pojazdów są możliwe tylko dla osób z uprawnieniem do zarządzania
flotą.

## Dane pojazdu

Dla każdego pojazdu szkoła zapisuje:

- markę i model,
- rok produkcji,
- numer rejestracyjny,
- kategorię prawa jazdy, dla której pojazd służy,
- rodzaj skrzyni biegów - manualna albo automat,
- status,
- datę ważności przeglądu,
- datę ważności ubezpieczenia,
- notatki serwisowe.

Numer rejestracyjny jest wymagany i niepowtarzalny w szkole: pojazdu bez niego
nie da się dodać ani zapisać po edycji. Pojazdy dodane wcześniej bez numeru
dostały znacznik `BRAK-<numer>` do zastąpienia prawdziwą tablicą w edycji pojazdu.

Numer zapisuje się zawsze tak samo, wielkimi literami i z pojedynczymi spacjami,
zarówno z formularza, jak i z importu floty z pliku. Dlatego „wx  12345” w pliku
to to samo auto co „WX 12345” dodane formularzem i import je pomija.

## Statusy pojazdu

- **aktywny** - pojazd jest dostępny do planowania jazd,
- **w serwisie** - pojazd jest czasowo niedostępny,
- **wycofany** - pojazd nie jest już używany.

Do planowania nowych jazd można wybrać tylko pojazdy aktywne. Pojazdy w serwisie
i wycofane zostają w systemie (widać je na liście floty i w jej filtrach), ale nie
da się ich przypisać do nowej jazdy. Wycofane nie wchodzą do liczby pojazdów na
kaflu centrum szkoły ani do sekcji „Flota” w analityce, łącznie z godzinami, które
przejeździły przed wycofaniem.

## Flota

Zakładka **Flota** pokazuje pełną listę pojazdów szkoły: dane pojazdu, kategorię,
status, daty przeglądu i ubezpieczenia oraz liczniki jazd. Najpierw stoją auta
aktywne, potem te w serwisie, na końcu wycofane; w obrębie statusu kolejność
wyznacza kategoria, marka i model. Tę kolejność ustala backend, więc web i
aplikacja pokazują ją tak samo. Nad tabelą stoi pole szukania po numerze
rejestracyjnym, marce lub modelu oraz filtr statusu („Aktywny”, „Serwis”,
„Wycofany”); oba zapisują się w adresie (`szukaj`, `status`), a filtrowanie
wykonuje backend. Gdy nic nie pasuje, lista mówi „Brak pojazdów dla wybranych
filtrów” i zostawia filtry na miejscu; szkoła bez żadnego pojazdu widzi zamiast
nich pusty stan „Brak pojazdów”. Zakładka „Serwis” filtrów nie ma. Kolumna „Badania i OC” ma jedną plakietkę
najbliższego terminu: najpierw dokument po terminie („Przegląd po terminie”),
potem brak daty przeglądu albo OC („Brak daty OC”), potem najbliższa z dat
(„OC za 13 dni”), a gdy wszystkie są dalej niż 30 dni, „Aktualne”. Pojazd
wycofany plakietki nie ma. Okno „Dodaj pojazd” dzieli pola na grupę
„Pojazd” i grupę „Terminy techniczne i serwis”, opisaną jako opcjonalna. Stąd osoby
zarządzające flotą dodają nowe pojazdy, edytują ich dane i wycofują te, które nie
są już używane. Przycisk „Dodaj pojazd” stoi tylko na tej zakładce, bo to tu
pojawia się dodany pojazd; „Serwis” go nie ma.

Wycofanie pojazdu wymaga potwierdzenia. Dialog opisuje dokładnie, co się stanie
(pojazd dostaje status „Wycofany” i znika z listy do wyboru przy planowaniu
nowych jazd, ale zostaje widoczny w tabeli floty), a jeśli na pojeździe są
zaplanowane jazdy, wymienia je z datą, godziną i imieniem i nazwiskiem
kursanta, żeby biuro wiedziało, komu ręcznie przypisać inny pojazd. Lista
ma najwyżej 100 pozycji; gdy jazd jest więcej, okno mówi „Pokazano 100 z N” i
prowadzi przyciskiem do nadchodzących jazd zawężonych do tego pojazdu. Zdanie o
zakresie widoczności pojawia się tylko wtedy, gdy widzisz mniej jazd tego
pojazdu, niż ma ich szkoła. Lista nadchodzących pokazuje jazdy od dziś, więc
minione, jeszcze nierozliczone jazdy na tym pojeździe są w „Rozliczeniach”.

## Sumy w nagłówku

Nagłówek obszaru **Pojazdy**, nad zakładkami „Flota” i „Serwis”, pokazuje, ile
pojazdów jest aktywnych, w serwisie i wycofanych. Liczy je ta sama funkcja
backendu co kafel w centrum szkoły i sekcja „Flota” w analityce
(`vehicles/summary/`), w zakresie oddziałów osoby.

Kafel „Pojazdy” w centrum szkoły pokazuje też „Terminy do sprawdzenia”: liczbę
pojazdów (bez wycofanych), w których przegląd, OC albo AC jest po terminie lub
kończy się w ciągu 30 dni, albo brakuje daty przeglądu lub OC. Liczbę podaje
backend, tym samym horyzontem co raport floty; gdy jest większa od zera, kafel
trafia do pasa „Wymaga uwagi”. Osobnej zakładki dostępności
nie ma do czasu kalendarza rezerwacji pojazdów; jej stary adres odpowiada 404.

## Serwis

Zakładka **Serwis** zbiera daty przeglądów i ubezpieczeń. Braki, terminy
przeterminowane i te, które wkrótce wygasają, są wyróżnione oznaczeniami, a
pojazdy w serwisie trafiają na górę listy. Notatki serwisowe widać wprost przy
pojeździe, więc od razu wiadomo, co wymaga uwagi.

Pojazd **wycofany** nie ma oznaczeń terminów (ani „Po terminie”, ani „Brak
terminu”), bo nie jeździ, i stoi na końcu listy; jego daty nadal widać. Osoba,
która zarządza flotą, ma na każdej karcie przycisk „Zmień termin”, otwierający
okno edycji tego pojazdu. Nazwa pojazdu z numerem rejestracyjnym zawija się na
wąskim ekranie zamiast ucinać numer.

Lista pojazdów z parametrem `pojazd` (identyfikator pojazdu) otwiera od razu
okno edycji tego pojazdu, jeśli osoba może zarządzać flotą. Tak prowadzi do
niego sprawa wygasającego dokumentu w skrzynce operacji. Taka sprawa powstaje
także dla auta w serwisie (wycofane nie), w zakresie oddziałów takim jak lista
pojazdów, oraz dla pojazdu bez daty przeglądu albo OC. Daty zostają
opcjonalne: pojazd bez nich da się zapisać.

Okno edycji pojazdu zapamiętuje, w jakim stanie je otwarto. Zapis odmawia z
komunikatem „Ten wpis zmienił się, zanim zapisałeś swoje zmiany.”, jeśli w międzyczasie ktoś
inny zmienił ten pojazd albo go wycofał. Okno wysyła wszystkie pola razem ze
statusem, więc bez tej odmowy zapis otwartego wcześniej okna przywróciłby po
cichu wycofane auto do jazd. Po odmowie wystarczy zamknąć okno i otworzyć je
ponownie.

## Pojazd na jazdach

Przy planowaniu jazdy szkoła przypisuje do niej konkretny pojazd - tylko spośród
aktywnych i pasujących do kategorii kursu. Jeśli dla danej kategorii nie ma
żadnego aktywnego pojazdu, jazdy nie można zaplanować. Kursant rezerwujący wolny
termin online widzi, jakim autem odbędzie się jazda.

Wszędzie, gdzie ktoś wybiera pojazd albo sprawdza, którym autem odbyła się
jazda - lista wyboru przy planowaniu, kalendarz, dokumentacja jazdy - nazwa
pojazdu niesie razem z marką i modelem numer rejestracyjny, żeby dwa auta tego
samego modelu pozostały rozróżnialne. Samą tabelę floty ta zasada omija: tam
numer rejestracyjny ma od razu własną kolumnę.

Status pozostaje jedyną twardą bramką planowania - pojazd aktywny z
przeterminowanym przeglądem albo OC nadal da się wybrać w oknie planowania.
Lista pojazdów oznacza taką pozycję wprost, a po jej wybraniu okno pokazuje
ostrzeżenie z nazwaną datą, której dotyczy przeterminowanie, zamiast milczeć i
zostawiać tę informację wyłącznie na zakładce Serwis. Rezerwacja kursanta
online i podgląd wolnych terminów nigdy same z siebie nie przydzielą takiego
pojazdu - jeśli to jedyne auto w danej kategorii, termin po prostu nie pojawia
się jako wolny, bo tam nie ma komu pokazać ostrzeżenia.

Zmiana statusu pojazdu na „w serwisie” albo „wycofany” nie rusza jazd, które są
już na nim zaplanowane - trzeba ręcznie przypisać im inny pojazd. Taka jazda
dostaje na liście **Nadchodzące** oznaczenie „Pojazd niedostępny” razem z
przypomnieniem, żeby przypisać inny pojazd, dzięki czemu biuro widzi to bez
konieczności pamiętania, na którym pojeździe co stoi.

## Pojazdy na telefonie

Aplikacja mobilna pokazuje tę samą flotę i te same dane pojazdu co panel na
komputerze. Osoby z uprawnieniem do zarządzania flotą mogą też z telefonu
poprawić status pojazdu (w tym przełączyć go na „wycofany”, co jest telefonicznym
odpowiednikiem wycofania z panelu), daty ważności przeglądu, OC i AC oraz
notatki serwisowe, wprost ze szczegółów pojazdu. Zapis z telefonu odmawia tym
samym komunikatem, jeśli ktoś zmienił pojazd od jego wczytania. Po odmowie
wystarczy pociągnąć ekran w dół: formularz wczyta wtedy aktualny stan pojazdu.

Dodanie nowego pojazdu zostaje wyłącznie w panelu na komputerze - ekran listy na
telefonie nazywa to wprost osobom z uprawnieniem do zarządzania flotą, zamiast
zostawiać je bez wyjaśnienia, dlaczego nie widzą przycisku dodawania.
