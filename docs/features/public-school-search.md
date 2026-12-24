# Wyszukiwarka szkol jazdy

> **Domyślnie wyłączone.** Bez publicznej wyszukiwarki kursant
> trafia do Drively przez szkołę, która go zapisała, a nie odwrotnie. Trasy
> `/szkoly-jazdy/**` i `/wyszukiwarka/**` (katalog, profil szkoły, oferta i
> checkout) odpowiadają 404 i nie ma ich w mapie witryny ani w nawigacji,
> dopóki wdrożenie nie włączy `NEXT_PUBLIC_FEATURE_MARKETPLACE`. Powód:
> `PRODUCT.md` §13.

Pozwala kursantowi znaleźć i porównać szkoły jazdy, obejrzeć szczegóły oferty i
przejść do płatności. Strona: **Wyszukiwarka > Szkoły**.

## Czego szuka użytkownik

Wyszukiwarka startuje od **wyboru kategorii prawa jazdy** - bez niej lista nie
pokazuje wyników (widać zachętę do wybrania kategorii). Po wyborze kategorii
można zawężać wyniki:

- **nazwa** szkoły i **miasto**,
- **lokalizacja + promień** - po zgodzie na geolokalizacje wyniki sortują się wg odległości (domyślnie 10 km),

### Promień jest wskazówką, nie deklaracją o podaży

Dzielnica albo punkt odniesienia **porządkuje wyniki, a nie kasuje szkół**.
Z tego wynikają dwie rzeczy, których wcześniej nie było.

**Szkoła bez współrzędnych zostaje na liście.** Wcześniej sam punkt
odniesienia, bez żadnego promienia, wycinał każdą szkołę, której właściciel
nie podał lokalizacji. Ukrywało to realną szkołę z powodu brakujących
metadanych, których kursant nie widzi i o które nie pytał. Teraz taka szkoła
jest na końcu listy, z **jawnie nieznaną odległością** zamiast udawanej.

**Promień, w którym nic nie ma, jest ignorowany.** Jeśli w zadanym promieniu
nie ma żadnej szkoły, a poza nim są, wyszukiwarka pokazuje najbliższe spoza
promienia i **mówi o tym wprost**. Pusta lista w mieście, które
demonstracyjnie ma szkoły, czyta się jak „tu nie ma szkół", a to jedyne
zdanie, którego wyszukiwarka nie może powiedzieć nieprawdziwie. Promień jest
wskazówką kursanta o wygodzie, nie twierdzeniem o podaży.

Ciche rozszerzenie byłoby jednak tym samym kłamstwem w drugą stronę, dlatego
komunikat jest obowiązkowy: wyniki po cichu spoza promienia, który kursant
sam ustawił, to inny rodzaj wprowadzania w błąd.

Rozszerzenia **nie ogłaszamy**, gdy dalszy filtr (np. minimalna zdawalność) i
tak opróżnił listę, komunikat „poszerzyliśmy wyszukiwanie" nad pustką jest
szumem.

- **cena kursu** (od-do) i **raty**,
- **minimalna ocena** szkoły,
- **zdawalność** - obliczony procent zdanych egzaminów praktycznych WORD,
- **minimalna liczba godzin praktyki**,
- **tylko zweryfikowane** szkoły (z rejestru),
- **dostępne dla mnie teraz** - tylko kursy, które użytkownik może rozpocząć zgodnie z wymaganiami kategorii,
- **wariant kursu** - np. standardowy, weekendowy, ekspres, indywidualny, automat, tylko praktyka,
- **sortowanie**: ocena, cena, zdawalność albo odległość (odległość tylko przy włączonej lokalizacji).

Podstawowe kontrolki (nazwa, kategoria, wariant, sortowanie) są zawsze widoczne;
reszta filtrów chowa się w wysuwanym panelu. Przycisk panelu liczy każdy
włączony filtr z panelu (także tryb teorii, datę startu i weekendy), a
lokalizacje jako jeden. Aktywne filtry pokazują się jako
klikalne chipy z opcją usunięcia, jest też "Wyczyść wszystkie filtry".

## Wyniki

Każda karta szkoły pokazuje to, co ważne dla filtrów: cenę, dostępność rat,
liczbę godzin praktyki i procent zdawalności WORD, a także logo i zdjęcie szkoły.
Przy wyszukiwaniu z lokalizacją karta pokazuje odległość i link do Map Google.
Publicznie pokazujemy tylko procent zdawalności, nigdy listy pojedynczych podejść
do egzaminu.

### Filtry lokalne

Poza cena, ocena i zdawalnościa lista filtruje się po czterech rzeczach, które
kursant realnie wybiera:

- **raty** - deklaracja szkoły na ofercie;
- **tryb teorii** (zdalna, stacjonarna, bez teorii) - szkoła deklaruje tryby jako
  osobne pozycje oferty, więc filtr czyta fakt, a nie opis;
