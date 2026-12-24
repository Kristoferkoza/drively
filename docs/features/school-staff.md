# Pracownicy szkoły

Pozwala szkole zarządzać swoją kadrą - przeglądać zespół, sprawdzać szczegóły
pracowników, przyjmować nowe osoby i pilnować, kto czym może zarządzać w panelu.
Moduł jest w panelu szkoły w sekcji **Pracownicy**, w zakładkach **Zespół**,
**Zgłoszenia** i **Obciążenie**.

Dostęp jest osobno kontrolowany - część członków zespołu może tylko przeglądać
kadrę, a dopiero wyższe uprawnienia pozwalają zarządzać pracownikami i
rozpatrywać zgłoszenia o dołączenie. Osoba bez prawa do podglądu kadry w ogóle
nie widzi tego modułu.

Osoba, która wysłała prośbę o dołączenie, widzi ją na **stronie głównej** jako
osobny blok („Szkoła jeszcze nie rozpatrzyła Twojej prośby”, szkoła, miasto i
data wysłania) aż do decyzji szkoły; sama decyzja przychodzi powiadomieniem.
Przycisk bloku „Sprawdź prośbę” (przy kilku „Sprawdź prośby”) otwiera sekcję
**Prośby o dołączenie** na stronie wyboru szkoły (`/szkoly#prosby-o-dolaczenie`),
a nie samą listę szkół.

Nowa prośba powiadamia od razu każdą osobę, która może ją rozpatrzyć („Nowa prośba o dołączenie do kadry”, z linkiem do listy oczekujących). Ponowne wysłanie tego samego kodu nie powiadamia drugi raz. Dopóki prośba czeka, jest też sprawą w skrzynce Operacji, z liczbą dni od wysłania.

## Kogo widać na liście zespołu

Właściciel, manager i biuro widzą całą kadrę szkoły. Pracownik, który wyłącznie
uczy, widzi **wyłącznie siebie** - także w wyszukiwarce, na karcie pracownika i w
zestawieniu obciążenia instruktorów. Prowadzenie jazd nie jest powodem do
oglądania danych kontaktowych kolegów; jeśli szkoła nada instruktorowi podgląd
kadry, dostaje własny wiersz, a nie cały zespół.

Pracownik z ręcznie złożonym zestawem uprawnień, który nie jest ani instruktorem,
ani rola biurowa (np. koordynator z samym podglądem kadry), widzi całą kadrę - to
znaczenie, które uprawnienie „Kadra" miało od początku.

## Zespół

Lista wszystkich pracowników szkoły. Nad listą widać, ilu jest pracowników i ile
zgłoszeń czeka na rozpatrzenie. Wyniki można zawężać i uporządkować:

- **wyszukiwanie** po imieniu, nazwisku lub adresie e-mail; kilka wpisanych słów musi trafić każde w któreś z tych pól, więc imię i nazwisko razem znajdują tę samą osobę co samo nazwisko,
- **rola** - np. instruktor albo inna rola w szkole,
- **status** pracownika (np. aktywny),
- **poziom dostępu** - filtr po zakresie przyznanych uprawnień,
- **sortowanie** listy.

Każdy wiersz pokazuje pracownika w skrócie: imię i nazwisko, rolę, status, dane
kontaktowe i datę dołączenia do szkoły.

Kolumna **Status** pokazuje pełny status członkostwa tym samym słowem i kolorem
co karta członkostwa w szczegółach pracownika: „Zaproszony”, „Oczekujący”,
„Aktywny”, „Zawieszony” albo „Dostęp zakończony”. Zawieszenie, które da się
cofnąć, nie wygląda więc jak trwałe zakończenie. Filtr „Nieaktywni” nadal zbiera
oba te stany. Aplikacja mobilna używa tych samych słów i kolorów: na liście kadry
oznacza każdego, kto nie jest aktywny, a profil pracownika podaje status w
nagłówku. Jeśli są oczekujące zgłoszenia, a
użytkownik może je rozpatrywać, nad listą pojawia się przypomnienie z przejściem
do zakładki **Zgłoszenia**.

## Szczegóły pracownika

Profil pojedynczego pracownika zbiera to, co szkoła o nim wie. Zakres zależy od
roli - dla instruktora widać przede wszystkim jego pracę z kursantami:

