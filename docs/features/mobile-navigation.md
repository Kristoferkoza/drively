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
Start, Praca, Kursy, Powiadomienia. W „Więcej" zostają Teoria i Profil.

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