- **kurs startuje do** wskazanej daty - oferta bez podanej daty startu **nie
  jest** dopasowaniem, bo pytania „czy zdąży przed wrześniem" nie da się dla niej
  odpowiedzieć, a potraktowanie pustej daty jak „dowolna" stawiałoby najsłabiej
  opisane oferty na początku;
- **terminy weekendowe** - liczone z **opublikowanych** slotów w sobotę lub
  niedziele, nie z deklaracji. Szkoła ucząca w weekendy, która nie prowadzi
  grafiku w Drively, w tym filtrze się nie pojawi, i etykieta filtra mówi to
  wprost.

**Filtr obsługiwanego WORD-u nie istnieje.** Żaden model nie przechowuje, który
ośrodek egzaminacyjny obsługuje szkoła, a checkbox dopasowujący po cichu
wszystko albo nic jest gorszy niż jego brak. Do wprowadzenia razem z polem na
ofercie lub profilu szkoły, nie wcześniej.

### Wybrane miasto to nie to samo co wpisane

Wyszukiwarka ma dwa filtry miasta i to nie jest dublowanie.

- **`citySlug`** dopasowuje **dokładnie** i jest tym, czego używa wybór miasta
  z listy oraz strona lądowania miasta. Sług nie jest kolumną w bazie:
  serializery liczą go przez `polish_slugify`, więc backend rozwiązuje go z
  powrotem na nazwy miast, zamiast pisać drugą definicję slugu w SQL-u.
- **`city`** dopasowuje przez `icontains` i zostaje dla wywołań, które mają
  tylko wpisaną nazwę. Tego wariantu używa aplikacja mobilna.

Powód rozdzielenia jest konkretny: przy samym `icontains` wybranie „Rudy"
zwracało również szkoły z „Rudy Śląskiej", czyli z innego miasta, co jest błędną
odpowiedzią na pytanie zadane precyzyjnie. Gdy oba parametry przyjdą razem,
wygrywa `citySlug`. Nazwa miasta, której nie ma w indeksie, wraca do
dopasowania luźnego: pół odpowiedzi jest lepsze niż żadna, a niedostępny indeks
miast nie może wyzerować wyników.

### Liczba szkół w mieście liczy to, co pokazuje lista

Nagłówek i tytuł strony lądowania miasta, kafelek miasta w katalogu i pinezka
na mapie pokazują tę samą liczbę - `schoolCount` z indeksu miast. Liczy ona
szkoły, które mają choć jedną aktywną, przyjmującą zapisy ofertę kursu, czyli
dokładnie tę populację, którą pokazuje lista pod nagłówkiem. Szkoła z rejestru
bez oferty ma własną, działającą stronę profilu (bo jest aktywna), ale nie
wchodzi do tej liczby - inaczej nagłówek obiecywałby więcej szkół do
porównania, niż lista rzeczywiście pokazuje.

Miasto zostaje w indeksie nawet przy zerowej liczbie policzonych szkół: jego
strona lądowania nadal istnieje i pokazuje pusty stan „Żadna szkoła w tym
mieście nie przyjmuje teraz zapisów", więc nadal zasługuje na wewnętrzny link
z katalogu.

### Najbliższy wolny termin

Cena mówi, ile kurs kosztuje; nie mówi, czy szkoła przyjmie kursanta w tym
miesiącu. Karta odpowiada na to drugie pytanie polem `nearestAvailability`:
najbliższy wolny termin jazdy w oknie **30 dni** wraz z datą ostatniej zmiany
grafiku przez szkole.

Trzy zasady wynikają z danych, nie z UI:

- **Zarezerwowana godzina nie jest wolna.** Rezerwacja nie wygasza wolnego terminu, tylko
  tworzy nachodzącą na niego lekcję, więc sam `is_active` reklamowałby zajęte
  godziny.
- **Brak terminu to normalna odpowiedź, nie błąd.** Szkoła z importu rejestrowego
  nie ma konta w Drively i nie prowadzi grafiku, więc `nearestAvailability` jest
  `null`, a karta proponuje kontakt zamiast zmyślonej daty.
- **Data zmiany grafiku jest miara wiarygodności** terminu obok niej: grafik
  sprzed miesiąca to zgadywanie, nie informacja.

Okno 30 dni jest celowe. Pierwsza wolna godzina za siedem tygodni nie jest
argumentem przy wyborze szkoły, a kontakt służy kursantowi lepiej niż odległa
data.

## Porównanie szkół

Kursant zaznacza na karcie **Porównaj** i zestawia do trzech szkół obok siebie.
Zestawienie pokazuje cenę, godziny teorii i praktyki, raty, zakres ceny,
zdawalność, ocenę, najbliższy termin, odległość i stan weryfikacji oferty.

Zasada, która rządzi tym widokiem: **brak danych nigdy nie wygląda jak dana**.
Zamiast kreski pojawia się zdanie mówiące, czego brakuje:

- cena bez podanego źródła nie jest pokazywana jako cena porównywalna;
- zakres nieopisany przez szkole to brak opisu, a nie „nic nie w cenie" -
  pozycja, na która szkoła nie odpowiedziała, w ogóle nie ma wiersza;