- **podsumowanie** - liczba aktywnych kursantów, nadchodzące jazdy i kategorie, których uczy. Obie liczby obejmują cały zbiór, a nie tylko pokazany podgląd: aktywny kursant to ten sam kursant, którego liczą pulpit, powiązania i obciążenie (przypisany na stałe albo prowadzony w zastępstwie, na otwartym kursie), także jeśli nie miał jeszcze żadnej jazdy,
- **kursanci** - podgląd do ośmiu przypisanych kursantów z przejściem do ich profili,
- **jazdy** - podgląd do ośmiu nadchodzących i ośmiu historycznych lekcji z oznaczeniem statusu. Kursantów i ich liczbę widzi tylko osoba z dostępem do podglądu kursantów, a jazdy i ich liczbę tylko osoba z dostępem do podglądu jazd. Obie listy obejmują wyłącznie to, co czytający widzi na własnych listach kursantów i jazd: biuro jednego oddziału nie zobaczy na karcie instruktora kursantów ani jazd z drugiego oddziału, w którym ten instruktor też uczy,
- **kontakt** - e-mail i opcjonalnie telefon: numer stoi cyframi, do skopiowania, a obok niego przycisk „Zadzwoń”,
- **uprawnienia** - co dana osoba może robić w panelu, pokazane jako lista przyznanych dostępów,
- **dostępność** - tygodniowy grafik oraz wyjątki od niego, w tym urlopy i inne odstępstwa.

Szczegóły pracownika służą do podglądu. Sam grafik dostępności ustawia się w
module dostępności szkoły, a nie na profilu pracownika.

## Kategorie i numer ewidencyjny instruktora

Karta pracownika ma sekcję **Kategorie i numer ewidencyjny**. Kategorie mówią,
których kategorii prawa jazdy dana osoba uczy: planowanie jazdy i przypisanie
kursanta pokazują instruktora tylko dla nich, więc w nowej szkole bez kategorii
żadnej jazdy nie da się zaplanować. Numer ewidencyjny instruktora trafia na
kartę zajęć i bez niego karty nie da się uzupełnić.

Wpisuje je i zmienia właściciel albo osoba z uprawnieniem do edycji kadry
(„Edycja kadry”), także na własnej karcie, bo w nowej szkole właściciel bywa
jedynym instruktorem. Serwer przyjmuje tylko aktywne kategorie prawa jazdy, bez
powtórzeń, i numer do 64 znaków; puste pola czyszczą wpis. Kategorię usuniętą
instruktorowi sprawdza dopiero następne planowanie albo przypisanie, a jazdy już
zaplanowane zostają bez zmian. Numer już zapisany na zamkniętych kartach zajęć
się nie zmienia, bo karta trzyma jego kopię z chwili jazdy.

Gdy przy planowaniu jazdy dla danej kategorii nie ma instruktora, podpowiedź
„Dodaj instruktora z kategorią B” jest linkiem do listy pracowników, skąd
przechodzi się na kartę instruktora.

## Uprawnienia i ważności instruktora

Karta pracownika pokazuje terminy, po których instruktor przestaje moc uczyć:
**badania lekarskie**, **badania psychologiczne** i **legitymacja instruktora**.
Każdy termin ma status: ważny, kończący się w ciągu 30 dni albo po terminie.
Termin, którego szkoła nie prowadzi, jest opisany jako nieprowadzony - to inna
informacja niż „po terminie".

Lista pracowników ma kolumnę „Najbliższy termin” z jedną plakietką: najbliższy
z prowadzonych terminów wraz z nazwą („Legitymacja za 7 dni”, „Badania lekarskie
po terminie”), a gdy wszystkie są dalej niż 30 dni, „Ważne”. Pracownik bez
żadnego prowadzonego terminu nie ma plakietki, bo puste pole znaczy, że szkoła
go nie prowadzi. Lista widzi te daty w tym samym zakresie co karta pracownika.

