# Pracownicy szkoly

Pozwala szkole zarzadzac swoja kadra - przegladac zespol, sprawdzac szczegoly
pracownikow, przyjmowac nowe osoby i pilnowac, kto czym moze zarzadzac w panelu.
Modul jest w panelu szkoly w sekcji **Pracownicy**, w zakladkach **Zespol**,
**Zgloszenia** i **Obciazenie**.

Dostep jest osobno kontrolowany - czesc czlonkow zespolu moze tylko przegladac
kadre, a dopiero wyzsze uprawnienia pozwalaja zarzadzac pracownikami i
rozpatrywac zgloszenia o dolaczenie. Osoba bez prawa do podgladu kadry w ogole
nie widzi tego modulu.

## Kogo widac na liscie zespolu

Wlasciciel, manager i biuro widza cala kadre szkoly. Pracownik, ktory wylacznie
uczy, widzi **wylacznie siebie** - takze w wyszukiwarce, na karcie pracownika i w
zestawieniu obciazenia instruktorow. Prowadzenie jazd nie jest powodem do
ogladania danych kontaktowych kolegow; jesli szkola nada instruktorowi podglad
kadry, dostaje wlasny wiersz, a nie caly zespol.

Pracownik z recznie zlozonym zestawem uprawnien, ktory nie jest ani instruktorem,
ani rola biurowa (np. koordynator z samym podgladem kadry), widzi cala kadre - to
znaczenie, ktore uprawnienie „Kadra" mialo od poczatku.

## Zespol

Lista wszystkich pracownikow szkoly. Nad lista widac, ilu jest pracownikow i ile
zgloszen czeka na rozpatrzenie. Wyniki mozna zawezac i uporzadkowac:

- **wyszukiwanie** po imieniu, nazwisku lub adresie e-mail,
- **rola** - np. instruktor albo inna rola w szkole,
- **status** pracownika (np. aktywny),
- **poziom dostepu** - filtr po zakresie przyznanych uprawnien,
- **sortowanie** listy.

Kazdy wiersz pokazuje pracownika w skrocie: imie i nazwisko, role, status, dane
kontaktowe i date dolaczenia do szkoly. Jesli sa oczekujace zgloszenia, a
uzytkownik moze je rozpatrywac, nad lista pojawia sie przypomnienie z przejsciem
do zakladki **Zgloszenia**.

## Szczegoly pracownika

Profil pojedynczego pracownika zbiera to, co szkola o nim wie. Zakres zalezy od
roli - dla instruktora widac przede wszystkim jego prace z kursantami:

- **podsumowanie** - liczba aktywnych kursantow, nadchodzace jazdy i kategorie, ktorych uczy,
- **kursanci** - lista przypisanych kursantow z przejsciem do ich profili,
- **jazdy** - nadchodzace i historyczne lekcje z oznaczeniem statusu,
- **kontakt** - e-mail i opcjonalnie telefon,
- **uprawnienia** - co dana osoba moze robic w panelu, pokazane jako lista przyznanych dostepow,
- **dostepnosc** - tygodniowy grafik oraz wyjatki od niego, w tym urlopy i inne odstepstwa.

Szczegoly pracownika sluza do podgladu. Sam grafik dostepnosci ustawia sie w
module dostepnosci szkoly, a nie na profilu pracownika.

## Uprawnienia i waznosci instruktora

Karta pracownika pokazuje terminy, po ktorych instruktor przestaje moc uczyc:
**badania lekarskie**, **badania psychologiczne** i **legitymacja instruktora**.
Kazdy termin ma status: wazny, konczacy sie w ciagu 30 dni albo po terminie.
Termin, ktorego szkola nie prowadzi, jest opisany jako nieprowadzony - to inna
informacja niz „po terminie".

Osoba z prawem do zarzadzania uprawnieniami kadry **wpisuje i zmienia** te
terminy z tej samej karty; puste pole zapisuje sie jako „nieprowadzony". W
odroznieniu od edycji uprawnien i oddzialow nizej, wlasnych terminow tutaj
**nie blokuje sie** - to zapis stanu faktycznego, a nie przyznanie dostepu,
wiec jednoosobowa szkola (wlasciciel-instruktor) moze prowadzic wlasne terminy
bez drugiego administratora.

Konczace sie terminy trafiaja do **skrzynki spraw operacyjnych** tak samo jak
terminy pojazdow, wiec biuro widzi je razem z reszta zaleglosci zamiast szukac
po kartach pracownikow.

## Zgloszenia i dolaczanie do szkoly

