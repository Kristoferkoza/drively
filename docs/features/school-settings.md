# Ustawienia szkoły

> **Widoczność publiczna jest domyślnie wyłączona.** Profil szkoły, dane rejestrowe i
> oddziały działają, bo czyta je panel. Zgaszone jest to, co pokazuje szkołę na
> zewnątrz: w zakładce **Preferencje** przełącznik widoczności w wyszukiwarce
> (minimalne wyprzedzenie zmian rezerwacji zostaje), sortowanie wyników po
> odległości i obietnica, że logo i zdjęcie pokażą się w wyszukiwarce. Wszystko
> to wraca z flagą `marketplace`. Powód: `PRODUCT.md` §13.

Pozwala szkole zarządzać własnym profilem, danymi rejestrowymi i widocznością w
serwisie. Ustawienia są w panelu szkoły w sekcji **Szkoła**, w zakładkach **Dane
szkoły**, **Organizacja** i **Preferencje**. Większość tego, co szkoła tu ustawi,
kursanci widza później w wyszukiwarce i na profilu szkoły.

Dostęp jest osobno kontrolowany - członek zespołu może mieć prawo tylko do
podglądu ustawień albo także do ich edycji, niezależnie od dostępu do cennika,
finansów czy pozostałych modułów.

## Dane szkoły

Publiczny profil szkoły widoczny dla kursantów. Szkoła ustawia tu:

- **nazwę** i **opis** szkoły,
- **adres** - miasto, ulice i kod pocztowy,
- **telefon**, **e-mail** i **stronę www**,
- **godziny kontaktu** - dowolny, wielolinijkowy opis (np. osobno biuro, infolinia, godziny jazd), z gotowymi szablonami do szybkiego uzupełnienia,
- **dokładną lokalizację na mapie** - współrzędne ustawia się i czyści zawsze razem. Bez nich na profilu znika link do Map Google, a szkoła nie pojawia się w wynikach wyszukiwania wg odległości.

Formularz dzieli te pola na trzy grupy z nagłówkami: „Szkoła” (nazwa i opis),
„Adres” (adres i położenie na mapie) oraz „Kontakt” (telefon, e-mail, strona i
godziny kontaktu).

Ogłoszenie szkoły przypina się tym samym polem „Przypnij ogłoszenie” przy
dodawaniu i w edycji; przypięte stoi wyżej na liście.

Zmienione, a niezapisane dane szkoły, organizacji i preferencji nie giną bez
pytania: zmiana zakładki, link w panelu i wyjście ze strony najpierw pytają
„Odrzucić niezapisane zmiany?”. Przycisk zapisu każdej z tych zakładek zostaje
u dołu ekranu, gdy formularz jest dłuższy niż ekran. Okno edycji ogłoszenia
pyta o to samo, zanim zamknie się ze zmienioną treścią.

## Logo i zdjęcie szkoły

Na tej samej zakładce szkoła wgrywa **zdjęcie w tle** (kadr 16:9) i **logo** (kadr
kwadratowy), z podglądem karty szkoły i kadrowaniem przed zapisem. Obsługiwane
formaty to JPG, PNG i WebP.

Poza tym podglądem obrazy pokazują się tylko w wyszukiwarce i na publicznym
profilu szkoły, więc w pilocie strona mówi wprost, że na razie widać je tylko w
podglądzie, zamiast odsyłać do wyszukiwarki.

Wszędzie, gdzie stoi logo szkoły (podgląd, lista szkół, nagłówek profilu), widać wgrany obraz. Inicjały nazwy szkoły pojawiają się tylko wtedy, gdy szkoła nie ma logo albo obraz nie dał się wczytać.

Podmiana grafik jest ograniczona - zdjęcie w tle i logo można zmienić najwyżej
raz na 12 godzin. Gdy limit został wykorzystany, przyciski wgrywania są chwilowo
zablokowane z informacją, kiedy będzie można spróbować ponownie.

## Oddziały

Zakładka **Oddziały** pokazuje lokalizacje szkoły. Każda szkoła ma **oddział
główny** założony z jej adresu - jest zawsze i **nie da się go wyłączyć**, bo to
oddział, do którego trafiają nowo tworzone zasoby.