Osoba z prawem do zarządzania uprawnieniami kadry **wpisuje i zmienia** te
terminy z tej samej karty; puste pole zapisuje się jako „nieprowadzony". W
odróżnieniu od edycji uprawnień i oddziałów niżej, własnych terminów tutaj
**nie blokuje się** - to zapis stanu faktycznego, a nie przyznanie dostępu,
więc jednoosobowa szkoła (właściciel-instruktor) może prowadzić własne terminy
bez drugiego administratora.

Kończące się terminy trafiają do **skrzynki spraw operacyjnych** tak samo jak
terminy pojazdów, więc biuro widzi je razem z resztą zaległości zamiast szukać
po kartach pracowników.

## Zapis z nieaktualnej karty

Karta pracownika zapamiętuje, w jakim stanie ją otwarto. Zapis dostępu (uprawnienia, zakres danych i oddziały), terminów ważności oraz kategorii i numeru ewidencyjnego odmawia z komunikatem „Ten wpis zmienił się, zanim zapisałeś swoje zmiany.”, jeśli w międzyczasie ktoś inny zmienił tego pracownika. Bez tej odmowy druga osoba przywróciłaby po cichu uprawnienie, które pierwsza właśnie odebrała. Po odmowie wystarczy odświeżyć stronę i zapisać jeszcze raz.

Trzy sekcje karty dzielą jeden znacznik, a każdy zapis odświeża stronę, więc kolejne zapisy z tej samej otwartej karty przechodzą. Odmowę wywoła też zmiana dokonana gdzie indziej, na przykład zmiana statusu członkostwa albo zmiana domyślnej długości jazdy instruktora w kalendarzu. Aplikacja mobilna wysyła ten sam znacznik przy zapisie dostępu i pokazuje tę samą odmowę. Po odmowie wystarczy pociągnąć ekran w dół: karta wczyta bieżący dostęp, a zmiany zaczyna się od niego.

## Zgłoszenia i dołączanie do szkoły

Nowi pracownicy dołączają do szkoły **kodem dołączenia** - szkoła przekazuje im
swój kod, a oni wysyłają zgłoszenie o dołączenie. Kod jest widoczny na tej
zakładce, gotowy do udostępnienia. Zakładka **Zespół** ma w nagłówku stały
przycisk **Zaproś pracownika** dla osoby, która zarządza kadrą: otwiera okno z
tym samym kodem, więc szkoła z samym właścicielem nie szuka drogi do pierwszego
pracownika w zakładce nazwanej od zgłoszeń.

Zakładka **Zgłoszenia** zbiera osoby czekające na akceptacje. Przy każdym
zgłoszeniu widać imię, nazwisko, e-mail, telefon i datę wysłania. Szkoła może
**zatwierdzić** albo **odrzucić** każde zgłoszenie. Rozpatrywanie zgłoszeń jest
dostępne tylko dla osób z prawem do zarządzania kadra.

Zatwierdzenie wymaga wyboru zestawu uprawnień (instruktor, sekretariat albo
pełny dostęp) i nadaje dokładnie ten zestaw, nic domyślnie. Zakres danych idzie
za zestawem, nie za osobnym wyborem: instruktor dostaje „tylko własne", bo jego
klucze sięgają po jego jazdy i kursantów, a sekretariat i pełny dostęp dostają
zasięg osoby zatwierdzającej (całą szkołę albo jej oddziały), bo ich klucze
czytają całą szkołę i obok „tylko własne" byłyby sprzecznością. Nikt nie nadaje
szerszego zasięgu, niż sam ma. Wybrany zestaw jest tylko punktem startowym i nie
jest nigdzie zapisywany: późniejsze zmiany uprawnień i zakresu danych robi się
pojedynczo w sekcji „Dostęp” karty pracownika, i okno zatwierdzania mówi to wprost.

