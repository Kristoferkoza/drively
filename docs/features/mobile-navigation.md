# Nawigacja w aplikacji mobilnej

Dolny pasek jest jedyną nawigacją główną w aplikacji. Nie jest stały: dobiera
pozycje do tego, kim jest zalogowana osoba, tak samo jak pasek `BottomNav` w
panelu web na wąskim ekranie.

## Co jest na pasku

Pasek pokazuje **cztery pozycje bezpośrednie** i przycisk **Więcej**. Cztery, a
nie sześć, bo na telefonie o szerokości 360 punktów szósta ikona przestaje być
celem dla kciuka, a zaczyna być ozdobą.

O tym, które cztery, decydują dwie reguły:

1. **Zawsze bezpośrednio:** Start, to po co dana osoba przyszła, oraz
   Powiadomienia.
2. **Wolne miejsce** wypełnia kolejna pozycja według stałej kolejności paska.

Dla **kursanta** daje to: Start, Kursy, Teoria, Powiadomienia. W „Więcej"
zostaje Profil.

Dla **pracownika szkoły** (aktywne zatrudnienie w co najmniej jednej szkole):
Start, Praca, Kursy, Powiadomienia. W „Więcej" zostaje reszta.

## Czego jeszcze nie ma na telefonie

Menu wymienia **wszystkie** możliwości produktu, także te, których wersja
mobilna jeszcze nie powstała: Mój kalendarz i Strefa kierowcy. Wyszukiwarka
przestała być zapowiedzią i działa od `L26-DISC-04`.
Pozycje te są opisane w „Więcej" jako **w przygotowaniu** i otwierają ekran,
który mówi, że dana część działa już w panelu na komputerze.

Powód jest taki, że pominięcie ich w menu czyta się jak „ten produkt nie ma
kalendarza", a nie „kalendarza jeszcze tu nie przenieśliśmy". Panel web zaprzecza
pierwszemu odczytaniu, więc menu nie może go sugerować.

Zapowiedziana pozycja nigdy nie zajmuje miejsca na pasku: cztery sloty na dole
ekranu są najrzadszą przestrzenią w aplikacji i nie dostaje ich ekran, który ma
do powiedzenia tylko „wkrótce".

## Praca

Zakładka **Praca** prowadzi do panelu szkoły: profilu szkoły, podsumowania dnia
i sekcji, do których dana osoba ma dostęp. Widzi ją wyłącznie aktywny pracownik
szkoły; kursant nie ma jej ani na pasku, ani w „Więcej".

Wcześniej to samo miejsce otwierało się wierszem na dole ekranu Profil. Praca w
szkole jest codzienną czynnością, a nie ustawieniem konta, więc ma własną
zakładkę.

Utrata dostępu do szkoły (odebranie lub zawieszenie zatrudnienia) usuwa
zakładkę razem z dostępem, a aplikacja mówi wprost, co się stało, zamiast
pokazywać cudze dane pod tym samym ekranem.

## Powiadomienia

Na ikonie powiadomień pojawia się liczba nieprzeczytanych. Zero nie rysuje
żadnego znacznika, a liczby powyżej 99 pokazują się jako `99+`, bo dokładna
wartość niczego już wtedy nie zmienia. Licznik znika, gdy powiadomienia zostaną
przeczytane, bez potrzeby ponownego wchodzenia na ekran.

## Więcej

Ekran **Więcej** to lista pozycji, których pasek nie pomieścił. Panel web pokazuje
je w wysuwanej szufladzie; na telefonie jest to zwykły ekran, bo taki jest
natywny kształt tej samej czynności. Pozycja jest zawsze w dokładnie jednym
miejscu: albo na pasku, albo tutaj.

## Wysokość ekranu

Ekran wewnątrz zakładki nie dokłada własnego marginesu na dole. Pasek zakładek
rezerwuje ten obszar sam, więc drugi taki margines pojawiał się jako pusty pas w
kolorze tła nad paskiem i zabierał wysokość treści.
