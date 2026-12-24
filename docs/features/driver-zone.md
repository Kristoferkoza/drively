# Strefa kierowcy

> **Domyślnie wyłączona.** Trasy `/strefa-kierowcy/**`, publiczne i panelowe, oraz kolejka redakcyjna
> `/redakcja` odpowiadają 404 i nie ma ich w mapie witryny ani w nawigacji,
> dopóki wdrożenie nie włączy `NEXT_PUBLIC_FEATURE_DRIVER_ZONE`. Powód:
> `PRODUCT.md` §13.

Strefa kierowcy zbiera w jednym miejscu treści edukacyjne i praktyczne dla
kursanta oraz świeżo upieczonego kierowcy - to, co nie należą do jednego kursu
w szkole jazdy, ale pomaga przejść całą drogę do prawa jazdy i pierwsze
miesiące za kierownica. Znajdziesz ją w panelu po zalogowaniu, w menu jako
**Strefa kierowcy**.

## Co czytasz bez konta, a co wymaga logowania

Rozstrzygnięcie właściciela z 01.08.2026 (decyzja A3): **treść jest publiczna,
personalizacja zostaje za logowaniem**. Treść, która ma pozyskiwać nowych
użytkowników, była widoczna wyłącznie dla tych, którzy już przyszli, i nie
widziała jej żadna wyszukiwarka.

Przewodniki otwarte dla każdego, bez zakładania konta i bez zmiany adresu:

- **Droga do prawa jazdy** (`/strefa-kierowcy/droga-do-prawa-jazdy`),
- **Formalności** (`/strefa-kierowcy/formalnosci`),
- **Egzamin** (`/strefa-kierowcy/egzamin`),
- **Po zdaniu** (`/strefa-kierowcy/po-zdaniu`),
- **Aktualności prawne** (`/strefa-kierowcy/aktualnosci`),
- **Materiały do nauki** (`/strefa-kierowcy/materialy`),

a razem z dwiema ostatnimi każdy pojedynczy artykuł, z filtrami, stronicowaniem
i linkiem do źródła. Każdy artykuł ma własny tytuł i lead w metadanych oraz wpis
w mapie witryny, więc ktoś szukający konkretnej zmiany w przepisach trafia na
tekst o niej, a nie na listę do przefiltrowania.

**„Droga do prawa jazdy" pokazuje obie warstwy naraz.** Plan jest ten sam dla
każdego, a miejsce na nim już nie: gość widzi całą trasę, a zalogowany dodatkowo
swój aktywny krok, status i checklistę. Nikt nic nie traci, a strona nie ma dwóch
kopii tego samego planu.

### Instrukcja krok po kroku dla etapu

Każdy etap planu ma własną stronę pod
`/strefa-kierowcy/droga-do-prawa-jazdy/{etap}`, bo „jak wyrobić PKK" to pytanie,
które ktoś wpisuje w wyszukiwarkę, i zasługuje na adres, a nie na kotwicę w
połowie długiej listy.

Każda instrukcja odpowiada na te same trzy pytania, zawsze w tej samej
kolejności: **co teraz**, **czego potrzebujesz**, **co dalej**. Do tego dochodzi
sekcja „Z doświadczenia" z rzeczami, których nie ma w cenniku (badanie robi się
przed wnioskiem o PKK, a nie po; PKK jest przypisany do człowieka, nie do
szkoły).

Instrukcję ma **każdy** z siedmiu etapów: wybór kategorii, PKK i badania, wybór
szkoły, teoria, jazdy, egzamin państwowy oraz odbiór dokumentu i okres próbny.
Nie jest to obietnica na przyszłość, tylko warunek pilnowany testem: krok dodany
do planu bez instrukcji wywala bramkę zamiast wejść jako karta prowadząca
donikąd.

Przyciski „Zapisz", „Oznacz jako przerobione" i „Kup przez Drively" renderują
się wszędzie tam, gdzie jesteś zalogowany, także na publicznych listach. Gość
widzi w ich miejscu jedno zaproszenie do logowania, które wraca dokładnie na ten
materiał. Każdy publiczny przewodnik kończy się informacją, co produkt umie
powiedzieć, gdy Cię zna: czego brakuje w dokumentach, na kogo czekasz i jaki
masz najbliższy termin.

Za logowaniem zostają zapisane, przerobione, kolejka redakcyjna, przypomnienia
okresu próbnego oraz powiadomienia o aktualnościach (subskrypcja zapisuje się na
koncie, więc bez konta nie ma czego zapisać).

## Panel: co teraz i na kogo czekasz

Strona główna strefy odpowiada na jedno pytanie i układa się w jedną kolumnę:

- **Nagłówek stanu** mówi, czyj jest następny ruch, oraz podaje kategorię,
  szkołę i status PKK czytany z danych kursu, nie zgadywany z etapu.