Osoba, której członkostwo w tej szkole zostało wcześniej zakończone, nie może
wrócić tym samym kodem: zgłoszenie jest odrzucane od razu przy wysyłce, zanim
trafi do kolejki oczekujących, a komunikat mówi jej, że musi skontaktować się
bezpośrednio ze szkołą. Zakończenie członkostwa jest stanem końcowym (patrz
„Zawieszenie i zakończenie członkostwa" niżej), więc produkt nie pozwala obejść
go nowym zgłoszeniem.

## Zmiana uprawnień pracownika

Karta „Dostęp" odpowiada na dwa pytania, i to są dwa niezależne pytania:

1. **Czyje dane widzi**: tylko własne, wybrane oddziały albo całą szkołę. Przy
   „wybranych oddziałach" pod spodem wybiera się, o które chodzi.
2. **Co może robić**: uprawnienia pogrupowane po obszarach szkoły. Tam gdzie
   obszar ma podgląd i zarządzanie, jest to **jeden przełącznik o trzech
   stanach** (Brak, Podgląd, Zarządzanie), a nie dwa niezależne przełączniki:
   zarządzanie zawsze obejmuje podgląd, więc stan „edytuje, ale nie widzi" nie
   istnieje, zamiast być odrzucanym komunikatem po zapisie.

Karta sięga tylko po osoby, które ta osoba widzi na liście zespołu, i dotyczy
to każdej akcji na karcie: zmiany uprawnień, zawieszenia i zakończenia
członkostwa, terminów ważności oraz historii zmian. Kierownik oddziału zarządza
kadrą swojego oddziału, a pracownik innego oddziału jest dla niego nieznany
(404), nie zabroniony. Identyfikator z adresu nie otwiera więcej niż lista.

Osoba bez uprawnienia „Uprawnienia kadry" widzi przy statusie członkostwa, kto
go zmienia, zamiast opisu skutku zmiany, której nie ma jak wykonać.

Karta odmawia zapisu pary, która przeczy sama sobie: zakres „tylko własne"
obok uprawnienia o zasięgu całej szkoły (zarządzanie zajęciami, edycja
kursantów, edycja kadry, uprawnienia kadry, zamykanie kursów i raport szkoły,
a także dokumentacja jazd u osoby, która sama nie prowadzi zajęć). Lista
pokazałaby takiej osobie jeden wiersz, a bramka za kluczem oddałaby jej całą
szkołę, więc komunikat nazywa sprzeczne uprawnienia i prosi o zmianę zakresu
albo odebranie kluczy, niezależnie od tego, którą połowę zmienia ten zapis.
Członkostwa zapisane przed tą zasadą wypisuje komenda
`find_scope_contradictions`; nic nie jest podmieniane po cichu.

Nie ma presetów ani ról. Nagłówek grupy odpowiada na „czy ta osoba w ogóle
dotyka tego obszaru", a nic na ekranie nie twierdzi, że ktoś „jest
instruktorem": prawdą są uprawnienia i zakres, które ktoś nadał.

Dostęp, który wynika z innego uprawnienia, jest **pokazany, nie ukryty**. Osoba
prowadząca zajęcia uzupełnia i podpisuje dokumentację własnych jazd, więc karta
mówi to wprost pod grupą „Dokumentacja jazd", z podpisem, skąd to wynika.
Kontrolka, która milczy o cudzym uprawnieniu, czyta się jak cała prawda i nią
nie jest.

Zmiana obowiązuje **od razu** i zostawia wpis w historii członkostwa: kto,
kiedy i co zmienił.

„Zapisz zmiany” zostaje u dołu ekranu pod długą listą przełączników, a
niezapisany wybór nie ginie bez pytania: link w panelu i wyjście ze strony
najpierw pytają „Odrzucić niezapisane zmiany?”.

Dwie rzeczy są niemożliwe:

- **nadanie uprawnienia, którego samemu się nie ma** - odmowa nazywa brakujące
  uprawnienie;
- **zmiana własnych uprawnień** - jedno kliknięcie dzieli od zamknięcia sobie
  dostępu do własnej szkoły, a nie ma gwarancji, że jest druga osoba, która to
  cofnie. Swój zestaw zmienia ktoś inny z prawem do kadry.

## Zawieszenie i zakończenie członkostwa

Na karcie pracownika osoba z prawem do zarządzania uprawnieniami kadry widzi
status członkostwa i, poza własnym profilem, może go zmienić:

- **zawiesić** aktywne członkostwo - odwracalne, dostęp można później
  przywrócić;
- **przywrócić dostęp** zawieszonej osobie;
- **zakończyć członkostwo** - nieodwracalne, jedyny status, z którego nie ma
  powrotu.

Każda zmiana wymaga potwierdzenia, działa **od razu** i zostawia wpis w
historii członkostwa, tak samo jak zmiana uprawnień. Na czerwono stoi tylko
„Zakończ członkostwo”, jedyny krok bez powrotu; „Zawieś” i „Przywróć dostęp”
to zwykłe przyciski z obrysem, a różnicę skutków nadal opisuje okno
potwierdzenia. Szkoła, która rozstaje
się z pracownikiem, kończy w ten sposób jego członkostwo z tego samego
miejsca, z którego wycofuje ofertę albo pojazd - samo wyzerowanie uprawnień
zostawia go aktywnym członkiem zespołu.

Ta sama odmowa, co przy edycji uprawnień, chroni tu przed drugą drogą do
tego samego skutku: **nikt nie zawiesi ani nie zakończy członkostwa
ostatniej osoby w szkole z pełnym dostępem**, jeśli w szkole nie ma nikogo
innego aktywnego z pełnym zakresem. Bez tej odmowy kolega bez ani jednego
uprawnienia ponad własne mógłby ten sam skutek osiągnąć nie edytując
uprawnień wcale, tylko zawieszając albo kończąc członkostwo - a zakończenie
jest nieodwracalne.

Trzecia droga to usunięcie własnego konta: ostatnia osoba z pełnym dostępem
dostaje odmowę z nazwą szkoły i prośbą, żeby najpierw nadać pełny dostęp komuś
innemu. We wszystkich trzech odmowach konto usunięte się nie liczy: jego
członkostwo zostaje na liście personelu jako „Konto usunięte”, ale nikt się
już nim nie zaloguje, więc nie trzyma szkoły za nikogo.

## Historia zmian członkostwa

Wpis, który zmiana uprawnień i zmiana statusu zostawiają w historii
członkostwa, jest czytelny na karcie pracownika, w sekcji „Historia zmian
członkostwa": kto zmienił, kiedy i co (status albo które uprawnienia zostały
nadane, a które odebrane). Sekcję widzi ta sama osoba, która może edytować
uprawnienia kadry - to ten sam krąg, który zadaje pytanie „kto mi to zabrał?"
i potrzebuje na nie odpowiedzi bez zaglądania do bazy danych.

