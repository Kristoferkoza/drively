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

Dla **kursanta** daje to: Start, Kursy, Kalendarz, Powiadomienia. W „Więcej"
zostaje Teoria i Profil.

Kalendarz wszedł na pasek w `L26-MOB-D01` i wypchnął z niego Teorię. Jego
miejsce w kolejności (między Kursami a Teorią) zostało ustalone wtedy, gdy był
jeszcze zapowiedzią, więc zbudowanie go jest tym, na co ta decyzja czekała, a
nie przestawieniem paska przy okazji.

Dla **pracownika szkoły** (aktywne zatrudnienie w co najmniej jednej szkole):
Start, Praca, Kursy, Powiadomienia. W „Więcej" zostaje reszta.

## Każda pozycja menu ma swój ekran

Menu wymienia **wszystkie** możliwości produktu i od `L26-MOB-E01` każda z nich
prowadzi do działającego ekranu. Wcześniej pozycje bez wersji mobilnej były
opisane w „Więcej" jako **w przygotowaniu** i otwierały wspólny ekran mówiący, że
dana część działa już w panelu na komputerze. Wyszukiwarka wyszła z tej grupy w
`L26-DISC-04`, Mój kalendarz w `L26-MOB-D01`, a Strefa kierowcy była ostatnia,
więc razem z nią zniknął sam mechanizm zapowiedzi.

Powodem, dla którego zapowiedziane pozycje w ogóle były w menu, jest to, że
pominięcie ich czyta się jak „ten produkt nie ma Strefy kierowcy", a nie
„jeszcze jej tu nie przenieśliśmy". Gdyby kolejna możliwość produktu wyprzedziła
swój ekran mobilny, ta sama zasada obowiązuje ponownie: pozycja jest w menu i
mówi wprost, gdzie działa.

Test `every destination has a screen` pilnuje tego, co wcześniej trzymała flaga
`planned`: każda pozycja rejestru nawigacji musi mieć plik trasy pod
`app/(app)/(tabs)/`. Wpis bez ekranu psuje bramkę, zamiast po cichu rejestrować
zakładkę prowadzącą donikąd.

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

Pod listą szuflada w panelu web ma przełącznik motywu oraz Regulamin, Politykę
prywatności i Zgłoś problem, każdy w osobnym wierszu wysokim na kciuk (44 px).
Na samym dole pokazuje, kto jest zalogowany, i przycisk „Wyloguj się”. Przycisk
„Więcej” jest więc na pasku zawsze, także gdy wszystkie pozycje mieszczą się na
pasku.

## Wysokość ekranu

Ekran wewnątrz zakładki nie dokłada własnego marginesu na dole. Pasek zakładek
rezerwuje ten obszar sam, więc drugi taki margines pojawiał się jako pusty pas w
kolorze tła nad paskiem i zabierał wysokość treści.

## Mój kalendarz

Jeden widok na wszystko, co czeka tę osobę, **we wszystkich szkołach naraz**:
jazdy kursanta, wolne terminy do rezerwacji, a gdy ta sama osoba również uczy,
jej grafik instruktora. Łączy je backend, bo tylko on zna wszystkie
przynależności; telefon pytałby każdą szkołę osobno i i tak nie wiedziałby, kiedy
przestać.

Okno to **dwa tygodnie do przodu**. Backend odmawia zakresu dłuższego niż 31 dni,
a telefon jest listą, nie kalendarzem ściennym: pytanie brzmi „co dalej", a
miesiąc do przewijania jest inną i gorszą odpowiedzią.

Warstwy oznaczone przez backend jako tło (wolne terminy, dostępność szkoły, jej
godziny niedostępne) są **domyślnie schowane**, a przełącznik mówi, ile pozycji
trzyma. Puste dwa tygodnie i czterdzieści schowanych wolnych godzin nie mogą
wyglądać tak samo.

Wiersz jazdy własnego kursu prowadzi do tego kursu, gdzie **odwołanie i
odpowiedź na propozycję już mieszkają**. Kalendarz świadomie nie dorabia sobie
własnych kopii tych przycisków: dwa miejsca do odwołania jednej jazdy to dwa
miejsca, w których można pomylić treść potwierdzenia.

Wiersz bez kursu (cudzy grafik, wolny termin) **nie wygląda na klikalny**, bo
nie prowadzi donikąd.

## Strefa kierowcy

Zakładka prowadzi do trzech list: **Materiały**, **Aktualności prawne** i
**Zapisane**. To świadomie mniej niż w panelu web. Na telefon przeniesione
zostało to, co się czyta; moderacja, zgłaszanie treści i narzędzia autorskie
zostają na komputerze, bo żadna z tych czynności nie jest robiona na przystanku
(`L26-MOB-E01`).

Wiersz listy odpowiada na inne pytanie w zależności od rodzaju wpisu. Przy
materiale liczy się, ile czasu zajmie: typ, liczba minut i kategoria. Przy
aktualności prawnej liczy się, od kiedy obowiązuje i kto ją opisał. Jedna wspólna
linia „autor, data" nie odpowiadałaby na żadne z tych dwóch pytań.

Wyszukiwanie pyta backend, a nie wczytaną stronę: lista jest ograniczona do stu
pozycji, więc filtrowanie na telefonie przeszukiwałoby pierwszą setkę i po cichu
pomijało resztę.

Płatny materiał, do którego czytelnik nie ma dostępu, przychodzi z backendu z
treścią podmienioną na zapowiedź. Ekran mówi to wprost i kieruje do panelu, bo
zakupu materiału nie da się dokończyć w aplikacji. Bez tego zdania czytelnik
widzi dwa zdania i żadnego powodu, dla którego materiał jest tak krótki.

**Zapisać można wyłącznie materiał.** Backend zawęża trasę zapisu do materiałów
edukacyjnych i na aktualność prawną odpowiada 404, więc przycisk jest tylko przy
materiale. To nie jest kwestia gustu: przycisk przy aktualności byłby akcją,
która nie może się udać.

Przycisk idzie za odpowiedzią serwera, nie za dotknięciem: `isSaved` przychodzi
z ponownie pobranego wpisu, więc nieudane żądanie zostawia czytelnika przy
prawdzie zamiast przy zakładce, której nie ma. Lista **Zapisane** ma własny
endpoint, bo backend nie zna filtra `saved=1` na liście wpisów.
