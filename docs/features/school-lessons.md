# Lekcje jazdy

Modul lekcji laczy w jednym miejscu umawianie, prowadzenie i dokumentowanie jazd
praktycznych. Szkola i instruktor pracuja z panelu szkoly (**Szkoly > Lekcje**),
a kursant umawia i sledzi swoje jazdy w sekcji **Moje kursy**.

## Widok lekcji w szkole

Panel lekcji szkoly jest podzielony na zakladki:

- **Przeglad** - podsumowanie z licznikami i skrotami do pozostalych zakladek.
- **Nadchodzace** - lista zaplanowanych lekcji z filtrami; mozna zawezic do dzis, jutro albo najblizszych 7 dni, szukac po imieniu, nazwisku lub e-mailu kursanta oraz filtrowac po kategorii prawa jazdy.
- **Kalendarz** - grafik instruktora. Instruktor widzi swoj wlasny grafik; pracownik z szerszymi uprawnieniami moze wybrac, ktorego instruktora oglada.
- **Rozliczenia** - minione lekcje, ktore czekaja na zamkniecie (oznaczenie jako zakonczona albo nieobecnosc). Zakladka jest widoczna tylko dla instruktorow i pracownikow zarzadzajacych lekcjami.
- **Przeszle** - historia lekcji zakonczonych, odwolanych, nieobecnosci i starszych zaplanowanych.

## Umawianie lekcji przez szkole

Szkola umawia lekcje w oknie planowania. Najpierw wybiera **zrodlo lekcji** -
aktywny kurs kursanta albo wykupione **saldo godzin** (jazdy bez kursu). Potem
wskazuje instruktora, pojazd, date i czas trwania jazdy (zwykle 60, 90 lub 120
minut).

- **Podpowiedzi wolnych terminow** - zamiast recznie porownywac grafiki, szkola widzi gotowa liste realnie wolnych okienek wybranego instruktora. Lista uwzglednia godziny pracy szkoly i instruktora, jego urlopy i dodatkowe terminy oraz zajete juz lekcje instruktora, pojazdu i kursanta. Klikniecie podpowiedzi wstawia date i godzine; godzine mozna tez wpisac recznie.
- **Dopasowanie do kategorii** - do wybranej kategorii da sie przypisac tylko instruktora i pojazd, ktore ja obsluguja. Jesli nie ma pasujacego instruktora ani aktywnego pojazdu, lekcji nie da sie zapisac.
- **Temat i miejsce startu** - do lekcji mozna dopisac temat oraz miejsce i notatke o miejscu rozpoczecia (np. plac manewrowy). Miejsce startu widac potem na liscie lekcji i na karcie kursanta.
- **Kolizje** - jesli termin sie nie zgadza, system pokazuje przy odpowiednim polu, co jest zajete: instruktor, pojazd albo kursant ma juz lekcje w tym czasie, albo zabraklo godzin praktyki. Ostateczna kontrola odbywa sie przy zapisie, wiec dwie osoby nie zarezerwuja tego samego okienka.

## Propozycje terminow

Zamiast od razu planowac jazde, szkola moze wyslac ja jako **propozycje terminu**.
Taka lekcja czeka na decyzje kursanta i juz blokuje instruktora, pojazd oraz
godziny praktyki, zeby termin nie zostal zajety podwojnie. Propozycja musi
zaczynac sie pozniej niz za 24 godziny, aby kursant mial czas na odpowiedz.

Kursant widzi propozycje z terminem waznosci i moze ja **potwierdzic** albo
**odrzucic**. Potwierdzona propozycja staje sie zaplanowana lekcja, odrzucona
zwalnia termin. Propozycja bez odpowiedzi wygasa na 24 godziny przed planowanym
startem.

## Wolne terminy i grafik instruktora

Kalendarz instruktora pokazuje jego lekcje, wolne terminy do rezerwacji, bloki
niedostepnosci i tlo z jego dostepnoscia. Instruktor (lub szkola) przygotowuje
**wolne terminy**, ktore kursant moze potem sam zarezerwowac:

- **Reczne dodawanie** - z pustego miejsca w kalendarzu mozna utworzyc pojedynczy wolny termin; formularz podpowiada standardowy zakres i od razu pokazuje, czy termin miesci sie w dostepnosci, czy koliduje z inna pozycja.
- **Generowanie slotow** - dla wybranego zakresu dat instruktor tworzy wolne terminy hurtowo. Najpierw widzi **podglad** propozycji pogrupowanych po dniach (sloty 60, 90 i 120 minut, z priorytetem preferowanej dlugosci jazdy), moze je edytowac, dodawac, kopiowac na kolejny dzien lub usuwac, a dopiero potem zapisuje. Nic nie zapisuje sie przed zatwierdzeniem.
- **Diagnostyka dni** - podglad tlumaczy, dlaczego dany dzien nie dostal terminow albo ma luki: brak dostepnosci, dzien calkowicie zablokowany, dzien przeszly, za krotki zakres albo blokada przez lekcje, niedostepnosc lub istniejacy slot.
- **Zastepowanie wolnych terminow** - opcjonalnie mozna zastapic dotychczasowe wolne, przyszle terminy nowymi, zeby w kalendarzu nie zostawaly nieaktualne okienka. Termin zajety juz lekcja nigdy nie zostaje usuniety.

Instruktor ustawia tez swoja **preferowana dlugosc jazdy** (60, 90 lub 120 minut),
od ktorej startuje generator.

## Rezerwacja lekcji przez kursanta

Kursant aktywnego kursu moze sam zarezerwowac jazde u przypisanego instruktora.
Widzi przygotowane przez niego wolne terminy, moze je filtrowac po dlugosci (60,
90 lub 120 minut) i wybrac konkretne okienko - pojazd i dokladny czas sa juz
przypisane do terminu. Ten sam widok jest dostepny jako kalendarz, gdzie kursant
widzi swoje jazdy i wolne terminy obok siebie.

Kursant nie zarezerwuje wiecej godzin, niz zostalo mu w kursie - juz zaplanowane i
zaproponowane jazdy pomniejszaja dostepna pule. Jesli kurs nie ma aktywnego
przypisanego instruktora, samodzielna rezerwacja jest niedostepna.

## Prowadzenie i dokumentowanie lekcji

Po lekcji szkola dokumentuje jej przebieg:

- **Zakonczona** - jazda sie odbyla; dopiero wtedy zuzywaja sie godziny praktyki.
- **Nieobecnosc** - kursant sie nie stawil. Nieobecnosci nie mozna pozniej oznaczyc jako zakonczonej.
- **Przelozenie** - zaplanowana lekcje lub propozycje mozna przeniesc na inny termin; stary termin zostaje zwolniony, a w jego miejsce powstaje nowy z tym samym statusem.
- **Odwolanie** - zaplanowana lekcje lub propozycje mozna odwolac, co zwalnia termin i zarezerwowane godziny.

Kazda lekcja ma czytelny status: do potwierdzenia (propozycja), zaplanowana,
zakonczona, odwolana, nieobecnosc albo wygasla.

## Saldo godzin praktyki

- **Godziny w ramach kursu** - lekcje kursowe rezerwuja pozostale godziny praktyki juz w chwili umawiania, wiec ani szkola, ani kursant nie zaplanuja wiecej jazd, niz przewiduje kurs. Godziny wliczaja sie ostatecznie dopiero po zakonczeniu lekcji.
- **Saldo godzin bez kursu** - jazdy doszkalajace nie wymagaja zakladania kursu. Po zakupie odpowiedniej uslugi kursant dostaje **saldo godzin**, z ktorego szkola umawia pojedyncze lekcje. Saldo pokazuje godziny dostepne, zarezerwowane i zuzyte. Zaplanowane lekcje i propozycje rezerwuja godziny, ale zuzywaja je dopiero po zakonczeniu jazdy; odwolanie lub przelozenie zwalnia rezerwacje. Lekcje z salda sa oznaczone plakietka **Saldo godzin**.