Zmiana kategorii albo numeru ewidencyjnego instruktora też zostawia wpis
„Zmiana kategorii i numeru ewidencyjnego” z osobą, datą i wartością przed i po
(„Kategorie: B → B, C”, „Numer ewidencyjny: brak → 00123/2026”). Numer trafia na
urzędową kartę zajęć, więc jego zmiana musi mieć autora. Zapis bez zmiany wartości
nie dodaje wpisu.

## Cofniecie dostępu a aplikacja mobilna

Cofniecie albo zawieszenie członkostwa działa natychmiast po stronie serwera, ale
telefon może jeszcze przez chwilę pokazywać dane szkoły z pamięci. Aplikacja
mobilna reaguje przy **najbliższym zadaniu**: odmowa z ekranu szkoły każe jej
przeczytać listę szkół od nowa. Jeśli szkoły już na niej nie ma, aplikacja
kasuje jej dane z pamięci, wraca do centrum pracy i pisze wprost, że dostęp
został cofnięty.

Użytkownik **nie jest wylogowywany** - strata jednej szkoły to zmiana kontekstu,
a nie koniec sesji. Jeśli pracuje w kilku szkołach, przechodzi do następnej.

Nie da się nadać uprawnień, których się samemu nie ma - próba kończy się
odmowa z nazwą brakującego uprawnienia. Kod dołączenia jest wspólnym sekretem i
sam z siebie nie daje żadnego dostępu; gdyby zatwierdzenie mogło wykroczyć poza
zakres zatwierdzającego, wyciek kodu stałby się droga do pełnych uprawnień.

## Obciążenie instruktorów

Zakładka **Obciążenie** pokazuje tygodniowe zestawienie aktywnych instruktorów
szkoły, jeden wiersz na instruktora: kategorie, których uczy, dostępność w
godzinach, już zaplanowane jazdy, wolne godziny (dostępność pomniejszona o
zaplanowane jazdy) oraz liczbę kursantów w jego kolejce. Celem jest szybka
decyzja, komu przypisać nowego kursanta w danym tygodniu.