- **Teraz** to maksymalnie trzy rzeczy, które możesz domknąć sam: brakujący albo
  odesłany dokument, propozycja instruktora, termin jazdy do potwierdzenia,
  najbliższy egzamin i kolejne podejście po niezdanym egzaminie (opis w
  `docs/features/courses.md`, tam też kolejność: propozycja instruktora bliska
  wygaśnięcia na górze, niezdane podejście przed zaplanowanym egzaminem).
  Każda ma jeden przycisk wykonujący ruch. Panel wybiera jeden kurs do pokazania
  nawet wtedy, gdy żaden nie jest aktywny (żeby nagłówek miał o czym mówić), ale
  kurs zamknięty (zakończony albo przerwany szkoleniowo) nigdy nie generuje
  pozycji w „Teraz": szkoła nie zapisze do WORD kogoś, kogo już wypisała, więc
  żądanie dokumentu byłoby fałszywe. Ta sama zasada dotyczy listy „Moje kursy":
  zdanie „masz aktywny kurs" pada tylko wtedy, gdy któryś kurs faktycznie ma
  status aktywny.
- **Czekasz na** nazywa instytucję trzymającą sprawę (szkoła, wydział
  komunikacji, WORD), mówi od kiedy trwa, ile zwykle trwa i od kiedy wypada
  zapytać.
- **Terminy** zbierają jazdę, egzaminy i przypomnienia na jednej osi. Przy
  egzaminie państwowym widać ostatni dzień bezpłatnego odwołania.
- **Po zdaniu** pojawia się dopiero po zdanym egzaminie praktycznym i liczy 30
  dni tymczasowego prawa jazdy w mObywatel.
- **Twoja droga** to siedem etapów ze słowną etykietą stanu. Etap zablokowany
  zostaje widoczny i mówi dlaczego. Status pochodzi z danych kursu i dokumentów,
  nigdy z numeru etapu, więc nic nie odhacza się „z rozpędu".
- **Do poczytania** prowadzi do materiałów i aktualności.

## Obszary strefy

- **Materiały** - dodatkowe filmy, poradniki, checklisty i materiały do nauki od instruktorów i twórców zewnętrznych.
- **Aktualności** - zmiany prawne i przepisy, publikowane przez redakcje Drively.
- **Droga do prawa jazdy** - Twoja ścieżka krok po kroku, od wyboru kategorii do pierwszych dni po egzaminie.
- **Poradniki tematyczne** - Egzamin, Formalności i Po zdaniu.

## Przeglądanie treści

Listy materiałów i aktualności działają tak samo: masz
wyszukiwarkę, kilka najważniejszych filtrów widocznych od razu i sortowanie, a
pozostałe filtry chowają się w bocznym panelu z licznikiem aktywnych filtrów i
opcja ich wyczyszczenia.

Sortować można wg **Najnowsze** (domyślnie), **Polecane** (najpierw treści
wyróżnione przez Drively) i **Najpopularniejsze**.

Filtry zależne od sekcji:

- **Materiały** - typ materiału, temat nauki, etap kursu, poziom trudności, czas nauki, status autora (zweryfikowany instruktor, szkoła albo partner Drively), kategoria prawa jazdy, miasto i tagi.
- **Aktualności** - zakres (krajowy albo lokalny), poziom wpływu, tylko alerty oraz daty publikacji, obowiązywania i ostatniej weryfikacji.

Karty treści mogą pokazywać odznakę **Polecane**, licznik wyświetleń oraz
ostrzeżenie o świeżości, gdy treść jest oznaczona jako nieaktualna, archiwalna
albo czekająca na ponowną weryfikację.

## Materiały do nauki

Materiały to filmy, poradniki i checklisty. Szczegóły każdego materiału pokazują
opis, informacje o autorze, poziom trudności, szacowany czas nauki i cel nauki.
Autor jest pokazany z imienia i nazwiska. Gdy konto ich nie ma, wpis podpisuje
zespół Drively, nigdy adres e-mail.
Przy materiale możesz:

- **Zapisać** go na później - masz osobną listę zapisanych materiałów.
- **Oznaczyć jako przerobiony** - masz osobną listę przerobionych; zapisanie i przerobienie są niezależne.

Materiał czyta się na miejscu. Nie ma z niego wyjścia do cudzego serwisu i nie
ma profilu zewnętrznego autora: te dwa przyciski prowadziły do adresu, którego
serwer weba nie obsługiwał, i zwracały 404, a po rozstrzygnięciu z 2026-08-10
materiał jest tekstem redakcji Drively.

## Aktualności prawne