Kolejne oddziały dodaje się, gdy szkoła pracuje z więcej niż jednej lokalizacji.
Pole „Miasto” w formularzu „Dodaj oddział” zaczyna od miasta szkoły i można je
zmienić.
Dwa aktywne oddziały nie mogą mieć tej samej nazwy (bez względu na wielkość
liter), bo każda lista wyboru pokazuje oddział tylko z nazwy: drugi dostaje „Szkoła
ma już oddział o tej nazwie.”. Nazwa wyłączonego oddziału jest wolna. Kod pocztowy
oddziału i szkoły ma postać 00-000 albo zostaje pusty; inny dostaje „Podaj kod
pocztowy w formacie 00-000.”.
Każdy ma nazwę i adres, a przy nim widać, ile osób jest przypisanych **wyłącznie**
do niego (osoby z dostępem do całej szkoły nie są liczone - sięgają wszędzie, więc
liczenie ich sugerowałoby obsadę, której nikt nie przydzielił).

Oddziału **nie usuwa się, tylko wyłącza**. Lekcje, pojazdy i zapisy nadal do niego
należą, więc usunięcie albo by się nie powiodło, albo zabrałoby historię.
Wyłączony oddział przestaje się pojawiać przy nowych przypisaniach.

Zmiana struktury oddziałów wymaga prawa do edycji ustawień szkoły; sam podgląd
listy wystarczy prawo do ich przeglądania. Osoba bez prawa edycji widzi na tej
zakładce ten sam pasek „tylko podgląd” co na pozostałych.

### Szczegóły oddziału

Z każdego wiersza listy prowadzi przycisk **Szczegóły** na stronę jednego
oddziału. Strona nie powtarza pól z listy (edycja zostaje w liście), tylko
pokazuje, co do tego oddziału należy: **zespół**, **flotę** i **najbliższe
zaplanowane jazdy**.

Zespół to osoby przypisane wyłącznie do tego oddziału, tak samo jak licznik w
liście: kto ma dostęp do całej szkoły, sięga wszędzie i nie jest tu liczony.
Nadchodzące jazdy oznaczają to samo co na zakładce „Nadchodzące" w module
Lekcje, czyli zaplanowane i jeszcze nietrwające.

Wejście na stronę wymaga prawa do przeglądania ustawień szkoły, ale każdy blok
pyta osobno o swoje uprawnienie. Kto nie ma dostępu do kadry, floty albo lekcji,
widzi w tym miejscu komunikat o braku dostępu, a nie pusty blok, bo „oddział nie
ma pojazdów" i „nie możesz oglądać pojazdów" to dwie różne informacje.

## Organizacja

Dane rejestrowe i podsumowanie działalności szkoły.

Szkoła edytuje tu:

- **numer w rejestrze** (OSK),
- **organ rejestrowy** (np. Prezydent miasta),
- **przełącznik "dołączanie przez kod"** - po wyłączeniu nikt nie wyśle
  zgłoszenia tym kodem. Zapisuje się od razu po kliknięciu, bez "Zapisz
  organizacje", które dotyczy tylko numeru i organu rejestrowego; nieudany zapis
  cofa przełącznik.

Obok kodu dołączenia jest **Wygeneruj nowy kod**. Stary kod przestaje działać
natychmiast, więc każdy, kto go ma, traci możliwość wysłania zgłoszenia i nowy
kod trzeba przekazać zespołowi od nowa. Dlatego akcja prosi o potwierdzenie.

Te dwie rzeczy są niezależne i służą do czego innego. Wyłączenie zamyka
dołączanie, ale **nie zmienia kodu** - jeśli kod wyciekł, trzeba wygenerować
nowy. Kod, który został wyłączony albo unieważniony, odpowiada dokładnie tak
samo jak kod błędny: system nie potwierdza, że taki kod kiedykolwiek istniał.

Pozostałe informacje są tylko do odczytu:

- **kod dołączenia dla pracowników** - kod, którym nowi członkowie zespołu dołączają do szkoły,
- **stan weryfikacji w rejestrze**,
- **liczniki aktywnych** pracowników, pojazdów, ofert kursów i kursantów - każdy kafelek prowadzi wprost do odpowiedniego modułu panelu, ale tylko osobę, która ten moduł otworzy. Instruktor bez wglądu w kadrę widzi liczbę pracowników bez odnośnika, zamiast trafiać na odmowę. Kafel „Aktywni kursanci” liczy całą szkołę bez względu na to, kto patrzy, i mówi to podpisem „Liczone dla całej szkoły.”, bo lista, którą otwiera, pokazuje instruktorowi tylko jego kursantów.

