# Finanse szkoly

Panel finansowy daje szkole podglad przychodow, platnosci kursantow i rozliczen
z platforma. Strona: **Panel szkoly > Finanse**.

## Przeglad

Zakladka startowa pokazuje finanse szkoly w jednym miejscu:

- podsumowanie przychodow,
- przychody miesiac po miesiacu,
- przychody w podziale na kategorie kursow,
- kwoty zalegle (jeszcze nierozliczone),
- skrocone rozliczenie z platforma.

## Platnosci

Pelna lista platnosci kursantow za kursy. Kazda platnosc ma swoj status:

- oplacona - platnosc zakonczona sukcesem,
- czesciowo zwrocona - czesc wplaty wrocila do kursanta,
- zwrocona - cala wplata wrocila do kursanta,
- nieudana - platnosc sie nie powiodla,
- brak platnosci - nie ma zapisu platnosci dla danego zapisu na kurs (przydatne do audytu).

Zwroty wykonane w systemie platnosci (reklamacje, korekty) sa od razu widoczne
po stronie szkoly: status platnosci sie zmienia, przychody i "nalezne szkole"
licza sie netto (po odjeciu zwrotow), a zwrocona kwota wraca do naleznosci
kursanta. Dzieki temu podsumowanie i rozliczenie z platforma pokazuja te same
liczby - bez sprzecznosci z checkoutem.

Liste mozna zawezac po kursancie, kategorii, statusie i dacie. Wyniki mozna
wyeksportowac do pliku CSV - eksport obejmuje wszystkie platnosci pasujace do
ustawionych filtrow (z osobna kolumna "Zwrocono"), a nie tylko te widoczne na
biezacej stronie.

## Rozliczenia

Zakladka pokazuje rozliczenia szkoly z platforma: wyplaty od operatora platnosci
i pojedyncze transakcje rozliczeniowe.

## Oferta

Miejsce, w ktorym szkola zarzadza tym, co i za ile sprzedaje:

- cennik kursow,
- uslugi szkoly,
- zamowienia uslug.

## Kto ma dostep

Przychody, platnosci i rozliczenia widza pracownicy z dostepem do finansow.
Cennik i uslugi szkoly widza pracownicy z dostepem do oferty. Pracownik z
dostepem tylko do oferty trafia od razu do cennika, bez podgladu przychodow.
Nikt nie widzi zakladek, ktorych nie moze otworzyc.

## Trzy rozne "rozliczenia"

Slowo "rozliczenie" znaczylo w panelu trzy rozne rzeczy naraz. Kazde ma teraz
wlasna nazwe i wlasne miejsce:

- **Jazdy do rozliczenia** (Lekcje) - jazdy, ktore sie odbyly i czekaja na
  domkniecie dokumentacji. Nie chodzi o pieniadze.
- **Wyplaty z Drively** (Finanse) - pieniadze, ktore platforma przekazuje
  szkole po platnosciach kursantow.
- **Wyplaty instruktorow** (Finanse) - pieniadze, ktore szkola placi wlasnym
  instruktorom za przejechane godziny.

Kierunek pieniedzy jest inny w kazdym przypadku, wiec wspolna nazwa
kosztowala biuro chwile zastanowienia za kazdym wejsciem.

## Rozliczenie instruktorow

Zakladka **Finanse > Rozliczenia** pokazuje, ile godzin przejezdzil kazdy
instruktor w wybranym okresie i ile mu za to przysluguje. Liczone sa wylacznie
jazdy **zrealizowane** - zaplanowane i odwolane nie sa praca.

Stawke godzinowa ustala sie **per instruktor**, bo tak umawiaja sie szkoly.
Ustala ja osoba z dostepem do zarzadzania finansami.

Gdy stawki nie uzgodniono, rozliczenie pokazuje godziny i mowi wprost **"brak
ustalonej stawki"**. Zero w tym miejscu znaczyloby "nic nie jestesmy winni", co
jest zupelnie inna informacja.

**Kwoty widzi tylko osoba z dostepem do finansow.** Kierownik sprawdzajacy, kto
ile jezdzil, widzi godziny; zarobki kolegi to nie jest informacja, ktora
potrzebuje do tej pracy.
