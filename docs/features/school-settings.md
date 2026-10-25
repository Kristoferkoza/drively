# Ustawienia szkoly

> **Widoczność publiczna wyłączona do 2027.** Profil szkoły, dane rejestrowe i
> oddziały działają, bo czyta je panel. Zgaszone jest to, co pokazuje szkołę na
> zewnątrz: w zakładce **Preferencje** przełącznik widoczności w wyszukiwarce
> (minimalne wyprzedzenie zmian rezerwacji zostaje), sortowanie wyników po
> odległości i obietnica, że logo i zdjęcie pokażą się w wyszukiwarce. Wszystko
> to wraca z flagą `marketplace`. Powód i termin powrotu: `PRODUCT.md` §13.

Pozwala szkole zarzadzac wlasnym profilem, danymi rejestrowymi i widocznoscia w
serwisie. Ustawienia sa w panelu szkoly w sekcji **Szkola**, w zakladkach **Dane
szkoly**, **Organizacja** i **Preferencje**. Wiekszosc tego, co szkola tu ustawi,
kursanci widza pozniej w wyszukiwarce i na profilu szkoly.

Dostep jest osobno kontrolowany - czlonek zespolu moze miec prawo tylko do
podgladu ustawien albo takze do ich edycji, niezaleznie od dostepu do cennika,
finansow czy pozostalych modulow.

## Dane szkoly

Publiczny profil szkoly widoczny dla kursantow. Szkola ustawia tu:

- **nazwe** i **opis** szkoly,
- **adres** - miasto, ulice i kod pocztowy,
- **telefon**, **e-mail** i **strone www**,
- **godziny kontaktu** - dowolny, wielolinijkowy opis (np. osobno biuro, infolinia, godziny jazd), z gotowymi szablonami do szybkiego uzupelnienia,
- **dokladna lokalizacje na mapie** - wspolrzedne ustawia sie i czysci zawsze razem. Bez nich na profilu znika link do Map Google, a szkola nie pojawia sie w wynikach wyszukiwania wg odleglosci.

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

## Logo i zdjecie szkoly

Na tej samej zakladce szkola wgrywa **zdjecie w tle** (kadr 16:9) i **logo** (kadr
kwadratowy), z podgladem karty szkoly i kadrowaniem przed zapisem. Obslugiwane
formaty to JPG, PNG i WebP.

Poza tym podgladem obrazy pokazuja sie tylko w wyszukiwarce i na publicznym
profilu szkoly, wiec w pilocie strona mowi wprost, ze na razie widac je tylko w
podgladzie, zamiast odsylac do wyszukiwarki.

Wszędzie, gdzie stoi logo szkoły (podgląd, lista szkół, nagłówek profilu), widać wgrany obraz. Inicjały nazwy szkoły pojawiają się tylko wtedy, gdy szkoła nie ma logo albo obraz nie dał się wczytać.

Podmiana grafik jest ograniczona - zdjecie w tle i logo mozna zmienic najwyzej
raz na 12 godzin. Gdy limit zostal wykorzystany, przyciski wgrywania sa chwilowo
zablokowane z informacja, kiedy bedzie mozna sprobowac ponownie.

## Oddzialy

Zakladka **Oddzialy** pokazuje lokalizacje szkoly. Kazda szkola ma **oddzial
glowny** zalozony z jej adresu - jest zawsze i **nie da sie go wylaczyc**, bo to
oddzial, do ktorego trafiaja nowo tworzone zasoby.

Kolejne oddzialy dodaje sie, gdy szkola pracuje z wiecej niz jednej lokalizacji.
Pole „Miasto” w formularzu „Dodaj oddział” zaczyna od miasta szkoły i można je
zmienić.
Dwa aktywne oddziały nie mogą mieć tej samej nazwy (bez względu na wielkość
liter), bo każda lista wyboru pokazuje oddział tylko z nazwy: drugi dostaje „Szkoła
ma już oddział o tej nazwie.”. Nazwa wyłączonego oddziału jest wolna. Kod pocztowy
oddziału i szkoły ma postać 00-000 albo zostaje pusty; inny dostaje „Podaj kod
pocztowy w formacie 00-000.”.
Kazdy ma nazwe i adres, a przy nim widac, ile osob jest przypisanych **wylacznie**
do niego (osoby z dostepem do calej szkoly nie sa liczone - siegaja wszedzie, wiec
liczenie ich sugerowaloby obsade, ktorej nikt nie przydzielil).

Oddzialu **nie usuwa sie, tylko wylacza**. Lekcje, pojazdy i zapisy nadal do niego
naleza, wiec usuniecie albo by sie nie powiodlo, albo zabraloby historie.
Wylaczony oddzial przestaje sie pojawiac przy nowych przypisaniach.

Zmiana struktury oddzialow wymaga prawa do edycji ustawien szkoly; sam podglad
listy wystarczy prawo do ich przegladania. Osoba bez prawa edycji widzi na tej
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