## Preferencje

Steruje **widocznością szkoły** w serwisie. Przełącznik aktywności decyduje, czy
szkoła jest aktywna i widoczna w wyszukiwarce oraz innych publicznych miejscach,
w których kursanci znajdują szkoły. Po wyłączeniu szkoła znika z publicznego
wyszukiwania.

W pilocie (flaga `marketplace` wyłączona) przełącznika nie ma, a zapis
preferencji w ogóle nie wysyła aktywności szkoły, więc nie zmieni jej wartość
pola, którego nikt nie widział. Zostaje **minimalne wyprzedzenie**, z jakim
kursant może sam odwołać albo przełożyć jazdę. Opis zakładki mówi wtedy tylko o
tym wyprzedzeniu, bez widoczności w wyszukiwarce.

## Zapis z nieaktualnej strony

Gdy zapis sekcji Dane, Organizacja albo Preferencje odrzuci walidacja serwera, komunikat podaje pierwszy niespełniony warunek (na przykład „Szerokość i długość geograficzna muszą być uzupełnione razem.”), a nie ogólną odmowę.

Sekcje Dane, Organizacja i Preferencje zapamiętują, w jakim stanie wczytano stronę. Zapis odmawia z komunikatem „Ten wpis zmienił się, zanim zapisałeś swoje zmiany.”, jeśli w międzyczasie ktoś inny zmienił ustawienia szkoły. Każda sekcja wysyła wszystkie swoje pola, więc bez tej odmowy drugi administrator cofnąłby po cichu zmiany pierwszego. Po odmowie wystarczy odświeżyć stronę i zapisać jeszcze raz.

Znacznik leży na całej szkole, więc odmowę wywoła też zapis innej sekcji, zmiana logo albo zdjęcia, wygenerowanie nowego kodu dołączenia i przełączenie dołączania przez kod, jeśli zrobił to ktoś inny po wczytaniu strony. Własne zapisy odświeżają stronę, więc kolejne zapisy z tej samej karty przechodzą. Aplikacja mobilna wysyła ten sam znacznik przy zapisie kontaktu i pokazuje tę samą odmowę. Po odmowie wystarczy pociągnąć ekran w dół: pola, których nie zmieniano, wczytają się od nowa, a wpisane zostają i zapisują się przy następnej próbie.

## Ustawienia szkoły w aplikacji mobilnej

Na telefonie edytowalne jest to, co właściciel realnie poprawia w biegu:
**telefon, e-mail, strona, godziny otwarcia i opis**.

**Nazwa, miasto i adres są tylko do odczytu.** Zasilają wizytówkę publiczną,
sług i pozycję na mapie, więc ich zmiana to decyzja podejmowana z widokiem na
konsekwencje, a nie poprawka wpisana przy krawężniku. Ekran mówi to wprost,
zamiast po prostu nie pokazywać pól.

Formularz startuje **od tego, co jest zapisane**, a nie od pustych pól. Puste
pole, które da się zapisać, wyczyściłoby numer telefonu, którego nikt nie
zamierzał ruszać.

**E-mail i strona są sprawdzane przed wysłaniem**, tymi samymi regułami co w
panelu webowym: błędny adres zostaje pod swoim polem, a ekran wraca do niego
zamiast zostawić komunikat poza widokiem. Odmowa backendu (na przykład za długi
numer telefonu) trafia pod pole, którego dotyczy.

**Odczyt ustawień i ich zmiana to dwa różne uprawnienia.** Ekran pyta o drugie
osobno, więc pracownik, który może tylko patrzeć, nie widzi przycisku, który
backend by mu odrzucił.

Blok organizacyjny (numer w rejestrze, organ, potwierdzenie wpisu) jest
nieedytowalny, bo **nie należy do szkoły**: to fakty o niej, nie jej
preferencje. Zasada odwołania jazdy też zostaje do odczytu: dotyczy wszystkich
już umówionych jazd, więc zmiana jednym suwakiem z telefonu jest złym
miejscem na tę decyzję.