Dlatego lista zaczyna się od instruktora z największą liczbą wolnych godzin.
Kliknięcie nagłówka kolumny z godzinami albo kolejki sortuje po niej (pierwsze
kliknięcie od największej wartości, drugie od najmniejszej), a kolejność zostaje
w adresie. Na telefonie te same kolejności wybiera się polem „Sortowanie” nad
listą. Liczby stoją do prawej.

Liczba aktywnych kursantów instruktora ma jedną definicję, tę z listy
kursantów: przypisani do niego na stałe oraz ci, z którymi jeździ w
zastępstwie, z aktywnym kursem. Tę samą liczbę pokazują kolejka w tej
zakładce, blok „Twoja praca” na stronie głównej i karta szkoły w
„Powiązaniach”. Dwie ostatnie mówią „Twoi kursanci: N”, bo czyta je sama ta
osoba, także właściciel czy kierownik, którego panel szkoły pokazuje wszystkich
kursantów; ikona „i” obok mówi, kogo liczą.

Widok działa tydzień po tygodniu - nawigacja pozwala przejść do poprzedniego
lub następnego tygodnia albo wrócić do bieżącego; wybrany zakres dat jest
widoczny w nagłówku. Tydzień spoza lat 1900–2100 w adresie strony pokazuje
bieżący tydzień, tak samo jak data, której nie da się odczytać. Dostęp do
zakładki mają te same osoby, które widzą listę **Zespół**.

## Uprawnienia pracowników

Dostęp pracownika opisują dwie niezależne rzeczy. **Uprawnienia** mówią, co ta
osoba może robić, obszar po obszarze, i osobno rozstrzygają podgląd od
zarządzania. **Zakres danych** mówi, czyich rekordów to dotyczy: tylko własnych,
wybranych oddziałów albo całej szkoły.

Rozdzielenie ich jest celowe. Wcześniej zasięg wynikał z uprawnień, więc nadanie
komuś „zarządzania finansami" po cichu otwierało mu kartoteki wszystkich
kursantów. Dziś to dwa pytania i dwie odpowiedzi, obie widoczne na jednym
ekranie i obie nadane przez człowieka.

## Kadra w aplikacji mobilnej

Lista kadry prowadzi do profilu pracownika. Profil pokazuje trzy rzeczy w
kolejności, w jakiej bywają powodem jego otwarcia: kto to jest i jak się z nim
skontaktować, **czy jego dokumenty wciąż pozwalają uczyć** (badanie lekarskie,
badanie psychologiczne, legitymacja instruktora, data po terminie jest
wyróżniona), oraz co ta osoba może robić w szkole.

Telefon ma **pełny parytet z panelem**, tylko inaczej rozłożony: zamiast jednej
długiej listy jest zakładka na każdy obszar, a wewnątrz te same kontrolki, w tym
przełącznik Brak / Podgląd / Zarządzanie dla obszarów, które mają obie warstwy.

Wcześniej telefon nadawał całą rolę jednym dotknięciem, bo trzydzieści kilka
checkboxów to praca przy biurku. Ta przyczyna zniknęła razem z listą
checkboxów: obie platformy pokazują pogrupowane kontrolki, których opis
przychodzi z backendu, więc aplikacja nadal nie nosi drugiej kopii polityki.

Trzy odmowy należą do backendu i ekran ich nie udaje: **nikt nie zmienia
własnych uprawnień** (przy własnym profilu akcji nie ma, z wyjaśnieniem
dlaczego), **nikt nie nadaje więcej, niż sam ma**, i **nikt nie odbiera
ostatniej osobie w szkole pełnego dostępu** - jeśli edytowana osoba ma dziś
pełny zakres i w szkole nie ma nikogo innego aktywnego z pełnym zakresem, taka
zmiana jest odrzucana, żeby szkoła nie została bez nikogo, kto mógłby to
cofnąć. Wszystkie trzy są nadal egzekwowane po stronie serwera, bo ukryty
przycisk nie jest zabezpieczeniem.

Rola nie istnieje. Prawdą są uprawnienia i zakres danych, więc profil nie
twierdzi, że ktoś „jest instruktorem", tylko pokazuje, co ta osoba może i czyje
rekordy widzi.