- zdawalność policzona z mniej niż pięciu podejść jest ukryta razem z powodem,
  bo 100 procent z dwóch podejść i 78 z dziewięćdziesięciu to nie jest to samo
  twierdzenie. Procent zawsze idzie z liczbą podejść;
- ocena bez ani jednej opinii nie jest pokazywana.

Gdy żadna z wybranych ofert nie jest zweryfikowana i opisana, widok mówi to
wprost, zamiast pokazywać dziesięć wierszy „brak danych" - takie zestawienie
sugerowałoby, że szkoły są podobne, podczas gdy prawda jest, że nie wiemy nic o
żadnej z nich.

**Zawężenie wyników nie zawęża porównania.** Wybór trzyma dane szkoły, a nie sam
identyfikator, więc zmiana promienia, miasta czy filtrów nie usuwa po cichu
szkoły z zestawienia, które kursant sam złożył.

## Szczegóły szkoły

Profil szkoły pokazuje oferty kursów, opinie i usługi do samodzielnego zakupu.

### Telefon, e-mail i strona szkoły nie są publiczne

Karta obok profilu nazywa się **„Adres i godziny"** i mówi tylko, gdzie szkoła
jest i kiedy jest otwarta. Nie ma w niej numeru telefonu, adresu e-mail ani
adresu strony internetowej, i nie ma ich też w odpowiedzi API ani w danych
strukturalnych dla wyszukiwarek (rozstrzygnięcia właściciela z 01.08.2026
i 06.08.2026).

Adres WWW dołączył do tamtych dwóch później, bo sam w sobie był najsłabszym
z trzech: strona szkoły zwykle drukuje ten sam numer, więc ukrywanie numeru
przy jednoczesnym linkowaniu do strony, która go publikuje, nie ukrywało nic.

Powód jest wprost handlowy. Drively bierze prowizję od ceny kursu, a numer na
publicznym profilu jest zaproszeniem do ominięcia platformy przez obie strony
naraz. To ta sama konstrukcja, którą KPPJ zapisało w regulaminie współpracy.

**Ścieżka kontaktu przed transakcją to formularz „Zapytaj o kurs"**, ten sam na
profilu publicznym i w wyszukiwarce po zalogowaniu. Szkoła odpowiada kanałem,
który kursant sam zostawił, więc kontakt nie znika, tylko przestaje być
jednostronną publikacją.

**Po zakupie kursant kontaktuje się ze szkołą** przez wiadomości swojego kursu
(„Moje kursy"), a e-mail i telefon szkoły zostają dla kursu, którego wątek jest
tylko do odczytu. Wtedy strony mają już relację i nie ma czego chronić.

- **Dostępność ofert** - kursy niedostępne dla danego użytkownika zostają widoczne, ale wyszarzone, z wyjaśnieniem dlaczego (np. za wcześnie, brak daty urodzenia, wymagana inna kategoria, szkoła nie może jeszcze przyjmować płatności bo jej konto rozliczeniowe czeka na weryfikację). Ta sama zasada obowiązuje przy przejściu do płatności - zapisu na niedostępny kurs nie da się obejść. Powód niedostępności widać już na ofercie, przed wyborem wariantu i dodatków, a nie dopiero po ostatnim kliknięciu płatności.
- **Wariant i teoria** - przy kursie użytkownik wybiera wariant (zakres i tempo) oraz osobno sposób realizacji teorii: online, stacjonarnie albo bez teorii. Teoria może mieć dopłatę lub rabat.
- **Dodatki** - do kursu można dokupić usługi (np. jazdy doszkalające, badanie lekarskie, wynajem auta na egzamin) z ilością i progami rabatowymi. Darmowe dodatki są oznaczone jako "darmowe".
- **Usługi samodzielne** - szkoła może oferować usługi do kupienia niezależnie od zapisu na kurs. Działa to jak koszyk: użytkownik zaznacza usługi, ustawia ilości, widzi sumę i płaci jedną płatnością. Zalogowany kursant szkoły może dostać niższą cenę kursanta.

### Profil otwarty spoza aplikacji, który akurat się nie wczyta

Na telefonie profil bywa otwierany linkiem spoza aplikacji (reklama, zapisany
link, powiadomienie), co czyni go korzeniem stosu nawigacji, bez strzałki
powrotu. Gdy szkoła akurat nie istnieje albo wczytanie się nie powiedzie,
ekran błędu obok „Spróbuj ponownie" pokazuje też „Wróć do wyszukiwarki" -
retry nigdy się nie powiedzie dla naprawdę usuniętego rekordu, więc wyjście z
błędu nie może zależeć wyłącznie od niego.

## Opinie

Na profilu jest krótki podgląd opinii; pełna lista jest pod "Opinie". Można
filtrować po ocenie (1-5 gwiazdek), kategorii i frazie oraz sortować po dacie i
ocenie. Nad listą jest wykres rozkładu ocen (5-1 gwiazdek) - kliknięcie słupka
filtruje listę po tej ocenie.