Nowi pracownicy dolaczaja do szkoly **kodem dolaczenia** - szkola przekazuje im
swoj kod, a oni wysylaja zgloszenie o dolaczenie. Kod jest widoczny na tej
zakladce, gotowy do udostepnienia.

Zakladka **Zgloszenia** zbiera osoby czekajace na akceptacje. Przy kazdym
zgloszeniu widac imie, nazwisko, e-mail, telefon i date wyslania. Szkola moze
**zatwierdzic** albo **odrzucic** kazde zgloszenie. Rozpatrywanie zgloszen jest
dostepne tylko dla osob z prawem do zarzadzania kadra.

Zatwierdzenie **wymaga wybrania zestawu uprawnien** - Instruktor, Sekretariat
albo Pelny dostep. Nic nie jest zaznaczone z gory: dostep jest decyzja, a nie
domyslna wartoscia, wiec bez wyboru nie da sie zatwierdzic. Wybrany zestaw
obowiazuje od razu i mozna go pozniej zmienic w szczegolach pracownika.

Osoba, której członkostwo w tej szkole zostało wcześniej zakończone, nie może
wrócić tym samym kodem: zgłoszenie jest odrzucane od razu przy wysyłce, zanim
trafi do kolejki oczekujących, a komunikat mówi jej, że musi skontaktować się
bezpośrednio ze szkołą. Zakończenie członkostwa jest stanem końcowym (patrz
„Zawieszenie i zakończenie członkostwa" niżej), więc produkt nie pozwala obejść
go nowym zgłoszeniem.

## Zmiana uprawnien pracownika

Na karcie pracownika osoba z prawem do zarzadzania uprawnieniami kadry moze
**zmienic jego zestaw uprawnien**: klucz po kluczu albo jednym kliknieciem
przez preset (Instruktor, Sekretariat, Pelny dostep, Bez uprawnien). Preset
tylko wypelnia formularz - zapisuja sie same uprawnienia, wiec po presecie
mozna dowolnie dobrac pojedyncze pozycje.

Zmiana obowiazuje **od razu** i zostawia wpis w historii czlonkostwa: kto,
kiedy i co zmienil.

Dwie rzeczy sa niemozliwe:

- **nadanie uprawnienia, ktorego samemu sie nie ma** - odmowa nazywa brakujace
  uprawnienie;
- **zmiana wlasnych uprawnien** - jedno klikniecie dzieli od zamkniecia sobie
  dostepu do wlasnej szkoly, a nie ma gwarancji, ze jest druga osoba, ktora to
  cofnie. Swoj zestaw zmienia ktos inny z prawem do kadry.

## Zawieszenie i zakończenie członkostwa

Na karcie pracownika osoba z prawem do zarządzania uprawnieniami kadry widzi
status członkostwa i, poza własnym profilem, może go zmienić:

- **zawiesić** aktywne członkostwo - odwracalne, dostęp można później
  przywrócić;
- **przywrócić dostęp** zawieszonej osobie;
- **zakończyć członkostwo** - nieodwracalne, jedyny status, z którego nie ma
  powrotu.

Każda zmiana wymaga potwierdzenia, działa **od razu** i zostawia wpis w
historii członkostwa, tak samo jak zmiana uprawnień. Szkoła, która rozstaje
się z pracownikiem, kończy w ten sposób jego członkostwo z tego samego
miejsca, z którego wycofuje ofertę albo pojazd - samo odebranie uprawnień
(preset „Bez uprawnień") zostawia go aktywnym członkiem zespołu.

Ta sama odmowa, co przy edycji uprawnień, chroni tu przed drugą drogą do
tego samego skutku: **nikt nie zawiesi ani nie zakończy członkostwa
ostatniej osoby w szkole z pełnym dostępem**, jeśli w szkole nie ma nikogo
innego aktywnego z pełnym zakresem. Bez tej odmowy kolega bez ani jednego
uprawnienia ponad własne mógłby ten sam skutek osiągnąć nie edytując
uprawnień wcale, tylko zawieszając albo kończąc członkostwo - a zakończenie
jest nieodwracalne.

## Historia zmian członkostwa

Wpis, który zmiana uprawnień i zmiana statusu zostawiają w historii
członkostwa, jest czytelny na karcie pracownika, w sekcji „Historia zmian
członkostwa": kto zmienił, kiedy i co (status albo które uprawnienia zostały
nadane, a które odebrane). Sekcję widzi ta sama osoba, która może edytować
uprawnienia kadry - to ten sam krąg, który zadaje pytanie „kto mi to zabrał?"
i potrzebuje na nie odpowiedzi bez zaglądania do bazy danych.

## Cofniecie dostepu a aplikacja mobilna

Cofniecie albo zawieszenie czlonkostwa dziala natychmiast po stronie serwera, ale
telefon moze jeszcze przez chwile pokazywac dane szkoly z pamieci. Aplikacja
mobilna reaguje przy **najblizszym zadaniu**: odmowa z ekranu szkoly kaze jej
przeczytac liste szkol od nowa. Jesli szkoly juz na niej nie ma, aplikacja
kasuje jej dane z pamieci, wraca do centrum pracy i pisze wprost, ze dostep
zostal cofniety.

Uzytkownik **nie jest wylogowywany** - strata jednej szkoly to zmiana kontekstu,
a nie koniec sesji. Jesli pracuje w kilku szkolach, przechodzi do nastepnej.

Nie da sie nadac uprawnien, ktorych sie samemu nie ma - proba konczy sie
odmowa z nazwa brakujacego uprawnienia. Kod dolaczenia jest wspolnym sekretem i
sam z siebie nie daje zadnego dostepu; gdyby zatwierdzenie moglo wykroczyc poza
zakres zatwierdzajacego, wyciek kodu stalby sie droga do pelnych uprawnien.

## Obciazenie instruktorow

Zakladka **Obciazenie** pokazuje tygodniowe zestawienie aktywnych instruktorow
szkoly, jeden wiersz na instruktora: kategorie, ktorych uczy, dostepnosc w
godzinach, juz zaplanowane jazdy, wolne godziny (dostepnosc pomniejszona o
zaplanowane jazdy) oraz liczbe kursantow w jego kolejce. Celem jest szybka
decyzja, komu przypisac nowego kursanta w danym tygodniu.

Widok dziala tydzien po tygodniu - nawigacja pozwala przejsc do poprzedniego
lub nastepnego tygodnia albo wrocic do biezacego; wybrany zakres dat jest
widoczny w naglowku. Dostep do zakladki maja te same osoby, ktore widza liste
**Zespol**.

## Uprawnienia pracownikow

Kazdy pracownik ma wlasny zakres dostepu do panelu szkoly. Uprawnienia sa
przyznawane osobno dla poszczegolnych obszarow - inaczej dla kadry, inaczej dla
cennika, finansow czy pozostalych modulow - i osobno decyduja o tym, czy ktos
dany obszar tylko widzi, czy takze moze go edytowac. Na profilu pracownika widac
aktualnie przyznane dostepy, dzieki czemu szkola wie, kto czym moze zarzadzac.

## Kadra w aplikacji mobilnej

Lista kadry prowadzi do profilu pracownika. Profil pokazuje trzy rzeczy w
kolejności, w jakiej bywają powodem jego otwarcia: kto to jest i jak się z nim
skontaktować, **czy jego dokumenty wciąż pozwalają uczyć** (badanie lekarskie,
badanie psychologiczne, legitymacja instruktora, data po terminie jest
wyróżniona), oraz co ta osoba może robić w szkole.

Dostęp jest przedstawiony **obszarami, nie kluczami**. Mapa uprawnień ma 35
pozycji i telefon, który wypisuje 35 wierszy, nie odpowiada na żadne pytanie.
Właściciel pyta grubiej: których części szkoły ta osoba dotyka i czy może tam
zmieniać, czy tylko patrzeć.

Zmiana dostępu na telefonie to **nadanie całej roli**, nie odhaczanie
pojedynczych uprawnień. Panel na komputerze zostaje miejscem na wyjątki.
Telefon wysyła **nazwę roli**, a nie mapę uprawnień: rozwiązuje ją backend ze
swojego rejestru, więc aplikacja nie nosi drugiej kopii polityki. Rola
**zastępuje cały dotychczasowy dostęp** danej osoby, także ten nadany
pojedynczo, i ekran mówi to przed kliknięciem.

Trzy odmowy należą do backendu i ekran ich nie udaje: **nikt nie zmienia
własnych uprawnień** (przy własnym profilu akcji nie ma, z wyjaśnieniem
dlaczego), **nikt nie nadaje więcej, niż sam ma**, i **nikt nie odbiera
ostatniej osobie w szkole pełnego dostępu** - jeśli edytowana osoba ma dziś
pełny zakres i w szkole nie ma nikogo innego aktywnego z pełnym zakresem, taka
zmiana jest odrzucana, żeby szkoła nie została bez nikogo, kto mógłby to
cofnąć. Wszystkie trzy są nadal egzekwowane po stronie serwera, bo ukryty
przycisk nie jest zabezpieczeniem.

Rola nie jest zapisywana jako rola. Prawdą są uprawnienia (ABAC-05), więc
profil nie twierdzi, że ktoś "jest instruktorem", pokazuje, co ta osoba
faktycznie może.
