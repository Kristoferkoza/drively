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

## Statusy pojazdu

- **aktywny** - pojazd jest dostępny do planowania jazd,
- **w serwisie** - pojazd jest czasowo niedostępny,
- **wycofany** - pojazd nie jest już używany.

Do planowania nowych jazd można wybrać tylko pojazdy aktywne. Pojazdy w serwisie
i wycofane zostają w systemie (widać je w filtrach i zestawieniach), ale nie da
się ich przypisać do nowej jazdy.

## Flota

Zakładka **Flota** pokazuje pełną listę pojazdów szkoły: dane pojazdu, kategorię,
status, daty przeglądu i ubezpieczenia oraz liczniki jazd. Stąd osoby
zarządzające flotą dodają nowe pojazdy, edytują ich dane i wycofują te, które nie
są już używane.

Wycofanie pojazdu wymaga potwierdzenia. Dialog opisuje dokładnie, co się stanie
(pojazd dostaje status „Wycofany” i znika z listy do wyboru przy planowaniu
nowych jazd, ale zostaje widoczny w tabeli floty), a jeśli na pojeździe są
zaplanowane jazdy, wymienia je z datą, godziną i imieniem i nazwiskiem
kursanta, żeby biuro wiedziało, komu ręcznie przypisać inny pojazd.

## Dostępność

Zakładka **Dostępność** grupuje pojazdy na aktywne, w serwisie i wycofane i
pokazuje ich liczby. Przy pojazdach aktywnych i w serwisie widać liczniki jazd
zaplanowanych i zakończonych, dzięki czemu łatwo ocenić, jak flota jest
wykorzystywana. To uproszczony widok - pełny kalendarz rezerwacji pojazdów
pojawi się później.

## Serwis

Zakładka **Serwis** zbiera daty przeglądów i ubezpieczeń. Braki, terminy
przeterminowane i te, które wkrótce wygasają, są wyróżnione oznaczeniami, a
pojazdy w serwisie trafiają na górę listy. Notatki serwisowe widać wprost przy
pojeździe, więc od razu wiadomo, co wymaga uwagi.

## Pojazd na jazdach

Przy planowaniu jazdy szkoła przypisuje do niej konkretny pojazd - tylko spośród
aktywnych i pasujących do kategorii kursu. Jeśli dla danej kategorii nie ma
żadnego aktywnego pojazdu, jazdy nie można zaplanować. Kursant rezerwujący wolny
termin online widzi, jakim autem odbędzie się jazda.

Status pozostaje jedyną twardą bramką planowania - pojazd aktywny z
przeterminowanym przeglądem albo OC nadal da się wybrać w oknie planowania.
Lista pojazdów oznacza taką pozycję wprost, a po jej wybraniu okno pokazuje
ostrzeżenie z nazwaną datą, której dotyczy przeterminowanie, zamiast milczeć i
zostawiać tę informację wyłącznie na zakładce Serwis. Rezerwacja kursanta
online i podgląd wolnych terminów nigdy same z siebie nie przydzielą takiego
pojazdu - jeśli to jedyne auto w danej kategorii, termin po prostu nie pojawia
się jako wolny, bo tam nie ma komu pokazać ostrzeżenia.