Aktualności to zmiany prawne i przepisy przygotowane przez redakcje Drively.
Każda aktualność pokazuje zakres i poziom wpływu, datę obowiązywania, źródło,
datę weryfikacji oraz sekcje **Co to oznacza dla Ciebie?** dla konkretnych grup
(kursanci, szkoły, instruktorzy, kierowcy zawodowi). Przycisk **Zobacz źródło**
prowadzi wprost do dziennika, z którego zmiana pochodzi. To jedyne wyjście z
treści strefy na zewnątrz i jest celowe: artykuł, który nie pokazuje źródła
przepisu, każe wierzyć na słowo.

Najważniejsze zmiany mogą być oznaczone jako alerty - pojawiają się na pulpicie
i na stronie głównej strefy, a po wygaśnięciu wracają do zwykłej listy.

Możesz włączyć powiadomienia o nowych aktualnościach dopasowane do wybranych
kryteriów: kategoria, miasto, zakres, poziom wpływu albo tylko ważne alerty.

Powiadomienie przychodzi raz na przebieg zadania (raz na dobę) i obejmuje wpisy
opublikowane od poprzedniego. Ten sam wpis nie trafia do dwóch powiadomień, także
gdy zadanie uruchomiono ręcznie obok harmonogramu. Konto usunięte albo wyłączone
nie dostaje już powiadomień. Powiadomienie jest oznaczone jako ważna zmiana,
gdy wśród wszystkich pasujących wpisów jest choć jeden alert, który jeszcze nie
wygasł, także gdy nie mieści się w trzech tytułach pokazanych w treści.

## Twoja droga do prawa jazdy

Ta część prowadzi Cię przez całą ścieżkę krok po kroku: od wyboru kategorii,
przez PKK i wybór szkoły, teorię i praktykę, aż po przygotowanie do egzaminu w
WORD i pierwsze kroki po zdaniu. Widzisz plan i to, na którym kroku jesteś.

Etap **wynika z Twojego kursu**, nie z ustawień: z postępu teorii, godzin jazd i
statusu egzaminów państwowych. Zdany egzamin praktyczny kończy ścieżkę, a
zaplanowany albo niezdany stawia Cię na kroku egzaminu niezależnie od licznika
godzin, bo to jest rzecz, która masz przed sobą. Egzamin wewnętrzny jest
sprawdzeniem szkoły i nie przesuwa ścieżki. Bez zapisu na kurs widzisz sam plan,
ten sam dla każdego.

## Poradniki tematyczne

Cztery poradniki zbierają w jednym miejscu materiały, checklisty i wskazówki
wokół jednego tematu:

- **Egzamin** - checklisty egzaminacyjne, materiały do teorii i praktyki, najczęstsze błędy, plan na ostatni tydzień i istotne zmiany prawne.
- **Formalności** - kroki PKK i WORD, checklisty formalne, co robić po wyniku oraz krótki słowniczek pojęć (m.in. PKK, WORD, OSK).
- **Po zdaniu** - odbiór dokumentów, pierwszy samochód, eksploatacja, bezpieczna jazda i słowniczek dla świeżego kierowcy.

## Okres próbny

Poradnik „Po zdaniu" prowadzi do osobnej strony o okresie próbnym: karty zasad
z podstawą prawną przy każdej oraz kalkulator, który z daty uzyskania uprawnień
liczy koniec okresu próbnego, koniec rocznego okna punktowego i oba okna
ograniczeń dla prawa jazdy uzyskanego przed 18. urodzinami.

Przepisy rozdziału 14 ustawy o kierujących pojazdami stosuje się **od 4 września
2026 r.** Żaden przepis nie podaje daty dziennej: art. 9 ust. 1 ustawy
Dz.U. 2025 poz. 1676 mówi o sześciu miesiącach od wejścia jej w życie. Na
4 września wskazują trzy akty rządowe (Dz.U. 2026 poz. 743, poz. 1118 i
poz. 1162), na 3 września wypowiedź rzecznika ministerstwa. Produkt trzyma się
aktów, a rozbieżność nazywa wprost, bo dotyczy osób, które odebrały dokument
dokładnie 3 września.

Kalkulator nic nie zapisuje: data jest deklaracją wpisaną w formularzu, a nie
danymi, które produkt zna. Punktów karnych ani wykroczeń nie śledzimy i nie
będziemy: to dane z art. 10 RODO, a wgląd w centralną ewidencję kierowców ma
starosta, nie szkoła jazdy. Wszędzie, gdzie mowa o terminie obwarowanym
sankcją, wiążący jest kanał urzędowy.

Praktyczne szkolenie w zakresie zagrożeń w ruchu drogowym po przekroczeniu
12 punktów prowadzi ośrodek doskonalenia techniki jazdy, nie szkoła jazdy.
Opłata wynosi 500 zł i jest kwotą sztywną z § 4 rozporządzenia Dz.U. 2026
poz. 1118, nie górnym limitem.