Dane rejestrowe i podsumowanie dzialalnosci szkoly.

Szkola edytuje tu:

- **numer w rejestrze** (OSK),
- **organ rejestrowy** (np. Prezydent miasta),
- **przelacznik "dolaczanie przez kod"** - po wylaczeniu nikt nie wysle
  zgloszenia tym kodem. Zapisuje sie od razu po kliknieciu, bez "Zapisz
  organizacje", ktore dotyczy tylko numeru i organu rejestrowego; nieudany zapis
  cofa przelacznik.

Obok kodu dolaczenia jest **Wygeneruj nowy kod**. Stary kod przestaje dzialac
natychmiast, wiec kazdy, kto go ma, traci mozliwosc wyslania zgloszenia i nowy
kod trzeba przekazac zespolowi od nowa. Dlatego akcja prosi o potwierdzenie.

Te dwie rzeczy sa niezalezne i sluza do czego innego. Wylaczenie zamyka
dolaczanie, ale **nie zmienia kodu** - jesli kod wyciekl, trzeba wygenerowac
nowy. Kod, ktory zostal wylaczony albo uniewazniony, odpowiada dokladnie tak
samo jak kod bledny: system nie potwierdza, ze taki kod kiedykolwiek istnial.

Pozostale informacje sa tylko do odczytu:

- **kod dolaczenia dla pracownikow** - kod, ktorym nowi czlonkowie zespolu dolaczaja do szkoly,
- **stan weryfikacji w rejestrze**,
- **liczniki aktywnych** pracownikow, pojazdow, ofert kursow i kursantow - każdy kafelek prowadzi wprost do odpowiedniego modułu panelu, ale tylko osobę, która ten moduł otworzy. Instruktor bez wglądu w kadrę widzi liczbę pracowników bez odnośnika, zamiast trafiać na odmowę. Kafel „Aktywni kursanci” liczy całą szkołę bez względu na to, kto patrzy, i mówi to podpisem „Liczone dla całej szkoły.”, bo lista, którą otwiera, pokazuje instruktorowi tylko jego kursantów.

## Preferencje

Steruje **widocznoscia szkoly** w serwisie. Przelacznik aktywnosci decyduje, czy
szkola jest aktywna i widoczna w wyszukiwarce oraz innych publicznych miejscach,
w ktorych kursanci znajduja szkoly. Po wylaczeniu szkola znika z publicznego
wyszukiwania.

W pilocie (flaga `marketplace` wylaczona) przelacznika nie ma, a zapis
preferencji w ogole nie wysyla aktywnosci szkoly, wiec nie zmieni jej wartosc
pola, ktorego nikt nie widzial. Zostaje **minimalne wyprzedzenie**, z jakim
kursant moze sam odwolac albo przelozyc jazde. Opis zakładki mówi wtedy tylko o
tym wyprzedzeniu, bez widoczności w wyszukiwarce.

## Zapis z nieaktualnej strony

Gdy zapis sekcji Dane, Organizacja albo Preferencje odrzuci walidacja serwera, komunikat podaje pierwszy niespełniony warunek (na przykład „Szerokość i długość geograficzna muszą być uzupełnione razem.”), a nie ogólną odmowę.

Sekcje Dane, Organizacja i Preferencje zapamiętują, w jakim stanie wczytano stronę. Zapis odmawia z komunikatem „Ten wpis zmienił się, zanim zapisałeś swoje zmiany.”, jeśli w międzyczasie ktoś inny zmienił ustawienia szkoły. Każda sekcja wysyła wszystkie swoje pola, więc bez tej odmowy drugi administrator cofnąłby po cichu zmiany pierwszego. Po odmowie wystarczy odświeżyć stronę i zapisać jeszcze raz.

Znacznik leży na całej szkole, więc odmowę wywoła też zapis innej sekcji, zmiana logo albo zdjęcia, wygenerowanie nowego kodu dołączenia i przełączenie dołączania przez kod, jeśli zrobił to ktoś inny po wczytaniu strony. Własne zapisy odświeżają stronę, więc kolejne zapisy z tej samej karty przechodzą. Aplikacja mobilna wysyła ten sam znacznik przy zapisie kontaktu i pokazuje tę samą odmowę. Po odmowie wystarczy pociągnąć ekran w dół: pola, których nie zmieniano, wczytają się od nowa, a wpisane zostają i zapisują się przy następnej próbie.

## Ustawienia szkoły w aplikacji mobilnej

Na telefonie edytowalne jest to, co właściciel realnie poprawia w biegu:
**telefon, e-mail, strona, godziny otwarcia i opis**.

**Nazwa, miasto i adres są tylko do odczytu.** Zasilają wizytówkę publiczną,
slug i pozycję na mapie, więc ich zmiana to decyzja podejmowana z widokiem na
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