## Szkolenie po 12 punktach i mapa ośrodków

Osobna strona publiczna `/strefa-kierowcy/po-zdaniu/szkolenie-po-12-punktach`
odpowiada na pytanie, kto musi odbyć to szkolenie, w jakim terminie, za ile
i gdzie. Jest publiczna, w odróżnieniu od kalkulatora obok, bo nie ma w niej
niczego osobistego, a szuka jej ktoś, kto właśnie dostał wezwanie ze starostwa.

Danych o ośrodkach nie da się wziąć z jednego miejsca. Rejestr prowadzi wojewoda
(art. 114 ustawy o kierujących pojazdami), więc źródłem jest szesnaście osobnych
rejestrów w formatach od pliku PDF po tabelę wprost na stronie. **Pięciu
wojewodów swojego rejestru nie publikuje**: łódzki, podkarpacki, podlaski,
warmińsko-mazurski i zachodniopomorski. Strona mówi o tym wprost i nie
przedstawia tego jako braku ośrodków, bo to dwie różne rzeczy. Ocena skutków
regulacji do rozporządzenia Dz.U. 2026 poz. 1118 twierdziła, że dwa z tych
województw nie mają ani jednego ośrodka, i najprawdopodobniej pomyliła brak
publikacji z pustką.

Zbiór danych leży w `lib/odtj-centers.ts` przy trasie. Nie zawiera adresów
ośrodków, tylko nazwę, miejscowość i numer wpisu, a przy każdym województwie
odnośnik do rejestru i deklarowaną przez urząd datę stanu. Datę podaje tylko
część urzędów, więc pole jest nullowalne i strona nie podstawia w to miejsce
daty modyfikacji pliku, która nie mówi, kiedy ktokolwiek zweryfikował treść.
Mapa reużywa prymitywu `components/ui/map.tsx` i jest ilustracją: wszystko, co
pokazuje znacznik, stoi też w liście pod nią.

## Przypomnienia

Jako świeży kierowca możesz ustawić przypomnienia o terminach: OC, przegląd
techniczny, wymiana opon, badania lekarskie, koniec ważności prawa jazdy albo
własny termin. Ustawiasz, na ile dni wcześniej chcesz dostać powiadomienie.
Przypomnienie można wstrzymać, oznaczyć jako wykonane albo usunąć. Przypomnienia
cykliczne po wykonaniu same przesuwają się na kolejny termin. Powiadomienia
trafiają do skrzynki.

## Redakcja aktualności prawnych

Wpisy z monitoringu źródeł prawnych trafiają do kolejki moderacji pod
[`/strefa-kierowcy/moderacja/oczekujace`](<../../apps/web/src/app/(dashboard)/strefa-kierowcy/moderacja/oczekujace/page.tsx>)
i są w niej **oznaczone jako szkic automatyczny**. To jedyna droga publikacji
aktualności prawnych: nic nie trafia na stronę bez decyzji człowieka. Szkic nie
ma autora, który przeczytałby prośbę o poprawki, więc redaktor nanosi je sam.

Dlatego karta takiego szkicu ma formularz **„Popraw szkic"**: tytuł, zapowiedź,
treść i podsumowanie dla kursantów, wypełnione tym, co jest w kolejce. Redaktor
zmienia zdanie i zapisuje, a potem publikuje albo odrzuca. Poprawka trafia do
historii statusów razem z nazwiskiem i listą zmienionych pól, więc widać, czy
wpis wyszedł taki, jaki przyszedł.

Poprawić da się tylko szkic automatyczny. Wpis napisany przez osobę ma autora,
więc redaktor odsyła go z prośbą o zmiany, a serwer odmawia jego poprawki także
wtedy, gdy ktoś wyśle ją z pominięciem formularza.

Poprawienie nie jest akceptacją: szkic dalej czeka na decyzję. Nic nie
publikuje się bez człowieka.

Gdy dwóch redaktorów rozstrzyga albo poprawia ten sam wpis jednocześnie,
zapisuje się decyzja pierwszego. Drugi dostaje komunikat, że wpis nie czeka
już w kolejce, a autor dostaje jedno powiadomienie. Opublikowanego wpisu nie
da się już poprawić z kolejki.

Kolejkę widzi i rozstrzyga tylko pracownik platformy z uprawnieniem moderacji
strefy kierowcy (nadawanym w panelu administracyjnym) albo superużytkownik.
Samo konto pracownika, na przykład obsługi płatności, dostaje odmowę, a w
panelu zamiast kolejki widzi informację, że sekcja jest dla redakcji.

Panel administracyjny nie zmienia statusu wpisu ani daty publikacji, także
superużytkownikowi: oba pola są tam tylko do odczytu. Wpis publikuje się
wyłącznie z kolejki, bo tylko ona zapisuje historię statusów i powiadamia
autora.
