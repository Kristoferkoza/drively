# Egzamin teoretyczny na prawo jazdy w Polsce 2026, a kursant ze zdaną teorią

Raport badawczy, stan na 14 sierpnia 2026 r.

Pytanie, które postawił zespół produktowy: **co dzieje się, gdy kandydat zdaje państwowy
egzamin teoretyczny zanim zapisze się do szkoły jazdy, i co szkoły robią wtedy z częścią
teoretyczną kursu.** Raport odpowiada na nie z dwóch stron: przepisów i praktyki rynkowej.

Część I opisuje stan prawny i mechanikę egzaminu kategoria po kategorii. Część II opisuje,
co robią z tym realne ośrodki szkolenia kierowców. Część III przenosi wnioski na nasz model
danych.

Materiał zebrano równolegle: dwanaście wątków prawnych (każdy z niezależną kontrolą
adwersaryjną dla ustaleń krytycznych), szesnaście wojewódzkich ośrodków ruchu drogowego,
szesnaście województw pod kątem stron szkół jazdy oraz trzy przekroje tematyczne (branża
i nadzór, doświadczenia kursantów, platformy e-learningowe). Każde twierdzenie ma link do
źródła postawiony przy nim, a nie w zbiorczej bibliografii.

## 1. Stan prawny w pigułce

Dziesięć ustaleń, które zmieniają decyzje produktowe. Każde ma link przy twierdzeniu.

- **Teorię można zdać przed kursem, a nawet przed zapisaniem się do OSK.** Przesądza o tym art. 50 ust. 2 pkt 5 ustawy o kierujących pojazdami: zakaz egzaminowania osoby bez zaświadczenia o ukończeniu szkolenia kończy się zastrzeżeniem „nie dotyczy części teoretycznej egzaminu państwowego" ([tekst jednolity Dz.U. 2025 poz. 1226](https://api.sejm.gov.pl/eli/acts/DU/2025/1226/text.pdf)). Potwierdza to oficjalna karta usługi ([Uzyskaj prawo jazdy, gov.pl](https://www.gov.pl/web/gov/uzyskaj-prawo-jazdy)).
- **Zdana teoria państwowa kasuje całą teorię w OSK, nie skraca jej o kilka godzin.** Art. 23a ustawy zwalnia taką osobę z zajęć teoretycznych i z teoretycznej części egzaminu wewnętrznego, a art. 27 ust. 4a określa dla niej odrębne, złagodzone warunki wydania zaświadczenia ([Dz.U. 2025 poz. 1226](https://api.sejm.gov.pl/eli/acts/DU/2025/1226/text.pdf)).
- **Wynik teorii jest dziś bezterminowy.** Art. 52 ust. 1 nie zawiera żadnego terminu; zdanie o sześciu miesiącach usunął art. 1 pkt 30 [ustawy z 26 czerwca 2014 r. (Dz.U. 2014 poz. 970)](https://eli.gov.pl/api/acts/DU/2014/970/text/O/D20140970.pdf) ze skutkiem od 24 sierpnia 2014 r. Powtarzana w sieci reguła 6 miesięcy jest nieaktualna od dwunastu lat.
- **Egzamin teoretyczny to 32 pytania, 74 punkty, próg 68, 25 minut.** Struktura, wagi i limity czasu wynikają z § 19 [rozporządzenia z 24 listopada 2023 r. (Dz.U. 2023 poz. 2659)](https://api.sejm.gov.pl/eli/acts/DU/2023/2659/text.html).
- **Pięć kategorii nie ma w ogóle części teoretycznej: B+E, C1+E, C+E, D1+E, D+E.** Art. 51 ust. 2 pkt 1 wylicza przy teorii wyłącznie AM, A1, A2, A, B1, B, C1, C, D1, D, T oraz tramwaj ([Dz.U. 2025 poz. 1226](https://api.sejm.gov.pl/eli/acts/DU/2025/1226/text.pdf)).
- **Zwolnienia z teorii między kategoriami są enumeratywne i wąskie.** § 10 ust. 1 rozporządzenia o egzaminowaniu obejmuje pary A1/A2 do A, A1 do A2, B1 do B, C1 do C, D1 do D, zdejmowanie kodu automatycznej skrzyni oraz rozszerzenie z art. 6 ust. 2 (kod 96). Kategoria B nie zwalnia z teorii na C, D, A ani T ([Dz.U. 2023 poz. 2659](https://api.sejm.gov.pl/eli/acts/DU/2023/2659/text.html)).
- **Od 3 marca 2026 r. kategoria B jest dostępna od 17 lat**, z ograniczeniami z nowego art. 8a, na mocy [ustawy z 17 października 2025 r. (Dz.U. 2025 poz. 1676)](https://api.sejm.gov.pl/eli/acts/DU/2025/1676/text.pdf). W połączeniu z art. 50 ust. 1 (egzamin nie wcześniej niż miesiąc przed minimalnym wiekiem) do teorii na B może dziś przystąpić osoba w wieku 16 lat i 11 miesięcy, bez kursu.
- **E-learning teorii to przywilej „super OSK", nie standard rynkowy.** Art. 26 ust. 2 zastrzega nauczanie na odległość dla ośrodka z poświadczeniem z art. 31 ([Dz.U. 2025 poz. 1226](https://api.sejm.gov.pl/eli/acts/DU/2025/1226/text.pdf)), a wymogi platformy określa § 4 pkt 4 [rozporządzenia szkoleniowego (t.j. Dz.U. 2018 poz. 1885)](https://api.sejm.gov.pl/eli/acts/DU/2018/1885/text.html).
- **Opłat egzaminacyjnych nie ustala już minister, tylko sejmik województwa.** Rozporządzenie z 16 stycznia 2013 r. zostało uchylone 10 listopada 2023 r. ([metryka Dz.U. 2013 poz. 78](https://api.sejm.gov.pl/eli/acts/DU/2013/78)), a stawki wynikają z art. 56a i corocznej waloryzacji z art. 56b. W 2026 r. teoria kosztuje od 55 zł do 59 zł zależnie od województwa.
- **Duża reforma egzaminowania jest projektem, nie prawem.** Projekt UD402 (likwidacja placu manewrowego dla B i B1, Centrum Egzaminowania, cyfrowa karta kursanta, ważność teorii) figuruje w [wykazie prac Rady Ministrów](https://www.gov.pl/web/premier/projekt-ustawy-o-zmianie-ustawy-o-kierujacych-pojazdami) z wpisem z 28 kwietnia 2026 r. i na 14 sierpnia 2026 r. nie został uchwalony.

---

## 2. Kto i kiedy może przystąpić do egzaminu teoretycznego

### 2.1. Rozstrzygnięcie: czy teorię można zdać przed kursem

**Tak, i to jednoznacznie.** To nie jest luka ani tolerowana praktyka, tylko wyraźne wyłączenie ustawowe.

Art. 50 ust. 2 wylicza przesłanki negatywne, przy których osoba nie może być egzaminowana. Punkt 5 brzmi ([Dz.U. 2025 poz. 1226](https://api.sejm.gov.pl/eli/acts/DU/2025/1226/text.pdf)):

> „5) nieposiadająca zaświadczenia o ukończeniu wymaganego szkolenia lub w stosunku do której nie zamieszczono w systemie teleinformatycznym, o którym mowa w art. 51 ust. 2a pkt 1, informacji o ukończeniu takiego szkolenia" [zastrzeżenie końcowe:] „nie dotyczy części teoretycznej egzaminu państwowego;"

Wnioskowanie *a contrario* jest tu proste: brak szkolenia blokuje wyłącznie część praktyczną. Warunek odbycia szkolenia działa więc na dwóch innych poziomach, nie na wejściu do sali z testem:

1. **część praktyczna egzaminu**, przez art. 50 ust. 2 pkt 5 odczytany bez wyłączenia;
2. **wydanie prawa jazdy**, przez art. 11 ust. 1 pkt 3 („odbyła szkolenie wymagane do uzyskania prawa jazdy danej kategorii") i pkt 4 ([Dz.U. 2025 poz. 1226](https://api.sejm.gov.pl/eli/acts/DU/2025/1226/text.pdf)).

Kursu nie da się więc ominąć w całości. Da się go jedynie przesunąć w czasie względem teorii.

**Uwaga metodyczna dla zespołu:** częstym błędem jest szukanie warunków przystąpienia w art. 49. Ten przepis określa wyłącznie krąg podmiotowy („Sprawdzeniu kwalifikacji w formie egzaminu państwowego podlega: 1) osoba ubiegająca się o uzyskanie uprawnień do kierowania motorowerem, pojazdami silnikowymi lub tramwajem"), nie stawia żadnego warunku szkoleniowego. Warunki i przesłanki negatywne są w art. 50, kolejność części egzaminu w art. 52 ([Dz.U. 2025 poz. 1226](https://api.sejm.gov.pl/eli/acts/DU/2025/1226/text.pdf)).

### 2.2. Trzy dopuszczalne ścieżki, jedna zakazana

Art. 52 ust. 1: „Warunkiem przystąpienia do praktycznej części egzaminu państwowego jest uzyskanie pozytywnego wyniku z części teoretycznej" ([Dz.U. 2025 poz. 1226](https://api.sejm.gov.pl/eli/acts/DU/2025/1226/text.pdf)). Zestawione z art. 50 ust. 2 pkt 5 daje to:

| Ścieżka | Dopuszczalna |
|---|---|
| Teoria przed rozpoczęciem kursu, potem tylko część praktyczna kursu | tak |
| Teoria w trakcie kursu | tak |
| Teoria po ukończeniu kursu (ścieżka typowa) | tak |
| Praktyka przed teorią | nie |
| Praktyka bez ukończonego szkolenia | nie |

### 2.3. Co realnie jest potrzebne do zapisu na samą teorię

| Element | Podstawa | Uwaga |
|---|---|---|
| Numer PKK | § 10 ust. 2 [rozp. Dz.U. 2023 poz. 2659](https://api.sejm.gov.pl/eli/acts/DU/2023/2659/text.html) | wydaje starosta, bezpłatnie, do 2 dni roboczych |
| Numer PESEL (albo data urodzenia z imieniem i nazwiskiem) | § 11 ust. 1 pkt 1 [tamże](https://api.sejm.gov.pl/eli/acts/DU/2023/2659/text.html) | para PKK plus PESEL jest całą autoryzacją dostępu WORD do profilu |
| Dowód uiszczenia opłaty | § 10 ust. 2 pkt 1 [tamże](https://api.sejm.gov.pl/eli/acts/DU/2023/2659/text.html) | stawka wojewódzka, patrz sekcja 7 |
| Ważny dokument tożsamości | art. 50 ust. 2 pkt 6 [ustawy](https://api.sejm.gov.pl/eli/acts/DU/2025/1226/text.pdf) | akceptowany także mObywatel, § 12 rozporządzenia |
| Orzeczenie lekarskie | art. 50 ust. 2 pkt 4 lit. a [ustawy](https://api.sejm.gov.pl/eli/acts/DU/2025/1226/text.pdf) | wymagane **także do teorii**, patrz niżej |
| Wiek nie mniejszy niż minimalny minus miesiąc | art. 50 ust. 1 [ustawy](https://api.sejm.gov.pl/eli/acts/DU/2025/1226/text.pdf) | dotyczy całego egzaminu, również teorii |

Zaświadczenie o ukończeniu kursu **nie jest dokumentem składanym przez kandydata**. Ośrodek pobiera informację o szkoleniu z PKK sam, i to warunkowo: § 11 ust. 1 pkt 1 nakazuje pobrać dane „wraz z informacją o ukończonym szkoleniu dla kandydatów na kierowców lub motorniczych", z zastrzeżeniem „jeżeli odbycie takiego szkolenia było wymagane" ([Dz.U. 2023 poz. 2659](https://api.sejm.gov.pl/eli/acts/DU/2023/2659/text.html)). To ten sam mechanizm co art. 50 ust. 2 pkt 5, widziany od strony operacyjnej WORD. Termin egzaminu wyznacza się na dzień przypadający w ciągu 30 dni od dnia wyznaczenia (§ 11 ust. 1 pkt 3).

### 2.4. Asymetria, którą gubi większość poradników

Zastrzeżenie „nie dotyczy części teoretycznej" stoi **tylko** przy punkcie 5. Punkt 4 lit. a (orzeczenie lekarskie) i punkt 6 (dokument tożsamości) obowiązują bez wyjątku, także na teorii ([art. 50 ust. 2](https://api.sejm.gov.pl/eli/acts/DU/2025/1226/text.pdf)). Orzeczenie psychologiczne nie jest wymagane dla kategorii AM, A1, A2, A, B1, B, B+E i T. W praktyce orzeczenie lekarskie i tak trzeba mieć wcześniej, bo bez niego starosta nie wygeneruje PKK.

Od 18 maja 2026 r. istnieje wyjątek: art. 2 pkt 3 [ustawy z 23 stycznia 2026 r. (Dz.U. 2026 poz. 180)](https://api.sejm.gov.pl/eli/acts/DU/2026/180/text.pdf) dodał do art. 50 ust. 2 pkt 4 lit. a zastrzeżenie „nie dotyczy osoby ubiegającej się o wymianę ważnego krajowego prawa jazdy wydanego za granicą". Tekst jednolity z 2025 r. tej zmiany jeszcze nie zawiera, więc cytowanie samego tekstu jednolitego w tym punkcie daje nieaktualne brzmienie.

### 2.5. Wiek: pułapka „teoria przed kursem" nie znaczy „teoria dowolnie wcześnie"

Dwa różne progi, często mylone:

| Czynność | Najwcześniejszy moment | Podstawa |
|---|---|---|
| Rozpoczęcie szkolenia w OSK | 3 miesiące przed osiągnięciem minimalnego wieku | art. 21 ust. 1 [ustawy](https://api.sejm.gov.pl/eli/acts/DU/2025/1226/text.pdf) |
| Przystąpienie do egzaminu (także teoretycznego) | 1 miesiąc przed osiągnięciem minimalnego wieku | art. 50 ust. 1 [ustawy](https://api.sejm.gov.pl/eli/acts/DU/2025/1226/text.pdf) |

Naruszenie progu egzaminacyjnego jest samodzielną przesłanką negatywną z art. 50 ust. 2 pkt 1. Dla kategorii C, C+E, D i D+E art. 21 ust. 3 dopuszcza rozpoczęcie szkolenia 3 miesiące przed minimalnym wiekiem także osobie będącej w trakcie uzyskiwania kwalifikacji wstępnej.

Od 3 marca 2026 r. minimalny wiek dla kategorii B wynosi 17 lat, a nie 18. Art. 4 pkt 4 [ustawy z 17 października 2025 r. (Dz.U. 2025 poz. 1676)](https://api.sejm.gov.pl/eli/acts/DU/2025/1676/text.pdf) nadał art. 8 ust. 1 pkt 3 brzmienie „17 lat, dla pojazdów określonych w prawie jazdy kategorii B" i dodał pkt 3a ustalający 18 lat dla A2, B+E, C1 i C1+E. Praktyczny skutek dla produktu: **kandydat na kategorię B może legalnie podejść do teorii w wieku 16 lat i 11 miesięcy, bez jednej godziny kursu.**

### 2.6. Reżimy odrębne, których nie wolno mieszać

**Zwolnienie z teorii z mocy § 10 ust. 1 rozporządzenia.** Część osób nie zdaje teorii w ogóle, bo uznaje się je za posiadające pozytywny wynik. Przepis obejmuje: kategorię A dla posiadacza A1 lub A2, kategorie A2, B, C, D dla posiadaczy odpowiednio A1, B1, C1, D1, zdejmowanie ograniczenia do automatycznej skrzyni biegów oraz rozszerzenie z art. 6 ust. 2 ustawy dla posiadacza B ([Dz.U. 2023 poz. 2659](https://api.sejm.gov.pl/eli/acts/DU/2023/2659/text.pdf)). Wystarczy „potwierdzenie uzyskania pozytywnego wyniku egzaminu" w zakresie kategorii bazowej, dokument nie musi być jeszcze wydany.

**Wymiana zagranicznego prawa jazdy.** Art. 14 ust. 1 wymaga wyłącznie części teoretycznej, bez żadnego kursu. Od 3 marca 2026 r. kryterium jest inne niż powszechnie się podaje: art. 4 pkt 8 lit. a [ustawy Dz.U. 2025 poz. 1676](https://api.sejm.gov.pl/eli/acts/DU/2025/1676/text.pdf) zastąpił frazę „nie jest określone w konwencjach o ruchu drogowym, o których mowa w art. 4 ust. 1 pkt 2 lit. a i b" frazą „nie jest zgodne ze wzorem i zakresem danych wymaganych w konwencji o ruchu drogowym, o której mowa w art. 4 ust. 1 pkt 2 lit. b". Nie chodzi już o „spoza konwencji", tylko o niezgodność ze wzorem konwencji wiedeńskiej. Ta sama nowelizacja dodała art. 14 ust. 1a o wymianie prawa jazdy po upływie terminu ważności.

**Ukończenie szkolenia na wyższą kategorię.** Art. 50 ust. 4 pozwala osobie po szkoleniu na A2 przystąpić do egzaminu na A1 lub AM, po szkoleniu na A1 do egzaminu na AM, i analogicznie. Przepis dotyczy całego egzaminu, więc obejmuje teorię i praktykę ([Dz.U. 2025 poz. 1226](https://api.sejm.gov.pl/eli/acts/DU/2025/1226/text.pdf)).

**Kwalifikacja zawodowa działa odwrotnie.** Test kwalifikacyjny kończący kwalifikację wstępną nie jest częścią teoretyczną egzaminu państwowego i nie podlega art. 50 ust. 2 pkt 5. Przeprowadza się go w WORD dopiero „po zakończeniu odpowiednio zajęć szkolnych dla uczniów, zajęć realizowanych w ramach kwalifikacyjnego kursu zawodowego lub kursu umiejętności zawodowych albo po zakończeniu kursu kwalifikacyjnego". **Podstawą jest art. 39b<sup>1</sup> ust. 3 ustawy o transporcie drogowym, nie art. 39b ust. 3**, który brzmi tylko „Kwalifikacja obejmuje zajęcia teoretyczne i praktyczne oraz testy kwalifikacyjne" i nie ustanawia żadnej kolejności ([tekst ustawy o transporcie drogowym, Dz.U. 2025 poz. 1490](https://api.sejm.gov.pl/eli/acts/DU/2025/1490/text.pdf)). Ta pomyłka w numeracji krąży w materiałach branżowych.

**Powtórne podejścia.** Nie ma surowszego reżimu dla powtórki. Za osobę przystępującą po raz pierwszy uznaje się jednak tylko wąską grupę: osobę, która przystępowała w trybie art. 99 ust. 1 pkt 1 lub art. 102 ust. 2 ustawy i uzyskała wynik negatywny, albo przystępuje w związku z odzyskiwaniem uprawnień (§ 10 ust. 10). Zwykły kandydat, który oblał pierwsze podejście, nie jest tym objęty; jego kolejny termin reguluje § 11 ust. 5 (nowy termin na wniosek i po uiszczeniu opłaty), a wyłączenie z art. 50 ust. 2 pkt 5 i tak działa przy każdym podejściu do teorii ([Dz.U. 2023 poz. 2659](https://api.sejm.gov.pl/eli/acts/DU/2023/2659/text.html)).

### 2.7. Prawo jest jednoznaczne, komunikacja WORD nie

To jest realne ryzyko operacyjne dla produktu, a nie spór prawny.

| Ośrodek | Co pisze | Źródło |
|---|---|---|
| WORD Poznań | „istnieje możliwość przystąpienia do części teoretycznej egzaminu państwowego na prawo jazdy przed rozpoczęciem szkolenia w OSK, w sytuacji tej po uzyskaniu pozytywnego wyniku egzaminu odbywa się część praktyczną szkolenia w OSK"; ukończenie OSK oznaczone jako **opcjonalne** przy teorii i **obligatoryjne** przy praktyce | [word.poznan.pl, Zapisy](https://www.word.poznan.pl/egzaminy/zapisy/) |
| WORD Warszawa | „Jeśli czujesz się na siłach, do państwowego egzaminu teoretycznego możesz przystąpić bez szkolenia teoretycznego w OSK" (podstrona kategorii A) | [word.waw.pl, kat. A](https://www.word.waw.pl/egzaminy/egzamin-na-prawo-jazdy/kategorie-prawa-jazdy/kat-a) |
| DORD Wrocław i Legnica | „Osoba może przystąpić również do części teoretycznej egzaminu państwowego w DORD przed rozpoczęciem szkolenia w OSK, w sytuacji tej po uzyskanym wyniku pozytywnym odbywa w OSK wyłącznie część praktyczną kursu" | [dord.dolnyslask.pl, Informacje](https://dord.dolnyslask.pl/wroclaw/oddzial/egzaminy/informacje/) |
| WORD Olsztyn | „Na egzamin możesz zapisać się po ukończeniu kursu na prawo jazdy." | [word.olsztyn.pl](https://word.olsztyn.pl/jak-zapisac-sie-na-egzamin/) |
| WORD Radom, Kalisz, Katowice, Bielsko-Biała, Szczecin, PORD Gdańsk, MORD Kraków, MORD Nowy Sącz, WORD Łódź, Lublin, Białystok, Rzeszów | milczą: wymieniają PKK, PESEL, dokument tożsamości i dowód opłaty, bez rozstrzygnięcia kwestii kursu | m.in. [word.radom.pl](https://word.radom.pl/egzaminy/informacje/), [word.kalisz.pl](http://www.word.kalisz.pl/main.php?strona=2.1), [word.szczecin.pl](https://word.szczecin.pl/sposoby-zapisu/), [mord.krakow.pl](https://mord.krakow.pl/informacje/wymagane-dokumenty/), [word.lublin.pl](https://word.lublin.pl/zapisy-przez-internet-3679) |

Do tego stary opis usługi w API portalu Info-Car stwierdza: „Na egzamin może zapisać się osoba, która ukończyła kurs na prawo jazdy" ([info-car.pl, endpoint treści](https://info-car.pl/wp-json/infocar/word-exam-info)). Ten sam fragment podaje ceny 30 zł i 140 zł, więc jest ewidentnie przestarzały, ale pokazuje, skąd bierze się przekonanie kandydatów i części pracowników.

**Wniosek produktowy:** ustawa jest jednoznaczna, komunikacja ośrodków nie. Produkt informujący kursanta „możesz zdać teorię przed kursem" powinien dodawać ostrzeżenie, że w niektórych WORD-ach trzeba to potwierdzić przed zapisem, oraz podpierać się przepisem, nie samą stroną ośrodka.

---

## 3. Egzamin teoretyczny kategoria po kategorii

### 3.1. Tabela pełna

Kolumna „Zwalnia z teorii" wymienia wyłącznie przesłanki z § 10 ust. 1 [rozporządzenia Dz.U. 2023 poz. 2659](https://api.sejm.gov.pl/eli/acts/DU/2023/2659/text.pdf); lista jest zamknięta. Kolumna „Wiek" podaje stan po 3 marca 2026 r. wg art. 8 ustawy w brzmieniu nadanym [Dz.U. 2025 poz. 1676](https://api.sejm.gov.pl/eli/acts/DU/2025/1676/text.pdf); do egzaminu można przystąpić miesiąc wcześniej.

| Kat. | Egzamin teoretyczny | Zakres pytań | Wiek min. | Zwolnienia i uwagi |
|---|---|---|---|---|
| AM | tak | 20 podstawowych + 12 specjalistycznych dla AM | 14 lat | zwalnia wyłącznie posiadane AM z kodem automatycznej skrzyni; B ani A1 **nie** zwalniają. Ukończenie szkolenia na A1, A2, A lub B uprawnia do przystąpienia do egzaminu na AM (art. 50 ust. 4) |
| A1 | tak | 20 + 12 dla A1 | 16 lat | zwalnia wyłącznie A1 z kodem automatu; AM ani B nie zwalniają |
| A2 | tak | 20 + 12 dla A2 | 18 lat (art. 8 ust. 1 pkt 3a po nowelizacji) | zwalnia posiadane A1 albo potwierdzenie pozytywnego egzaminu na A1 |
| A | tak | 20 + 12 dla A | 24 lata (lub 20 lat przy 2 latach stażu na A2) | zwalnia posiadane A1 **lub** A2, albo potwierdzenie wyniku egzaminu w tych kategoriach |
| B1 | tak | 20 + 12 dla B1 | 16 lat | brak pary zwalniającej poza kodem automatu; posiadacz C lub D jest uznany za osobę, która odbyła szkolenie podstawowe (§ 5 ust. 3 rozp. szkoleniowego), ale to zwolnienie ze **szkolenia**, nie z egzaminu |
| B | tak | 20 + 12 dla B | **17 lat** od 3 marca 2026 r., z ograniczeniami art. 8a | zwalnia posiadane B1 albo potwierdzenie wyniku egzaminu na B1 |
| B+E | **nie występuje** | brak | 18 lat (art. 8 ust. 1 pkt 3a) | egzamin obejmuje wyłącznie część praktyczną; kategoria nie jest wymieniona w art. 51 ust. 2 pkt 1 |
| C1 | tak | 20 + 12 dla C1 | 18 lat (art. 8 ust. 1 pkt 3a) | żadna kategoria nie zwalnia, w szczególności **nie zwalnia B**; posiadanie B jest warunkiem wstępnym, nie zwolnieniem |
| C1+E | **nie występuje** | brak | 18 lat | tylko część praktyczna |
| C | tak | 20 + 12 dla C | 21 lat (18 przy kwalifikacji wstępnej) | zwalnia posiadane C1 albo potwierdzenie wyniku egzaminu na C1 |
| C+E | **nie występuje** | brak | 21 lat (18 przy kwalifikacji wstępnej) | tylko część praktyczna |
| D1 | tak | 20 + 12 dla D1 | 21 lat | brak pary zwalniającej |
| D1+E | **nie występuje** | brak | 21 lat | tylko część praktyczna |
| D | tak | 20 + 12 dla D | 24 lata (21 lub 23 przy kwalifikacji wstępnej) | zwalnia posiadane D1 albo potwierdzenie wyniku egzaminu na D1 |
| D+E | **nie występuje** | brak | 24 lata | tylko część praktyczna |
| T | tak | 20 + 12 dla T | 16 lat | brak pary zwalniającej; **posiadacz B, C1, C, D1 lub D w ogóle nie potrzebuje kat. T** na terytorium RP, bo art. 6 ust. 3 pkt 1 ustawy uprawnia go do ciągnika rolniczego, pojazdu wolnobieżnego i zespołu z przyczepą lekką |
| Pozwolenie na tramwaj | tak | 20 + 12 dla pozwolenia | 21 lat | wymienione wprost w art. 51 ust. 2 pkt 1 |
| Kod 96 (art. 6 ust. 2, zespół do 4250 kg) | **nie** | brak | 18 lat | posiadacz B uznany za mającego pozytywny wynik teorii (§ 10 ust. 1 pkt 4), zdaje wyłącznie praktykę |
| Zdjęcie kodu automatycznej skrzyni | **nie** | brak | jak dla kategorii bazowej | § 10 ust. 1 pkt 3 |

**Dlaczego kategoria B nie przenosi się na C, D, A ani T.** Przyczyna jest konstrukcyjna, nie formalna: 12 z 32 pytań to „pytania z wiedzy specjalistycznej w zakresie poszczególnych kategorii prawa jazdy lub pozwolenia" (§ 19 ust. 4 pkt 2, [Dz.U. 2023 poz. 2659](https://api.sejm.gov.pl/eli/acts/DU/2023/2659/text.html)). Test na B nie sprawdza wiedzy wymaganej dla C czy D, więc nie może jej zastąpić. Potwierdza to praktyka WORD: strona kategorii C+E podaje wprost „Dla tej kategorii egzamin teoretyczny nie obowiązuje", a strona kategorii C nie przewiduje żadnego zwolnienia z teorii ([word.waw.pl, kat. C+E](https://www.word.waw.pl/egzaminy/egzamin-na-prawo-jazdy/kategorie-prawa-jazdy/kat-ce)).

**Otwarte ryzyko interpretacyjne w § 10 ust. 1 pkt 3.** Przepis brzmi szeroko: dotyczy osoby ubiegającej się o AM, A1, A2, A, B1, B, C1, C, D1 lub D, „jeżeli posiadają wydane prawo jazdy kategorii AM, A1, A2, A, B1, B, C1, C, D1 lub D z ograniczeniem do prowadzenia pojazdów wyłącznie z automatyczną skrzynią biegów" ([Dz.U. 2023 poz. 2659](https://api.sejm.gov.pl/eli/acts/DU/2023/2659/text.pdf)). Literalnie nie wymaga, by kategoria posiadana i docelowa były te same. Praktyka WORD i wykładnia celowościowa czytają to jako zdejmowanie kodu w obrębie tej samej kategorii, ale przepis tego nie mówi wprost i nie znaleziono źródła rozstrzygającego. Traktować jako kwestię otwartą.

### 3.2. Struktura egzaminu

| Element | Wartość | Podstawa |
|---|---|---|
| Forma | test jednokrotnego wyboru, pytania generowane w czasie rzeczywistym techniką informatyczną | art. 51 ust. 2 pkt 1 [ustawy](https://api.sejm.gov.pl/eli/acts/DU/2025/1226/text.pdf) |
| Liczba pytań | 32: 20 z wiedzy podstawowej, 12 z wiedzy specjalistycznej | § 19 ust. 4 [rozp.](https://api.sejm.gov.pl/eli/acts/DU/2023/2659/text.html) |
| Rozkład części podstawowej | 10 pytań po 3 pkt (wysokie znaczenie dla BRD), 6 po 2 pkt (średnie), 4 po 1 pkt (niskie) | § 19 ust. 4 pkt 1 |
| Rozkład części specjalistycznej | 6 pytań po 3 pkt, 4 po 2 pkt, 2 po 1 pkt | § 19 ust. 4 pkt 2 |
| Format odpowiedzi | pytania 1 do 20: TAK albo NIE; pytania 21 do 32: A, B albo C | § 19 ust. 6, potwierdzone przez [WORD Lublin](https://word.lublin.pl/egzamin-teoretyczny-i-praktyczny) |
| Maksimum punktów | 74 | § 19 ust. 9 |
| Próg zaliczenia | **68 punktów**, czyli margines błędu 6 punktów | § 19 ust. 10, potwierdzone przez [WORD Katowice](https://word.katowice.pl/egzaminy-na-prawo-jazdy/egzamin-teoria/) |
| Czas | 25 minut (40 minut dla osoby uprawnionej w rozumieniu ustawy o języku migowym) | § 19 ust. 11 |
| Limity cząstkowe | pytanie podstawowe: 20 s na przeczytanie plus 15 s na odpowiedź; pytanie specjalistyczne: 50 s łącznie | § 19 ust. 6 |
| Limity wydłużone (język migowy) | pytanie podstawowe: 40 s plus 15 s; specjalistyczne: 75 s łącznie | § 19 ust. 7 |
| Powrót do pytania | **niemożliwy** po zatwierdzeniu przejściem dalej albo po upływie czasu | § 19 ust. 8 |
| Brak odpowiedzi | równoznaczny z odpowiedzią błędną, 0 punktów | § 19 ust. 8 |
| Wielkość grupy | maksymalnie 20 osób jednocześnie | § 19 ust. 1 |
| Kilka kategorii naraz | dopuszczalne, czas wydłuża się o 25 minut na każdą kolejną kategorię (40 minut dla osób z wydłużonymi limitami) | § 20 [rozp.](https://api.sejm.gov.pl/eli/acts/DU/2023/2659/text.pdf) |

Marginesu błędu nie da się przeliczyć na stałą liczbę pomyłek: dwa błędy w pytaniach po 3 punkty już kończą egzamin wynikiem negatywnym, sześć błędów w pytaniach po 1 punkt jeszcze nie. Ograniczenia z § 20 nie zawierają żadnej listy dozwolonych zestawów kategorii; krążąca po blogach OSK teza o zamkniętych kombinacjach typu „tylko A, C, D i T" nie ma oparcia w przepisie.

**Baza pytań.** Art. 51 ust. 2b nadaje pytaniom, scenariuszom, wizualizacjom i opisom status informacji publicznej, a art. 51 ust. 2c ustala sufit: „Liczba pytań, o których mowa w ust. 2a pkt 2, nie przekracza 4000 pytań" ([lexlege, art. 51](https://lexlege.pl/ustawa-o-kierujacych-pojazdami/art-51/)). Katalog publikuje Ministerstwo Infrastruktury: plik `KATALOG_dla_kandydatow_na_kierowcow_072026.xlsx` wraz z paczkami multimediów i tłumaczeniami migowymi ([gov.pl, Prawo jazdy](https://www.gov.pl/web/infrastruktura/prawo-jazdy?partner_id=877)). W komunikacie z 23 marca 2026 r. resort podał liczbę **3505 pytań w katalogu losowanym na egzaminach**, przy okazji informacji o ośmiu pytaniach z błędami usuniętych z systemów WORD ([komunikat Komisji do spraw weryfikacji pytań](https://www.gov.pl/web/infrastruktura/komunikat-komisji-do-spraw-weryfikacji-i-rekomendacji-pytan-egzaminacyjnych)). Nie należy mylić tej liczby z ustawowym sufitem 4000 ani z historyczną liczbą 3697 z okresu odtajnienia bazy.

**Filmy.** Ani ustawa, ani rozporządzenie nie używają słowa „film" ani „animacja", mówią o scenariuszach, wizualizacjach i opisach. Że filmy realnie występują, wynika z publikowanych przez resort paczek multimediów oraz z opisów WORD: „Projekcja filmu wyświetla się tylko jeden raz. Projekcja filmu kończy się stop klatką, która trwa przez cały czas przeznaczony na udzielenie odpowiedzi" ([WORD Zielona Góra](https://www.zgora.wordy.pl/PL/3269/-_Przebieg_egzaminu_teoretycznego/)). Nie znaleziono przepisu określającego maksymalną długość filmu ani osobnego czasu na jego obejrzenie.

**Zakres merytoryczny.** Art. 51 ust. 1 pkt 1 opisuje przedmiot sprawdzenia: zasady i przepisy służące bezpiecznemu poruszaniu się pojazdem po drodze publicznej, zagrożenia związane z ruchem drogowym, obowiązki kierującego i właściciela pojazdu oraz postępowanie w sytuacjach nadzwyczajnych ([arslege, art. 51](https://arslege.pl/cel-i-zakres-egzaminu-panstwowego/k522/a68454/)).

### 3.3. Sytuacje szczególne

**Język obcy.** Egzamin bywa dostępny po angielsku, niemiecku i ukraińsku, ale **nie wynika to z żadnego przepisu**: rozporządzenie reguluje wyłącznie tłumacza przysięgłego i język migowy. Wersje językowe są cechą oprogramowania egzaminacyjnego i różnią się między ośrodkami. WORD Białystok podaje: „Dostępne języki na egzaminy teoretyczne na wszystkie kategorie prawa jazdy, to: język polski, język angielski, język niemiecki, język ukraiński dla kategorii B, B1 i C, C1" ([word.bialystok.pl](https://word.bialystok.pl/egzaminy/teoretyczny/)). WORD Szczecin podaje ukraiński węziej, dla B i C ([word.szczecin.pl](https://word.szczecin.pl/egzamin-teoretyczny/)), a WORD Olsztyn wymienia tylko angielski i niemiecki. Język wskazuje się na etapie zapisu.

**Tłumacz przysięgły.** Dopuszczalny, ale z dwoma twardymi ograniczeniami: zapewnia go i opłaca sam zdający, a na sali może przebywać „nie dłużej niż do czasu rozpoczęcia testu" (§ 18 ust. 1 pkt 4, [Dz.U. 2023 poz. 2659](https://api.sejm.gov.pl/eli/acts/DU/2023/2659/text.html)). Tłumacz pomaga więc zrozumieć zasady egzaminu, a nie tłumaczy pytań w trakcie testu. Przy części praktycznej takiego ograniczenia czasowego nie ma (§ 18 ust. 2 pkt 5 i ust. 3 pkt 5). Potwierdza to WORD Szczecin: „Tłumacza przysięgłego zapewnia sobie osoba egzaminowana. Tłumacz może przebywać w sali egzaminacyjnej wyłącznie do momentu rozpoczęcia testu."

**Osoby głuche i słabosłyszące.** Osoba uprawniona w rozumieniu art. 2 ust. 1 pkt 1 ustawy z 19 sierpnia 2011 r. o języku migowym ma: wydłużone limity cząstkowe (40 s, 15 s, 75 s), egzamin trwający 40 minut (§ 19 ust. 7 i 11) oraz **nieodpłatną** pomoc tłumacza języka migowego lub systemu językowo-migowego zapewnianą przez WORD (art. 56 ust. 7). Jeżeli zdający zapewni tłumacza sam, WORD ma obowiązek stworzyć mu warunki pomocy (art. 56 ust. 8, [lexlege](https://lexlege.pl/ustawa-o-kierujacych-pojazdami/art-56/)). W samym teście rolę tłumaczenia przejmuje wideo w PJM: Ministerstwo publikuje osobny plik z tłumaczeniami migowymi pytań ([gov.pl](https://www.gov.pl/web/infrastruktura/prawo-jazdy?partner_id=877)).

**Dysleksja.** § 18 ust. 4 przewiduje **wyłącznie** egzamin indywidualny z drugim egzaminatorem w roli lektora, dla osoby posiadającej opinię poradni psychologiczno-pedagogicznej: „Egzaminator wyznaczony przez koordynatora lub egzaminatora nadzorującego czyta osobie egzaminowanej treść pytań i odpowiedzi wyświetlane na monitorze komputera. Pozostałe zasady przeprowadzania tego egzaminu nie ulegają zmianie" ([Dz.U. 2023 poz. 2659](https://api.sejm.gov.pl/eli/acts/DU/2023/2659/text.html)). **Dysleksja nie daje wydłużonego czasu.** Limity 40 s, 15 s, 75 s i 40 minut dotyczą wyłącznie osób uprawnionych w rozumieniu ustawy o języku migowym. Materiały szkół jazdy masowo mylą te dwa reżimy. Tryb wnioskowania nie jest uregulowany centralnie: WORD Zielona Góra wymaga podania do dyrektora z opinią poradni, numerem PKK i PESEL, dopuszcza drogę mailową i wyznacza osobny termin ([word.zgora](https://www.zgora.wordy.pl/PL/3244/-_Egzaminy_teoretyczne_dla_dyslektykow_i_slabo_czytajacych/)).

**Kanał zapisu.** Od 4 maja 2026 r. usługa zapisu została przeniesiona z info-car.pl na rządowy Portal e-Usług info-kierowca.pl, prowadzony przez PWPW i finansowany z KPO. Rezerwacja wymaga cyfrowej weryfikacji tożsamości, co miało uciąć rezerwacje botami: „W dniu 4 maja 2026 r. usługa »Zapisz się na egzamin na prawo jazdy« została przeniesiona i uruchomiona w nowej odsłonie dostępnej w Portalu e-Usług" ([MORD Tarnów](https://www.mord.tarnow.pl/index.php/egzaminy/zapisy-przez-internet/)); analogiczny komunikat wydał [WORD Poznań](https://www.word.poznan.pl/aktualnosci/nowy-portal-e-uslug/) 5 maja 2026 r. i [WORD Białystok](https://word.bialystok.pl/news/2026/usluga-zapisz-sie-na-egzamin-na-prawo-jazdy-przeniesiona/). Info-Car nie został wyłączony z dnia na dzień, jego funkcje są wygaszane sukcesywnie ([Prawo.pl, 26.02.2026](https://www.prawo.pl/prawo/prawo-jazdy-info-kierowca-info-car-terminy-egzaminow,1539567.html)). Uwaga produktowa: część stron WORD nadal linkuje do starego adresu, a niektóre ośrodki zastrzegają odrębne zasady, na przykład WORD Bielsko-Biała: „TYLKO W BIURZE OBSŁUGI KLIENTA jest możliwe ustalenie terminu egzaminu w ciągu 30 dni" ([word.bielsko.pl](https://word.bielsko.pl/wyznaczanie-terminu-egzaminu/)).

**Czas oczekiwania na samą teorię jest krótki i lokalny.** WORD Włocławek podaje (aktualizacja 12.08.2026): teoria 12 dni dla B, 13 dni dla A/A1/A2/AM, 9 dni dla C i D, 14 dni dla T, przy 27 dniach na praktykę kat. B ([word.wloclawek.pl](https://www.word.wloclawek.pl/info,more,35.html)). WORD Lublin podaje pełny pakiet 2 do 3 tygodni, ale sam egzamin teoretyczny **1 dzień** ([word.lublin.pl](https://word.lublin.pl/czas-oczekiwania-na-egzamin)). WORD Piła publikuje te dane wyłącznie w PDF ([word.pila.pl](https://word.pila.pl/egzaminy/liczba-dni-oczekiwania-na-egzamin/)). Nie istnieje jedno maszynowo czytelne źródło kolejek dla całego kraju, a większość ośrodków (Warszawa, Radom, Kraków, Nowy Sącz, Katowice, Bielsko-Biała, Szczecin, Gdańsk, Łódź, Lublin, Białystok, Rzeszów) nie publikuje stałej informacji o czasie oczekiwania, tylko odsyła do bieżącej dostępności w systemie rezerwacji. Wąskim gardłem jest praktyka, nie teoria.

---

## 4. Szkolenie teoretyczne kategoria po kategorii

Podstawa: § 9 [rozporządzenia Ministra Infrastruktury i Budownictwa z 4 marca 2016 r., t.j. Dz.U. 2018 poz. 1885](https://api.sejm.gov.pl/eli/acts/DU/2018/1885/text.html). Godziny **nie są w tabeli załącznika nr 1** (załącznik zawiera tylko tematy zajęć), lecz w treści § 9 ust. 1. Ostatnia nowelizacja rozporządzenia to [Dz.U. 2023 poz. 2317](https://api.sejm.gov.pl/eli/acts/DU/2023/2317/text.html), która zmieniła § 6, § 14, § 16 i dodała załącznik nr 4a (żołnierze dobrowolnej zasadniczej służby wojskowej), nie ruszając § 5, § 9, § 10, § 11 ani § 19. Rejestr ELI nie wykazuje żadnej zmiany z lat 2024 do 2026 ([metryka Dz.U. 2016 poz. 280](https://api.sejm.gov.pl/eli/acts/DU/2016/280/references)).

### 4.1. Tabela godzin minimalnych

| Kat. | Teoria (§ 9 ust. 1 pkt 1) | Pierwsza pomoc | Razem teoria | Praktyka (§ 9 ust. 1 pkt 2) |
|---|---|---|---|---|
| AM | 5 h | 1 h (lit. e) | **6 h** | 5 h |
| A1 | 26 h | 4 h | **30 h** | 20 h |
| A2 | 26 h | 4 h | **30 h** | 20 h |
| A | 26 h | 4 h | **30 h** | 20 h |
| B1 | 26 h | 4 h | **30 h** | 30 h |
| B | 26 h | 4 h | **30 h** | 30 h |
| B+E | **brak minimum** | nie dotyczy | ustala instruktor | 15 h |
| C1 | 20 h | uznana z kat. B (§ 5 ust. 4) | **20 h** | 20 h |
| C1+E | **brak minimum** | nie dotyczy | ustala instruktor | 20 h |
| C | 20 h | uznana z kat. B | **20 h** | 30 h (20 h dla żołnierzy, § 9 ust. 1 pkt 5) |
| C+E | **brak minimum** | nie dotyczy | ustala instruktor | 25 h |
| D1 | 20 h | uznana z kat. B | **20 h** | 30 h |
| D1+E | **brak minimum** | nie dotyczy | ustala instruktor | 20 h |
| D | 20 h | uznana z kat. B | **20 h** | 60 h |
| D+E | **brak minimum** | nie dotyczy | ustala instruktor | 25 h |
| T | 26 h | 4 h | **30 h** | 20 h |
| Pozwolenie (tramwaj) | 26 h | 4 h | **30 h** | 30 h |

Dwie rzeczy warte podkreślenia. Po pierwsze, popularne „30 godzin teorii dla kategorii B" to w przepisie **26 godzin wykładów plus osobne 4 godziny pierwszej pomocy**, i to rozbicie ma znaczenie przy redukcjach. Po drugie, dla kategorii z przyczepą rozporządzenie **w ogóle nie ustala minimum teorii**: kategorie te nie pojawiają się w § 9 ust. 1 pkt 1, a część I załącznika nr 1 (program teoretyczny) nie zawiera oznaczeń B+E, C1+E, C+E, D1+E ani D+E. Obowiązuje wtedy zasada ogólna z § 9 ust. 1 zdanie wstępne: liczbę godzin „ustala indywidualnie instruktor prowadzący w porozumieniu z tą osobą".

Dla kategorii AM warto zapamiętać literę e), dodaną nowelizacją Dz.U. 2016 poz. 1584 z mocą od 31 października 2016 r.: minimum to **6 godzin teorii, nie 5**. Strony ośrodków szkolenia często tego nie uwzględniają, a niektóre podają liczby wprost sprzeczne z przepisem, na przykład „nie może to być mniej niż 10 godzin szkolenia teoretycznego i 10 godzin szkolenia praktycznej" ([OSK Jacek Siedlce](https://jacek.siedlce.net/program/kategoria-am/)), co jest po prostu nieprawdą.

### 4.2. Wszystkie redukcje godzin

**Redukcja 1: szkolenie równoległe na kilka kategorii** (§ 9 ust. 2 pkt 1). Teoria z grupy 26-godzinnej spada o 10 godzin (do 16 h dla każdej kategorii), z grupy 20-godzinnej o 5 godzin (do 15 h), a zajęcia z pierwszej pomocy przeprowadza się **tylko raz** dla wszystkich kategorii. Warunek techniczny z § 9 ust. 2a: szkolenie równoległe to szkolenie prowadzone w tym samym czasie i przez ten sam podmiot, a obniżka działa tylko wtedy, gdy oba szkolenia zakończą się przed pierwszym podejściem do egzaminu państwowego w którejkolwiek z tych kategorii.

**Redukcja 2: pełne zniesienie minimum teorii dla par B1 do B, C1 do C, D1 do D** (§ 9 ust. 1 pkt 3): „wymagania, o których mowa w pkt 1, nie dotyczą osób ubiegających się o prawo jazdy kategorii B, C lub D, jeżeli posiadają prawo jazdy odpowiednio kategorii B1, C1 lub D1 albo zaświadczenie o uzyskaniu pozytywnego wyniku egzaminu państwowego w zakresie prawa jazdy odpowiednio kategorii B1, C1 lub D1". Teoria spada do zera godzin obowiązkowych.

**Redukcja 3: pełne zniesienie minimum teorii dla A1 do A2 oraz A1 lub A2 do A** (§ 9 ust. 1 pkt 4). Zero teorii, a praktyka spada o 10 godzin (§ 9 ust. 2 pkt 3), czyli z 20 do 10 godzin.

**Redukcja 4: zwolnienie z art. 23a ustawy, najmocniejsze i najczęściej pomijane.** Osoba z pozytywnym wynikiem części teoretycznej egzaminu państwowego „jest zwolniona z odbywania zajęć, o których mowa odpowiednio w art. 23 ust. 2 pkt 1 lub ust. 5 pkt 1, oraz odpowiednio z części teoretycznej egzaminu wewnętrznego, o którym mowa w art. 23 ust. 4, lub części teoretycznej ćwiczeń sprawdzających, o których mowa w art. 23 ust. 5 pkt 3" ([Dz.U. 2025 poz. 1226](https://api.sejm.gov.pl/eli/acts/DU/2025/1226/text.pdf)). Zwolnienie działa **z mocy ustawy**, nie jest decyzją OSK ani starosty, i nie ma cezury czasowej. Ścieżka tramwajowa jest w tym przepisie obsłużona równolegle: przy pozwoleniu odpowiednikiem egzaminu wewnętrznego są ćwiczenia sprawdzające.

**Redukcja 5: uznanie całego szkolenia podstawowego** (§ 5 ust. 3 rozporządzenia szkoleniowego), czyli zero teorii i zero praktyki. Dotyczy ubiegania się o B1 lub B przez posiadacza C lub D oraz zdejmowania ograniczenia do automatycznej skrzyni biegów w tej samej kategorii.

**Redukcja 6: uznanie pierwszej pomocy** (§ 5 ust. 4). Przy rozszerzaniu z kategorii B na B+E, C1, C1+E, C, C+E, D1, D1+E, D lub D+E uznaje się, że osoba odbyła szkolenie z pierwszej pomocy w ramach kategorii B.

**Redukcje praktyki, dla kompletu** (§ 9 ust. 2 pkt 2 i 3): C1 lub C minus 10 h przy posiadanym D1 lub D albo przy równoległym C1+E lub C+E; D minus 20 h przy posiadanym C1 lub C; D1 lub D minus 20 h przy równoległym D1+E lub D+E; A2, A lub B minus 10 h przy posiadanym odpowiednio A1, A2 lub B1. Wyliczenia końcowe: C dla posiadacza D to 20 h zamiast 30, D dla posiadacza C to 40 h zamiast 60, A dla posiadacza A2 to 10 h zamiast 20, B dla posiadacza B1 to 20 h zamiast 30.

### 4.3. Czego w katalogu redukcji nie ma

**Posiadanie kategorii B nie zmniejsza godzin teorii na C ani na D. Posiadanie C nie zmniejsza teorii na D.** To ustalenie z braku przepisu, potwierdzone przeczytaniem całego § 9 ust. 1 i 2 oraz § 5 ust. 3 i 4. Posiadacz B idący na C robi pełne 20 godzin teorii i pełne 30 godzin praktyki; jedyne, co dostaje, to uznanie pierwszej pomocy, która i tak nie wchodzi do tych 20 godzin. Kto twierdzi inaczej, prawdopodobnie myli to z kwalifikacją wstępną kierowców zawodowych, regulowaną odrębnym rozporządzeniem.

**Ostrożnie z formułowaniem tezy „katalog nie zna egzaminu państwowego".** § 9 ust. 1 pkt 3 wprost dopuszcza jako podstawę zwolnienia „zaświadczenie o uzyskaniu pozytywnego wyniku egzaminu państwowego" w zakresie B1, C1 lub D1, a § 9 ust. 2 pkt 2 lit. a i c obniżają praktykę po zdanym egzaminie na inną kategorię. Poprawne sformułowanie brzmi: w katalogu nie ma zdanego egzaminu teoretycznego na **tę samą** kategorię jako podstawy częściowego skrócenia, bo dla tej samej kategorii ustawa daje coś mocniejszego, pełne zwolnienie z art. 23a.

### 4.4. Długość godziny, limity dzienne, kolejność zajęć

| Zasada | Treść | Podstawa |
|---|---|---|
| Godzina teorii | 45 minut | § 10 [rozp.](https://api.sejm.gov.pl/eli/acts/DU/2018/1885/text.html) |
| Godzina praktyki | 60 minut | § 10 |
| Limit dzienny teorii | **nie istnieje** | brak przepisu; § 11 dotyczy wyłącznie części praktycznej |
| Limit praktyki, faza 1 | 2 h dziennie przez pierwsze 4 h szkolenia (AM, A1, A2, A) albo pierwsze 8 h (pozostałe kategorie i pozwolenie) | § 11 ust. 1 pkt 1 |
| Limit praktyki, faza 2 | 3 h dziennie po przekroczeniu progu z fazy 1 | § 11 ust. 1 pkt 2 |
| Limit praktyki, faza 3 | 4 h dziennie po zakończeniu 50 procent godzin praktyki, **tylko** dla C1, C1+E, C, C+E, D1, D1+E, D, D+E i pozwolenia | § 11 ust. 1 pkt 3 |
| Kolejność | praktykę rozpoczyna się po przeprowadzeniu teorii, „o ile część teoretyczna szkolenia jest wymagana" | § 9 ust. 3 pkt 1 |
| Jazdy poza obszarem zabudowanym | min. 3 h (AM, A1, A2, A, B1), 4 h (B, B+E, C1, C, C1+E, D1+E, T), 10 h (D1, C+E, D+E), 20 h (D); łącznie na odcinku nie krótszym niż 50 km w trakcie jednych zajęć | § 9 ust. 3 pkt 2 i 3 |

Praktyczny wniosek: dla kategorii B sufitem jest **3 godziny jazd dziennie**, nigdy 4. Dla teorii sufitu nie ma, co jest podstawą modeli intensywnych i weekendowych. 30 godzin teorii kat. B to 22,5 godziny zegarowej, a 30 godzin praktyki to 30 godzin zegarowych.

### 4.5. Indywidualizacja czasu: tylko w górę

Art. 23 ust. 6 ustawy: „Czas poświęcony na przeprowadzenie zajęć (...) powinien być dostosowany do umiejętności i predyspozycji osoby szkolonej, nie krótszy jednak od minimalnych wymagań określonych dla uprawnień danej kategorii prawa jazdy lub pozwolenia na kierowanie tramwajem" ([Dz.U. 2025 poz. 1226](https://api.sejm.gov.pl/eli/acts/DU/2025/1226/text.pdf)). Nie ma tu klauzuli uznaniowej, trybu wniosku ani organu, który mógłby obniżyć próg w indywidualnej sprawie. § 9 ust. 1 daje natomiast instruktorowi prowadzącemu, **w porozumieniu z kursantem**, legalne narzędzie do ustalenia liczby godzin powyżej minimum.

### 4.6. Egzamin wewnętrzny w OSK

Egzamin wewnętrzny to ustawowy element szkolenia („kontrolne sprawdzenie poziomu osiągniętej wiedzy i umiejętności", art. 23 ust. 2 pkt 4). Art. 23 ust. 4: „Egzamin wewnętrzny jest przeprowadzany po ukończeniu części teoretycznej i części praktycznej szkolenia oraz nauki udzielania pierwszej pomocy (...) przez instruktora lub wykładowcę wyznaczonych przez kierownika podmiotu prowadzącego szkolenie. Wykładowca przeprowadza wyłącznie część teoretyczną egzaminu wewnętrznego" ([Dz.U. 2025 poz. 1226](https://api.sejm.gov.pl/eli/acts/DU/2025/1226/text.pdf)). Rozporządzenie dzieli go na część teoretyczną (test komputerowy w sali wykładowej) i praktyczną, przeprowadzaną „po uzyskaniu przez osobę szkoloną pozytywnego wyniku z części teoretycznej egzaminu, jeżeli jest wymagana" (§ 19, [t.j. Dz.U. 2018 poz. 1885](https://eli.gov.pl/api/acts/DU/2018/1885/text/O/D20181885.pdf)). Klauzule „o ile jest wymagana" i „jeżeli jest wymagana" istnieją właśnie po to, żeby obsłużyć osobę z art. 23a.

**Zdana teoria państwowa nie zastępuje egzaminu wewnętrznego, znosi tylko jego część teoretyczną.** Część praktyczna pozostaje warunkiem wydania zaświadczenia także dla osoby zwolnionej.

**Warunki wydania zaświadczenia, dwa reżimy:**

| Sytuacja | Teoria | Praktyka i pierwsza pomoc | Egzamin wewnętrzny | Podstawa |
|---|---|---|---|---|
| Kursant zwykły | min. **80 procent** zajęć teoretycznych | 100 procent | wynik pozytywny | art. 27 ust. 4 |
| Kursant z art. 23a | pomijana w ogóle | 100 procent | wynik pozytywny | art. 27 ust. 4a |

Próg 80 procent (art. 27 ust. 4 pkt 1 lit. a) jest ustawową tolerancją nieobecności, o której większość materiałów milczy: zwykły kursant może legalnie opuścić do 20 procent godzin teorii i nadal dostać zaświadczenie. Nie jest to skrócenie programu, bo godziny z § 9 się nie zmniejszają, a OSK nadal raportuje ich liczbę do PKK.

Przy e-learningu kolejność jest inna: art. 23 ust. 4a nakazuje przeprowadzić część teoretyczną egzaminu wewnętrznego zaraz po zakończeniu zajęć teoretycznych, nie dopiero po całym kursie.

**Ostrzeżenie interpretacyjne.** Krążąca teza, że do egzaminu wewnętrznego można przystąpić dopiero po odbyciu minimalnej programowej liczby godzin i teorii, i praktyki, opiera się na starym materiale branżowym z 2012 r. ([wartowiedziec.pl](https://wartowiedziec.pl/komunikacja-i-transport/8795-kiedy-osk-powinna-przeprowadzi-cz-teoretyczn-egzaminu-wewntrznego)), a przepisy o egzaminie wewnętrznym takiego warunku nie zawierają. Art. 27 ust. 4a wprost przewiduje sytuację, w której do egzaminu wewnętrznego przystępuje osoba bez ani jednej godziny teorii.

### 4.7. Przeniesienie kursu do innego OSK i zaliczanie godzin

To pytanie wraca w każdej rozmowie o produkcie dla szkół jazdy, więc warto je domknąć.

Przerwanie szkolenia: kierownik OSK „podkreśla i podpisuje kartę po ostatniej wpisanej pozycji", kursant **zachowuje oryginał karty przeprowadzonych zajęć**, a ośrodek załącza do swojej dokumentacji kopię lub jej elektroniczny odpowiednik (§ 14 ust. 1 i 2). OSK nie może zatrzymać karty jako zabezpieczenia płatności. Kierownik zwalnia też uprzednio zablokowany profil kandydata na kierowcę, żeby mógł go pobrać kolejny podmiot (§ 14 ust. 3).

Kontynuacja: „Osoba szkolona, kontynuując szkolenie w innym podmiocie prowadzącym szkolenie, przekazuje jego kierownikowi kartę przeprowadzonych zajęć (...). Kierownik ośrodka szkolenia kierowców lub innego podmiotu prowadzącego szkolenie stosuje odpowiednio przepisy § 6 ust. 1-4, zachowując poprzednią kartę przeprowadzonych zajęć w prowadzonej dokumentacji" (§ 15, [t.j. Dz.U. 2018 poz. 1885](https://api.sejm.gov.pl/eli/acts/DU/2018/1885/text.html)). Przy dokumentacji elektronicznej przekazuje się plik i oryginał wydruku. Nie ma tu ani zgody dotychczasowego OSK, ani karencji.

Karta jest dowodem: każde zajęcia potwierdza się w niej dwukrotnie, przy rozpoczęciu (data, godzina, numer ewidencyjny prowadzącego) i po zakończeniu (godzina zakończenia, podpisy prowadzącego i kursanta), § 8 ust. 1. Nowy kierownik wpisuje potem do PKK między innymi „liczbę godzin zajęć teoretycznych" i „liczbę godzin zajęć praktycznych" za całe szkolenie (§ 16 ust. 1 pkt 5 i 6).

**Luka:** żaden przepis nie mówi wprost, że nowy OSK **musi** zaliczyć godziny z karty poprzednika. Konstrukcja przepisów (karta jako dowód, obowiązek jej zachowania, obowiązek wpisania łącznej liczby godzin) przemawia za zaliczeniem, ale odpowiedzialność za zaświadczenie ponosi kierownik nowego ośrodka i to on de facto rozstrzyga. Nie znaleziono interpretacji ministerialnej ani stanowiska starostwa rozstrzygającego tę kwestię.

**Nie mylić pojęć.** „Szkolenie uzupełniające" (§ 5 ust. 1 pkt 2) przysługuje tylko osobie, która **ukończyła** szkolenie podstawowe, a jego zakres ustalają wspólnie kursant i kierownik OSK; to jazdy doszkalające, nie narzędzie przenoszenia kursu. „Kurs uzupełniający" w tej ustawie w ogóle nie dotyczy kursantów, tylko instruktorów i wykładowców rozszerzających uprawnienia (art. 35 ust. 2 i 4 ustawy, § 26 rozporządzenia, [lexlege](https://lexlege.pl/ustawa-o-kierujacych-pojazdami/rozdzial-6-instruktorzy-i-wykladowcy/7694/)). „Kwalifikacja wstępna uzupełniająca" to jeszcze inna instytucja, z ustawy o transporcie drogowym.

---

## 5. E-learning części teoretycznej

### 5.1. Podstawa prawna i granica zakresu

Art. 23 ust. 3 ustawy: „Wykłady, o których mowa w ust. 2 pkt 1, mogą być przeprowadzone w formie nauczania na odległość z wykorzystaniem technik komputerowych i Internetu pod nadzorem ośrodka szkolenia kierowców" ([Dz.U. 2025 poz. 1226](https://api.sejm.gov.pl/eli/acts/DU/2025/1226/text.pdf)). Na odległość można przenieść **wyłącznie wykłady** z art. 23 ust. 2 pkt 1. Nauka udzielania pierwszej pomocy (odrębna pozycja programu) i część praktyczna pozostają stacjonarne.

### 5.2. Kto może prowadzić: monopol „super OSK"

Art. 26 ust. 2: „Szkolenie osób w formie nauczania na odległość z wykorzystaniem technik komputerowych i Internetu, o którym mowa w art. 23 ust. 3, jest prowadzone wyłącznie przez ośrodek szkolenia kierowców posiadający poświadczenie potwierdzające spełnianie dodatkowych wymagań" ([Dz.U. 2025 poz. 1226](https://api.sejm.gov.pl/eli/acts/DU/2025/1226/text.pdf)). Zwykły OSK nie może zaliczyć kursantowi godzin teorii przerobionych online jako części kursu.

Warunki poświadczenia (art. 31 ust. 1, brzmienie **po 3 marca 2026 r.**):

| Wymóg | Szczegół |
|---|---|
| Staż | prowadzenie OSK co najmniej od 5 lat |
| Baza | lokal biurowy, sala wykładowa, zabezpieczony plac manewrowy |
| Pojazdy | co najmniej jeden własny lub w leasingu; kat. A i B nie starsze niż 5 lat, kat. C nie starsze niż 7 lat, kat. D nie starsze niż 12 lat |
| Kadra | dwóch instruktorów z co najmniej 5-letnim stażem w kat. B lub C, instruktor w kategorii objętej poświadczeniem, osoba z przygotowaniem pedagogicznym |
| Akredytacja kuratora oświaty | **UCHYLONA**: art. 4 pkt 9 [ustawy Dz.U. 2025 poz. 1676](https://api.sejm.gov.pl/eli/acts/DU/2025/1676/text.pdf) uchylił art. 31 ust. 1 pkt 5 ze skutkiem od 3 marca 2026 r. |

Poświadczenie wydaje starosta w drodze decyzji, za opłatą **500 zł** (§ 6 [rozporządzenia Dz.U. 2019 poz. 596](https://api.sejm.gov.pl/eli/acts/DU/2019/596/text.html); ustawowy pułap to dziś 600 zł, art. 32 ust. 1 pkt 3 lit. b). Zachowuje ważność „do czasu zmiany stanu faktycznego stanowiącego podstawę wydania poświadczenia" (art. 31 ust. 6), a przedsiębiorca ma 14 dni na zawiadomienie o takiej zmianie (art. 31 ust. 7). Powtarzana na wielu stronach informacja o pięcioletniej ważności poświadczenia jest nieaktualna. Aktualna karta usługi urzędowej potwierdza zarówno opłatę, jak i brak akredytacji kuratora w wykazie dokumentów ([BIP Wrocławia, aktualizacja 3 marca 2026 r.](https://bip.um.wroc.pl/sprawa-do-zalatwienia/8601/wydanie-poswiadczenia-potwierdzajacego-spelnianie-dodatkowych-wymagan-przedsiebiorcy-prowadzacego-osrodki-szkolenia-kierowcow)).

Od około 6 sierpnia 2026 r. kurs może prowadzić także branżowe centrum umiejętności: art. 5 pkt 1 [ustawy z 29 maja 2026 r. (Dz.U. 2026 poz. 982)](https://api.sejm.gov.pl/eli/acts/DU/2026/982/text.pdf) dodał art. 26 ust. 1 pkt 1a oraz art. 26a. Art. 26 ust. 2 nie został ruszony, więc **BCU nie prowadzi nauczania na odległość**.

### 5.3. Wymagania techniczne platformy

§ 4 pkt 4 rozporządzenia szkoleniowego (paragraf nie dzieli się na ustępy, ma punkty 1 do 4) wymaga specjalistycznego oprogramowania zapewniającego co najmniej ([t.j. Dz.U. 2018 poz. 1885](https://api.sejm.gov.pl/eli/acts/DU/2018/1885/text.html)):

- przydzielenie osobie szkolonej **indywidualnego identyfikatora** pozwalającego bezpośrednio śledzić jej postępy w nauce;
- przeprowadzenie zajęć **w zakresie i w czasie wymaganych programem szkolenia**;
- **zabezpieczenie przed ingerencją w kolejność** prowadzonych zajęć;
- **test sprawdzający wiedzę po każdym module** tematycznym wraz z zabezpieczeniem jego wyniku;
- możliwość kontynuowania szkolenia **wyłącznie po uzyskaniu pozytywnego wyniku** z tego testu.

Dodatkowo § 4 pkt 1 lit. b wymaga w sali wykładowej „stanowisk komputerowych przeznaczonych do prowadzenia szkolenia w sposób, o którym mowa w art. 23 ust. 3 ustawy". E-learning ustawowy nie jest więc udostępnieniem nagrań: platforma ma egzekwować kolejność, czas i zaliczenia.

### 5.4. Jak dokumentuje się godziny

| Element | Zasada ogólna | Przy nauczaniu na odległość |
|---|---|---|
| Karta przeprowadzonych zajęć | potwierdzenie przy rozpoczęciu (data, godzina, numer ewidencyjny) i po zakończeniu (godzina zakończenia, dwa podpisy), § 8 ust. 1 | wykładowca lub instruktor potwierdza **jednorazowo po zakończeniu wszystkich zajęć**, § 8 ust. 3 |
| Postać dokumentacji | papierowa albo elektroniczna w systemie teleinformatycznym umożliwiającym niezwłoczny odczyt lub wydruk całości lub części danych, § 6 ust. 7 | bez zmian |
| Harmonogram zajęć teoretycznych | terminy, miejsce, godziny rozpoczęcia i zakończenia, art. 27 ust. 1 pkt 2a | przepis **nie zawiera** odrębnej reguły dla e-learningu |
| Zgłoszenie do starosty | lista uczestników i informacja o terminie, czasie i miejscu pierwszych zajęć teoretycznych najpóźniej w następnym dniu roboczym, art. 27 ust. 1 pkt 1 i 2 | bez zmian |
| Aktualizacja PKK | nazwa i numer podmiotu, daty rozpoczęcia i zakończenia, kategoria, liczba godzin teoretycznych i praktycznych, numer instruktora, § 16 ust. 1 | bez zmian; pole godzin ma odzwierciedlać stan faktyczny |

Wypełnianie harmonogramu „na bieżąco przez program komputerowy lub nadzorującego ten proces instruktora lub wykładowcę" to **interpretacja resortu zreferowana przez portal branżowy**, nie treść przepisu ([Szkoła Jazdy, 2019](https://www.szkola-jazdy.pl/e-learning-w-harmonogramie-szkolen/)). Jest to jedyne praktyczne rozwiązanie, skoro kursant uczy się w dowolnych porach, ale przy sporze z nadzorem nie ma za sobą litery ustawy.

Warto pamiętać, że wystawienie zaświadczenia niezgodnie ze stanem faktycznym jest samodzielną przesłanką sankcji wobec OSK (art. 45 ust. 1 pkt 3 ustawy). Dla kursanta zwolnionego z teorii pole liczby godzin w PKK musi pokazywać stan rzeczywisty, a nie fikcyjne 30 godzin.

### 5.5. Poluzowanie covidowe: przepis żywy, ale martwy

Art. 15zzzu<sup>2</sup> ustawy z 2 marca 2020 r. pozwalał **każdemu** podmiotowi prowadzić część teoretyczną z art. 23 ust. 2 pkt 1 „przy wykorzystaniu metod on-line polegających na transmisji w czasie rzeczywistym dźwięku i obrazu między osobą prowadzącą taką część a jej uczestnikami", i to nie tylko wykłady, ale całą część teoretyczną ([t.j. Dz.U. 2025 poz. 764](https://api.sejm.gov.pl/eli/acts/DU/2025/764/text.pdf)). Przepis obowiązywał w okresie stanu zagrożenia epidemicznego albo epidemii, z możliwością dokończenia rozpoczętych zajęć przez maksymalnie 30 dni po odwołaniu. Stan zagrożenia epidemicznego odwołano z dniem 1 lipca 2023 r. ([Dz.U. 2023 poz. 1118](https://api.sejm.gov.pl/eli/acts/DU/2023/1118/text.html)), więc od około 31 lipca 2023 r. przepis nie ma zastosowania, mimo że formalnie nadal figuruje w tekście jednolitym. To był zresztą wykład zdalny na żywo, a nie e-learning asynchroniczny.

### 5.6. Skala zjawiska i praktyka rynkowa

Tu kończy się twarde prawo, a zaczyna obszar słabo udokumentowany.

- **Nie istnieje jeden publiczny rejestr krajowy „super OSK".** Wykazy prowadzą poszczególne starostwa w BIP, często jako pliki DOC lub PDF. Nie udało się znaleźć wiarygodnego, aktualnego zestawienia liczby ośrodków z poświadczeniem, więc twierdzenie branżowe „super OSK jest niewiele" pozostaje niepotwierdzone.
- **Model obejścia przez umowę o współpracy.** Zwykły OSK prowadzi rekrutację i część praktyczną, a kursanci są kierowani na szkolenie e-learningowe do ośrodka z poświadczeniem. Źródło opisujące ten model pochodzi z 21 sierpnia 2013 r. i samo zastrzega, że OSK bez poświadczenia „nie może samodzielnie szkolić e-learningowo" ([L-instruktor.pl](https://www.l-instruktor.pl/aktualnosci/e-learning-nie-tylko-dla-super-osk.html)). Nie znaleziono aktualnego stanowiska resortu ani orzecznictwa rozstrzygającego, który ośrodek wydaje wtedy zaświadczenie o ukończeniu szkolenia. To realny obszar ryzyka.
- **Rynek platform istnieje i jest kierowany do całej branży, nie tylko do super OSK.** Grupa IMAGE sprzedaje OSK kody dostępu do kursów teoretycznych dla kategorii A, B, C i D wraz z bazą pytań ([grupaimage.eu](https://www.grupaimage.eu/p558/e-learning-dla-osk.html)). Dostawcy oprogramowania wprost adresują wymóg podmiotowy: „Super OSK to ośrodek szkolenia kierowców, który spełnia dodatkowe wymagania prawne (art. 31 ust. 1 ustawy o kierujących pojazdami). Dzięki temu może prowadzić szkolenie teorii całkowicie online, przez e-learning" ([biz.prawko.pl](https://biz.prawko.pl/portal/super-osk/)).
- **Większość ofert nazywanych e-learningiem to nie jest e-learning ustawowy.** Typowy opis: „Kurs e-learningowy możesz rozpocząć w dowolnym momencie. Jeśli się zdecydujesz na tę formę, zostanie Ci uruchomiona aplikacja do samodzielnej nauki teorii na okres 60 dni" ([Auto Liga](https://auto-liga.pl/kursy-nauki-jazdy-e-learning-zdalne/)). To aplikacja do samodzielnej nauki i baza testów, bez powołania na poświadczenie, bez testów po każdym module, bez teoretycznego egzaminu wewnętrznego.
- **Sygnał ostrzegawczy w marketingu.** Jedna ze szkół obiecuje, że przy teorii online kursant „eliminujesz egzamin wewnętrzny z teorii" ([GAZeLka, publikacja 8.01.2024, aktualizacja 23.01.2026](https://www.gazelka.pl/blog/nauka-jazdy-wyklady-stacjonarne-vs-teoria-online-porownanie-wady-i-zalety/)). Jeżeli teoria ma być częścią kursu prowadzoną w trybie art. 23 ust. 3, teoretyczna część egzaminu wewnętrznego jest obowiązkowa (art. 23 ust. 4a). Taki komunikat oznacza raczej model samodzielnej nauki poza kursem niż e-learning ustawowy.
- **Kontekst nadzorczy.** NIK w raporcie z 11 września 2023 r. stwierdziła: „W każdym skontrolowanym starostwie nadzór sprawowany był w sposób nierzetelny, a w konsekwencji nie przyniósł oczekiwanych efektów" ([NIK, System szkolenia kandydatów na kierowców](https://www.nik.gov.pl/najnowsze-informacje-o-wynikach-kontroli/system-szkolenia-kandydatow-na-kierowcow.html)). Raport nie zajmuje się osobno e-learningiem, ale to jest środowisko, w którym niesformalizowane oferty funkcjonują bez reakcji organu.
- **Nie mylić z kierowcami zawodowymi.** Kwalifikacja wstępna i szkolenia okresowe mają własny, łagodniejszy reżim nauczania na odległość, z rozporządzenia Ministra Infrastruktury z 25 marca 2022 r. ([Dz.U. 2022 poz. 739](https://api.sejm.gov.pl/eli/acts/DU/2022/739)). Ta ścieżka **nie** uprawnia do prowadzenia e-learningu w kursie na kategorię prawa jazdy.

---

## 6. Ważność wyniku, PKK i przepływ danych między WORD, OSK i starostwem

### 6.1. Ważność wyniku teorii: historia w trzech odcinkach

| Okres | Termin ważności | Podstawa |
|---|---|---|
| do 18 stycznia 2013 r. | 6 miesięcy | **§ 27 ust. 2 pkt 1** rozporządzenia MI z 27 października 2005 r. ([Dz.U. 2005 nr 217 poz. 1834](https://api.sejm.gov.pl/eli/acts/DU/2005/1834/text/O/D20051834.pdf)) |
| 19 stycznia 2013 r. do 23 sierpnia 2014 r. | 6 miesięcy | zdanie drugie pierwotnego art. 52 ust. 1: „Pozytywny wynik z części teoretycznej jest ważny przez okres 6 miesięcy od dnia jego uzyskania." ([Dz.U. 2011 nr 30 poz. 151](https://api.sejm.gov.pl/eli/acts/DU/2011/151/text/O/D20110151.pdf)) |
| od 24 sierpnia 2014 r. | **brak terminu** | art. 1 pkt 30 [ustawy z 26 czerwca 2014 r. (Dz.U. 2014 poz. 970)](https://api.sejm.gov.pl/eli/acts/DU/2014/970/text/O/D20140970.pdf) nadał art. 52 ust. 1 nowe brzmienie, bez zdania o 6 miesiącach |

Dwie korekty wobec obiegowych wersji. Po pierwsze, przepis z 2005 r. to **§ 27 ust. 2 pkt 1**, a nie § 29 ust. 2 pkt 1, który dotyczy prawa egzaminatora do żądania badania na zawartość alkoholu; równoległy termin 6 miesięcy w § 42 ust. 3 dotyczył kandydatów na instruktorów. Po drugie, nowelizacja z 2014 r. nie „skreśliła zdania", tylko nadała ustępowi nowe brzmienie („w art. 52 ust. 1 otrzymuje brzmienie"). Data wejścia w życie wynika z art. 15 tej ustawy: 30 dni od ogłoszenia z 24 lipca 2014 r., a art. 1 pkt 30 nie znalazł się w wyjątkach.

Bezterminowość jest ustalona **negatywnie**, przez brak przepisu, i przetrwała kontrolę aktualności: po tekście jednolitym [Dz.U. 2025 poz. 1226](https://api.sejm.gov.pl/eli/acts/DU/2025/1226/text.pdf) ustawę zmieniło pięć aktów ([wykaz aktów zmieniających](https://api.sejm.gov.pl/eli/acts/DU/2011/151/references)) i żaden nie ruszył art. 52 ust. 1. Poz. 1676 zmieniła w art. 52 wyłącznie ust. 2 i dodała art. 51 ust. 4b; poz. 1872 zmieniła tylko art. 102; poz. 180 zmieniła art. 5b, 10a, 50, 100, 109, 109a i 110; poz. 982 dotyczy art. 26, 26a, 29, 30, 47, 82, 83, 93a, 103 i 104a.

Argument systemowy: ustawodawca ustanawia termin tam, gdzie go chce. Dla egzaminu weryfikacyjnego kandydatów na egzaminatorów to samo rozporządzenie przewiduje wprost, że wynik teorii „jest ważny do końca roku następującego po roku, w którym został uzyskany". Brak terminu przy kandydatach na kierowców jest więc celowy, a nie luką. Drugim argumentem systemowym jest art. 23a: gdyby wynik wygasał, zwolnienie ze szkolenia teoretycznego byłoby czasowo ograniczone, a nie jest.

Praktyka ośrodków jest tu niejednolita:

| Ośrodek | Co pisze o ważności teorii |
|---|---|
| WORD Warszawa | „Od dnia 24 sierpnia 2014 roku zniesione zostały przepisy regulujące termin ważności egzaminu teoretycznego"; „wszystkie egzaminy teoretyczne, które na dzień 24 sierpnia 2014 roku były ukończone z wynikiem pozytywnym i były ważne w tym dniu, są ważne bezterminowo" ([word.waw.pl](https://www.word.waw.pl/egzaminy/egzamin-na-prawo-jazdy/teoria)) |
| DORD Wrocław i Legnica | „Pozytywny wynik egzaminu ważny jest bezterminowo." ([dokument organizacyjny, wersja 01.01.2024](https://dord.dolnyslask.pl/wp-content/uploads/egzamin-teoretyczny_wersja-01.01.2024-r.pdf)) |
| PORD Gdańsk | „egzamin teoretyczny zdany po 24. 02. 2014 r. ważny jest bezterminowo"; podaje **datę 24 lutego**, nie 24 sierpnia ([pord.pl, FAQ](https://pord.pl/najczesciej-zadawane-pytania/)) |
| WORD Bielsko-Biała | „każdy kandydat na kierowcę, który przystąpił do egzaminu teoretycznego po dniu 23.02.2014 r. i uzyskał wynik pozytywny, posiada ważny egzamin teoretyczny bezterminowo!"; podaje **23 lutego** ([word.bielsko.pl](https://word.bielsko.pl/egzamin-teoretyczny/)) |
| Katowice, Szczecin, Kraków, Nowy Sącz, Łódź, Lublin, Białystok, Rzeszów, Radom, Kalisz, Poznań | brak jakiejkolwiek informacji o ważności wyniku |

Trzy różne daty graniczne w materiałach ośrodków (23 lutego, 24 lutego, 24 sierpnia 2014 r.) przy jednej dacie wynikającej z ustawy nowelizującej to samodzielny problem informacyjny. Poprawna jest **24 sierpnia 2014 r.**

**Czego nie rozstrzygnięto:** nowelizacja z 2014 r. nie zawiera przepisu przejściowego do art. 52. Jedyny przepis przejściowy dotykający teorii (art. 4) odnosi się do zwolnienia ze szkolenia teoretycznego dla osób szkolących się 1 stycznia 2015 r. Status wyników, których sześć miesięcy upłynęło **przed** 24 sierpnia 2014 r., nie jest w ustawie rozstrzygnięty wprost; komunikat WORD Warszawa („były ważne w tym dniu") sugeruje, że wynik już przedawniony nie odżył, ale to interpretacja ośrodka, nie przepis.

**Ograniczniki pośrednie.** Ustawa nie nakazuje podejścia do praktyki w żadnym terminie; art. 50 ust. 1 określa tylko najwcześniejszy, a nie najpóźniejszy moment. Realnym ogranicznikiem bywa ważność danych w PKK: ośrodek „sprawdza dane w profilu kandydata na kierowcę i w przypadku braku wątpliwości co do ważności lub prawidłowości tych danych rejestruje tę osobę w ewidencji osób egzaminowanych" (§ 11 ust. 1 pkt 2, [Dz.U. 2023 poz. 2659](https://api.sejm.gov.pl/eli/acts/DU/2023/2659/text.html)). Skoro orzeczenie lekarskie jest elementem profilu, jego wygaśnięcie blokuje zapis. Zastrzeżenie: dla kategorii B orzeczenie zwykle jest bezterminowe, więc **dla najliczniejszej grupy kandydatów ten ogranicznik często nie działa**. Osobno art. 13 ust. 1 pkt 1 lit. a przewiduje, że prawo jazdy kat. AM, A1, A2, A, B1, B, B+E lub T „wydaje się na okres 15 lat, z tym że: a) okres ten może być krótszy, o ile wynika to z orzeczenia lekarskiego", a dla C i D 5 lat.

### 6.2. PKK: czym jest naprawdę

PKK **nie jest dokumentem papierowym**, tylko rekordem w centralnej ewidencji kierowców, części CEPiK. Kandydat dostaje wyłącznie unikalny numer. Aktualna podstawa to [rozporządzenie Ministra Infrastruktury z 5 sierpnia 2025 r. (Dz.U. 2025 poz. 1073)](https://api.sejm.gov.pl/eli/acts/DU/2025/1073), obowiązujące od 7 sierpnia 2025 r., które zastąpiło siedem wcześniejszych regulacji. Wszystkie materiały opisujące PKK numeracją rozporządzenia z 24 lutego 2016 r. są w tym zakresie nieaktualne.

Profil zawiera 27 pozycji (§ 6 ust. 4). Dla produktu istotne są cztery ([tekst aktu, Prawo.pl](https://www.prawo.pl/akty/dz-u-2025-1073,22170264.html)):

| Pozycja | Zawartość |
|---|---|
| pkt 3 | unikalny numer identyfikujący profil |
| pkt 13 | wskazanie kategorii prawa jazdy |
| pkt 16 | numer, data i termin orzeczenia lekarskiego wraz z ograniczeniami i zakresem kategorii |
| pkt 24 | informacja o ukończonym szkoleniu dla kandydatów na kierowców |
| **pkt 26** | **informacja o wyniku egzaminu państwowego** |

To jest odpowiedź na kluczowe pytanie o widoczność danych: **fakt zdanej teorii jest elementem profilu, nie tylko wewnętrznej bazy WORD.**

### 6.3. Cykl życia profilu

| Etap | Kto | Podstawa | Uwaga |
|---|---|---|---|
| Wygenerowanie | organ wydający prawo jazdy (starosta, prezydent miasta) | § 5 ust. 2 rozp. 2025 poz. 1073 | do 2 dni roboczych od złożenia wniosku, **bezpłatnie** |
| Przekazanie numeru | organ | § 7 | kanałem zgodnym ze sposobem złożenia wniosku |
| Udostępnienie | OSK i ośrodek egzaminowania, po numerze profilu plus PESEL albo dacie urodzenia | § 5 ust. 5 | brak konta i logowania dla kursanta |
| Zablokowanie | OSK, przy przyjęciu na szkolenie | § 8 (posługuje się pojęciem profilu „zablokowanego przez ośrodek szkolenia kierowców") | profil jest w danej chwili przypisany do jednego podmiotu |
| Zwolnienie | organ na uzasadniony wniosek osoby, albo OSK przy przerwaniu szkolenia | § 8 rozp. 2025 poz. 1073; § 14 ust. 3 rozp. szkoleniowego | **zgoda szkoły nie jest potrzebna**; organ informuje wnioskodawcę i OSK |
| Aktualizacja o szkolenie | kierownik OSK | § 16 ust. 1 rozp. szkoleniowego | nazwa i numer podmiotu, daty, kategoria, liczba godzin teorii i praktyki, numer instruktora; to odpowiednik zaświadczenia z art. 50 ust. 2 pkt 5 |
| Pobranie przez WORD | ośrodek egzaminowania | § 11 ust. 1 pkt 1 rozp. o egzaminowaniu | „wraz z informacją o ukończonym szkoleniu (...) jeżeli odbycie takiego szkolenia było wymagane" |
| Wpis wyniku | dyrektor, operator albo egzaminator | § 30 ust. 1 pkt 2 i § 40 ust. 1 rozp. o egzaminowaniu | „wpisuje do profilu kandydata na kierowcę, przez jego aktualizację w centralnej ewidencji kierowców za pomocą systemu teleinformatycznego"; dla AM, A1, A2, A, B1, B, B+E i T egzaminator aktualizuje profil **bezpośrednio po zakończeniu egzaminu**, więc propagacja jest natychmiastowa, nie wsadowa |
| Zamknięcie | organ | § 15 ust. 1 pkt 5 lit. b, § 3 ust. 2 | po wydaniu dokumentu; przy unieważnieniu dokumentów zamyka się z urzędu wszystkie wygenerowane profile |

### 6.4. Co widzi OSK i skąd

§ 6 ust. 1 rozporządzenia szkoleniowego: przed rozpoczęciem szkolenia osoba informuje ośrodek o numerze identyfikującym profil umieszczonym w centralnej ewidencji kierowców. § 6 ust. 2 pkt 2: ośrodek „pobiera na podstawie informacji, o której mowa w ust. 1, oraz na podstawie numeru PESEL osoby szkolonej albo daty urodzenia (...) informacje i dane zawarte w profilu kandydata na kierowcę udostępnionym w centralnej ewidencji kierowców" ([t.j. Dz.U. 2018 poz. 1885](https://api.sejm.gov.pl/eli/acts/DU/2018/1885/text.html)).

Przepis nie filtruje zakresu danych, więc pobierany jest profil w kształcie z § 6 ust. 4 rozporządzenia o wydawaniu dokumentów, łącznie z informacją o wyniku egzaminu państwowego. **Nie istnieje osobny system, w którym OSK sprawdza zdaną teorię; tym systemem jest CEK.** Potwierdza to praktyka branżowa: „Informacja o uzyskaniu przez kursanta pozytywnego wyniku z części teoretycznej zostanie wprowadzona przez WORD do PKK" ([Szkoła Jazdy](https://www.szkola-jazdy.pl/co-z-ta-nieobowiazkowa-teoria/); materiał z 2019 r., sprzed przeniesienia PKK do CEK, więc jako potwierdzenie praktyki, nie podstawa prawna).

Pełna procedura wejściowa OSK (§ 6 ust. 2 pkt 1 do 6): pobranie danych z CEK, wpis do książki ewidencji osób szkolonych z rodzajem szkolenia, przydzielenie instruktora prowadzącego, wydanie karty przeprowadzonych zajęć albo utworzenie jej w systemie teleinformatycznym, wpisanie numeru ewidencyjnego instruktora prowadzącego. Dokumentacja może być elektroniczna, z podpisem kwalifikowanym lub profilem zaufanym kierownika (§ 6 ust. 7).

### 6.5. Luki informacyjne, istotne dla projektowania systemu

1. **Brak zamkniętej listy statusów PKK.** Nie znaleziono żadnego źródła pierwotnego, które enumerowałoby statusy profilu jako słownik systemowy. Z przepisów da się zrekonstruować stany faktyczne (wygenerowany, zablokowany, zwolniony, zaktualizowany o szkolenie, pobrany przez WORD, zaktualizowany o wynik, zamknięty), ale nazwy widoczne w interfejsach OSK i portalu e-usług mogą się od nich różnić. Nie zakładać ich w modelu danych bez weryfikacji na żywym systemie.
2. **Wyłączność w danej chwili nie jest wprost przesądzona.** § 5 ust. 5 wymienia OSK i ośrodek egzaminowania w jednym zdaniu, ale § 8 mówi o profilu „zablokowanym przez OSK", a WORD-y prowadzą własne procedury uwolnienia profilu, na przykład WORD Radom z osobnym formularzem rezygnacji, zaznaczając przy tym, że oddziały terenowe w Grójcu i Kozienicach należą do tego samego WORD i „nie muszą uwalniać profilu PKK w WORD Radom" ([word.radom.pl](https://word.radom.pl/egzaminy/uwolnienia-profilu-pkk/)). Praktyka wskazuje na wyłączność, przepis jej nie stwierdza.
3. **Liczba profili na osobę i kategorie: źródła są sprzeczne.** BIP Gliwic opisuje profil jako dotyczący kategorii wskazanej we wniosku ([bip.gliwice.eu](https://bip.gliwice.eu/profil-kandydata-na-kierowce), aktualizacja 29.12.2025), BIP Lublina mówi o generowaniu profilu przy pierwszej lub kolejnej kategorii ([bip.lublin.eu](https://bip.lublin.eu/e-urzad/opisy-uslug/wydzial-komunikacji/prawo-jazdyuprawnienia-do-kierowania-pojazdami/profil-kandydata-na-kierowce,3,22956,2.html), aktualizacja 29.05.2026), a rozporządzenie mówi tylko o „wskazaniu kategorii prawa jazdy". **Bezpieczne założenie projektowe: model danych powinien dopuszczać wiele równoległych PKK jednej osoby, po jednym na ścieżkę kategorii.**
4. **Kanały elektroniczne nie są gwarantowane ogólnokrajowo.** BIP Tczewa wymienia trzy drogi (adres do doręczeń elektronicznych, portal info-kierowca, ePUAP) i termin do 2 dni roboczych ([bip.powiat.tczew.pl](https://bip.powiat.tczew.pl/profil-kandydata-na-kierowce-pkk.html), aktualizacja 26.05.2026), natomiast BIP Gdańska stwierdza, że wniosku nie można złożyć elektronicznie i trzeba stawić się osobiście ([bip.gdansk.pl](https://bip.gdansk.pl/urzad-miejski/Profil-kandydata-na-kierowce,a,44939)). Nie zakładać, że każdy kursant założy PKK zdalnie.
5. **Format numeru PKK jest niepewny.** Rozporządzenie mówi wyłącznie o „unikalnym numerze identyfikującym profil", bez formatu. Źródła wtórne podają sprzecznie 11 albo 20 znaków. Nie stosować żadnej z tych liczb jako walidacji pola bez sprawdzenia na realnych danych.
6. **Moment powstania zwolnienia z art. 23a nie jest doprecyzowany.** Ustawa mówi tylko, że osoba „jest zwolniona". Nie ma przepisu uzależniającego zwolnienie od tego, czy wpis o zdanej teorii był w PKK już w chwili pobrania profilu przez OSK. Krążąca w internecie teza przeciwna nie ma potwierdzenia w tekście i wygląda na opis ograniczenia systemu, a nie normę.
7. **Nazewnictwo rejestru się zmieniło.** Starsze materiały mówią o „systemie teleinformatycznym, o którym mowa w art. 23 ust. 2 pkt 4", nowsze wprost o centralnej ewidencji kierowców. To ten sam rejestr po przeniesieniu PKK do CEK w ramach CEPiK; przy czytaniu starszych opracowań trzeba to podstawiać, inaczej wygląda jak dwa systemy.
8. **Ani jeden z dwunastu przebadanych ośrodków nie ma treści dla osoby po zdanej teorii bez ukończonego kursu**, poza jednym zdaniem w materiałach WORD Poznań i DORD. Sprawdzono strony zapisów, dokumentów, cenników i FAQ w Warszawie, Radomiu, Krakowie, Nowym Sączu, Wrocławiu, Legnicy, Poznaniu, Kaliszu, Szczecinie, Gdańsku, Katowicach, Bielsku-Białej, Łodzi, Lublinie, Białymstoku i Rzeszowie. To jest bezpośrednia przestrzeń dla produktu: informację, którą państwo dopuszcza, a instytucje przemilczają, musi dostarczyć ktoś inny.

---

## 7. Opłaty urzędowe 2026

### 7.1. Kto ustala stawki

Od 2023 r. **nie ma rozporządzenia określającego opłaty za egzamin państwowy**. Rozporządzenie z 16 stycznia 2013 r. zostało uznane za uchylone 10 listopada 2023 r. przez Dz.U. 2023 poz. 2324 ([metryka aktu w ELI](https://api.sejm.gov.pl/eli/acts/DU/2013/78)). Stawki ustala sejmik województwa uchwałą będącą aktem prawa miejscowego, w granicach maksimów z art. 56a ust. 1 (bazowo 50 zł za teorię, 200 zł i 250 zł za praktykę), corocznie waloryzowanych wskaźnikiem CPI GUS na podstawie art. 56b ([lexlege, art. 56a](https://lexlege.pl/ustawa-o-kierujacych-pojazdami/art-56a/), [art. 56b](https://lexlege.pl/ustawa-o-kierujacych-pojazdami/art-56b/)).

Ustawa nie pozwala różnicować opłaty za teorię między kategoriami: art. 56a ust. 1 mówi o „uprawnieniach każdej kategorii". Różnicowana jest tylko praktyka, w dwóch progach.

Średnioroczny wskaźnik CPI za 2025 r. wyniósł 103,6 ([komunikat Prezesa GUS z 15 stycznia 2026 r., M.P. 2026 poz. 81](https://stat.gov.pl/sygnalne/komunikaty-i-obwieszczenia/lista-komunikatow-i-obwieszczen/komunikat-w-sprawie-sredniorocznego-wskaznika-cen-towarow-i-uslug-konsumpcyjnych-ogolem-w-2025-r-,50,13.html)). Z narastającej waloryzacji (2023: 111,4; 2024: 103,6; 2025: 103,6) maksima na 2026 r. wypadają około 59,79 zł, 239,13 zł i 298,92 zł, co tłumaczy, dlaczego większość sejmików ustawiła 59, 239 i 298 zł. **To jest wyliczenie własne, nie cytat**: nie znaleziono urzędowego obwieszczenia ogłaszającego zwaloryzowane maksima, bo ustawa go nie wymaga.

### 7.2. Tabela opłat egzaminacyjnych 2026

| Województwo | Teoria | Praktyka, próg niższy | Praktyka, próg wyższy | Obowiązuje od | Podstawa i pewność |
|---|---|---|---|---|---|
| dolnośląskie | 55 zł | 222 zł | 278 zł | 1 stycznia **2025** | uchwała IX/198/24 z 7.11.2024; [DORD](https://dord.dolnyslask.pl/wroclaw/oddzial/egzaminy/cennik/) wyświetla ją jako aktualną na 14.08.2026, **niepewne, czy nie ma nowszej** |
| mazowieckie | 56,98 zł | 229,99 zł | 288 zł | 1 stycznia 2026 | uchwała 179/25; [WORD Warszawa](https://www.word.waw.pl/egzaminy/egzamin-na-prawo-jazdy/egzaminy-oplaty), potwierdzone też przez WORD Radom; **rozbieżność daty uchwały: 19.11.2025 vs 28.11.2025** |
| małopolskie | 56 zł | 229 zł | 288 zł | 1 listopada 2025 | uchwała XXII/316/25 z 29.09.2025; [MORD Nowy Sącz](https://www.mord.pl/cennik-oplat-za-egzaminy/), [MORD Kraków](https://mord.krakow.pl/informacje/wysokosc-oplat-za-egzaminy/) |
| śląskie | 57 zł | 230 zł | 288 zł | 1 listopada 2025 | uchwała VII/18/6/2025 z 22.09.2025; [WORD Katowice](https://word.katowice.pl/egzaminy-na-prawo-jazdy/oplaty-za-egzamin/), [WORD Bielsko-Biała](https://word.bielsko.pl/oplaty-za-egzamin/) |
| podkarpackie | 58 zł | 237 zł | 298 zł | 1 lutego 2026 | Zarządzenie 8/2026 Dyrektora WORD Rzeszów z 19.01.2026 w zw. z uchwałą sejmiku; [WORD Rzeszów](https://www.word.rzeszow.pl/oplaty/), [WORD Tarnobrzeg](https://www.word.tarnobrzeg.pl/index.php?option=com_content&view=article&id=19&Itemid=307) |
| kujawsko-pomorskie | 59 zł | 239 zł | 298 zł | 29 stycznia 2026 | uchwała XX/293/26 z 26.01.2026; [WORD Bydgoszcz](http://word.bydgoszcz.pl/cennik-egzaminow/) |
| warmińsko-mazurskie | 59 zł | 239 zł | 298 zł | 1 lutego 2026 | uchwała z automatyczną waloryzacją co roku 1 lutego; [WORD Olsztyn](https://word.olsztyn.pl/oplaty-za-egzaminy/), **numer uchwały niepotwierdzony** |
| podlaskie | 59 zł | 239 zł | 298 zł | 1 kwietnia 2026 | uchwała XXI/246/2026 z 24.02.2026; [WORD Białystok](https://word.bialystok.pl/egzaminy/oplaty/) |
| pomorskie | 59 zł | 239 zł | 298 zł | 1 kwietnia 2026 | [PORD Gdańsk](https://pord.pl/oplaty/); **numeru uchwały nie podano na stronie** |
| wielkopolskie | 59 zł | **238 zł** | 298 zł | 22 kwietnia 2026 | uchwała XXIII/565/26 z 30.03.2026, Dz. Urz. Woj. Wlkp. poz. 2803; [WORD Poznań](https://www.word.poznan.pl/egzaminy/oplaty/), [WORD Kalisz](http://www.word.kalisz.pl/main.php?strona=2.1.1) |
| lubelskie | 59 zł | 239 zł | 298 zł | 5 maja 2026 | uchwała XXI/346/2026 z 16.04.2026; [WORD Lublin](https://word.lublin.pl/oplaty_za_egzaminy), [WORD Biała Podlaska](https://wordbp.pl/aktualnosci/zmiana-oplat-za-egzaminy-2026/) |
| zachodniopomorskie | 59 zł | 239 zł | 298 zł | 16 czerwca 2026 | uchwała XVII/229/26 z 26.05.2026, Dz. Urz. poz. 2412; [WORD Szczecin](https://word.szczecin.pl/oplaty/) |
| łódzkie | **55 zł** | **220 zł** | **275 zł** | 19 lutego **2025** | [WORD Łódź](https://word.lodz.pl/osrodek/zapisy); **dane prawdopodobnie nieaktualne**, patrz niżej |
| opolskie, świętokrzyskie, lubuskie | nie sprawdzone | nie sprawdzone | nie sprawdzone | nie sprawdzone | luka w badaniu |

Próg niższy obejmuje kategorie AM, A1, A2, A, B1, B, C1, D1, T oraz pozwolenie na tramwaj (w części województw także B96). Próg wyższy obejmuje C, D oraz kategorie z przyczepą: B+E, C1+E, C+E, D1+E, D+E. Test kwalifikacyjny dla kierowców zawodowych kosztuje w większości ośrodków **50 zł**, na podstawie odrębnego rozporządzenia [Dz.U. 2022 poz. 739](https://api.sejm.gov.pl/eli/acts/DU/2022/739). Powszechne jest zwolnienie osób z niepełnosprawnością z opłaty za część praktyczną, gdy egzamin odbywa się pojazdem przystosowanym.

**Pełny egzamin kategorii B w 2026 r.** kosztuje więc od 277 zł (dolnośląskie) przez 285 zł (małopolskie), 286,97 zł (mazowieckie), 287 zł (śląskie), 295 zł (podkarpackie) i 297 zł (wielkopolskie) do 298 zł w większości pozostałych sprawdzonych województw. Kwotę w produkcie trzeba wiązać z województwem i datą obowiązywania, nigdy podawać jako jedną liczbę ogólnokrajową.

**Sygnał ostrzegawczy dla łódzkiego.** Strona WORD Łódź podaje stawki z 19 lutego 2025 r., wyraźnie niższe od wszystkich innych sprawdzonych województw po ich waloryzacjach z 2026 r. To sugeruje nieaktualny cennik na stronie, nie realnie tańsze województwo. Analogicznie ostrożnie z dolnośląskim (cennik z 1 stycznia 2025 r. wyświetlany jako aktualny). Na stronie MORD Nowy Sącz istnieje dodatkowo **archiwalna podstrona z cennikiem sprzed listopada 2025 r.** ([cennik-egzaminow-na-prawo-jazdy](https://www.mord.pl/cennik-egzaminow-na-prawo-jazdy/)) obok właściwej, co pokazuje, że nawet w obrębie jednej domeny mogą wisieć dwa różne cenniki.

### 7.3. Pozostałe opłaty

| Pozycja | Kwota | Status | Podstawa |
|---|---|---|---|
| Wydanie prawa jazdy | **100 zł** | obowiązuje | § 1 [rozporządzenia MI z 9 lipca 2025 r. (Dz.U. 2025 poz. 953)](https://api.sejm.gov.pl/eli/acts/DU/2025/953), w mocy od 1 sierpnia 2025 r.; potwierdza [gov.pl](https://www.gov.pl/web/gov/uzyskaj-prawo-jazdy) (aktualizacja 7.04.2026) i [BIP Poznania](https://bip.poznan.pl/bip/sprawy/wydanie-profilu-kandydata-na-kierowce-pkk-wydanie-prawa-jazdy-po-egzaminie,188889/) |
| Międzynarodowe prawo jazdy | 35 zł | obowiązuje | [Dz.U. 2025 poz. 953](https://www.prawo.pl/akty/dz-u-2025-953,22165564.html) |
| Pozwolenie na kierowanie tramwajem | 30 zł | obowiązuje | tamże |
| Utworzenie PKK | **0 zł** | obowiązuje | brak opłaty ustawowej; potwierdza [BIP Poznania](https://bip.poznan.pl/bip/sprawy/wydanie-profilu-kandydata-na-kierowce-pkk-wydanie-prawa-jazdy-po-egzaminie,188889/) i [BIP Tczewa](https://bip.powiat.tczew.pl/profil-kandydata-na-kierowce-pkk.html). Spotykane w sieci „30 zł za PKK" jest informacją fałszywą |
| Opłata ewidencyjna 0,50 zł | **nie istnieje** | zniesiona 1 lipca 2023 r. | [ustawa z 26 maja 2023 r. (Dz.U. 2023 poz. 1123)](https://api.sejm.gov.pl/eli/acts/DU/2023/1123); zakres zmiany opisuje [Infor Moto](https://moto.infor.pl/auto/zakup-rejestracja/5769614,koniec-oplaty-ewidencyjnej.html). Powtarzana kwota 100,50 zł jest nieaktualna |
| Poświadczenie „super OSK" | 500 zł | obowiązuje | § 6 [rozporządzenia Dz.U. 2019 poz. 596](https://api.sejm.gov.pl/eli/acts/DU/2019/596/text.html); pułap ustawowy 600 zł |
| Podwyżka prawa jazdy do **115,50 zł** i międzynarodowego do 40,50 zł | projekt | **nieogłoszony w Dzienniku Ustaw na 14.08.2026** | projekt w RCL z 2 grudnia 2025 r.; [Prawo.pl](https://www.prawo.pl/samorzad/ile-za-wydanie-prawo-jazdy-podwyzka-oplat,536180.html), [RMF24](https://www.rmf24.pl/fakty/polska/news-przyszli-kierowcy-zaplaca-wiecej-nowe-stawki-za-wydanie-praw,nId,8046154), [GazetaPrawna](https://www.gazetaprawna.pl/wiadomosci/kraj/artykuly/9880680,podwyzki-oplat-komunikacyjnych-2026-nowe-stawki-za-prawo-jazdy-i-reje.html) |

Wniosek o nieogłoszeniu podwyżki opiera się na trzech przesłankach: baza ELI nie wykazuje aktu zmieniającego Dz.U. 2025 poz. 953, wyszukiwanie aktów z 2026 r. nie zwraca właściwego rozporządzenia, a strona usługi gov.pl aktualizowana 7 kwietnia 2026 r. nadal podaje 100 zł. Przed publikacją kwoty warto to sprawdzić bezpośrednio w Dzienniku Ustaw, bo świeżo ogłoszony akt mógł nie trafić jeszcze do indeksu.

**Dane pewne:** wszystkie kwoty egzaminacyjne z województw sprawdzonych bezpośrednio na stronach WORD z podaną datą obowiązywania (mazowieckie, śląskie, małopolskie, wielkopolskie, podlaskie, zachodniopomorskie, lubelskie, kujawsko-pomorskie), 100 zł za prawo jazdy, 0 zł za PKK, brak opłaty ewidencyjnej.
**Dane niepewne:** łódzkie i dolnośląskie (możliwy nieaktualny cennik na stronie), warmińsko-mazurskie i pomorskie oraz podkarpackie (brak potwierdzonego numeru uchwały), zwaloryzowane maksima ustawowe (wyliczenie własne), status projektu 115,50 zł.
**Brak danych:** opolskie, świętokrzyskie, lubuskie.

---

## 8. Zmiany 2025-2026 i to, co nadchodzi

### 8.1. Uchwalone i obowiązujące

**Ustawa z 17 października 2025 r. (Dz.U. 2025 poz. 1676)**, ogłoszona 2 grudnia 2025 r., w życie od **3 marca 2026 r.** ([metryka ELI](https://eli.gov.pl/eli/DU/2025/1676/ogl), [tekst](https://api.sejm.gov.pl/eli/acts/DU/2025/1676/text.pdf)). Najważniejsza dla tej materii nowelizacja ostatnich lat:

- **kategoria B od 17 lat** (nowe brzmienie art. 8 ust. 1 pkt 3) wraz z nowym art. 8a: do ukończenia 18 lat jazda tylko po terytorium RP, a przez 6 miesięcy od wydania dokumentu (nie dłużej niż do 18. urodzin) w obecności osoby towarzyszącej, która ma ukończone 25 lat, nieprzerwanie od co najmniej 5 lat posiada prawo jazdy kat. B, nie podlega zakazowi prowadzenia pojazdów mechanicznych (obecnie i w ostatnich 5 latach) i jest trzeźwa; wymogu wieku i stażu nie stosuje się do instruktorów i egzaminatorów ([art. 8a, lexlege](https://lexlege.pl/ustawa-o-kierujacych-pojazdami/art-8a/), opis w [komunikacie KMP w Bydgoszczy](https://bydgoszcz.policja.gov.pl/kb1/informacje/wiadomosci/167265,Wybrane-aspekty-zmian-przepisow-dotyczacych-bezpieczenstwa-ruchu-drogowego.html));
- **nowy art. 8 ust. 1 pkt 3a**: 18 lat dla A2, B+E, C1 i C1+E;
- **uchylenie akredytacji kuratora oświaty** dla „super OSK" (art. 31 ust. 1 pkt 5);
- **zmiana kryterium wymiany zagranicznego prawa jazdy** w art. 14 ust. 1 i nowy art. 14 ust. 1a;
- **nowy art. 51 ust. 4b**: egzamin w zakresie C, C+E i T w części praktycznej może być przeprowadzany także poza granicami administracyjnymi miasta;
- **nowe brzmienie art. 52 ust. 2** (przerwanie części praktycznej przy zachowaniu zagrażającym życiu lub zdrowiu);
- rozszerzenie katalogu wykroczeń skutkujących zatrzymaniem prawa jazdy na 3 miesiące o przekroczenie prędkości o ponad 50 km/h **poza obszarem zabudowanym** na drogach jednojezdniowych dwukierunkowych, kaski dla dzieci do 16 lat od 3 czerwca 2026 r., podniesienie minimalnego wieku użytkowników hulajnóg z 10 na 13 lat.

**Ustawa z 23 stycznia 2026 r. (Dz.U. 2026 poz. 180)**, ogłoszona 17 lutego 2026 r., podpisana przez prezydenta 12 lutego 2026 r. ([tekst](https://api.sejm.gov.pl/eli/acts/DU/2026/180/text.pdf), [relacja GazetaPrawna](https://www.gazetaprawna.pl/wiadomosci/kraj/artykuly/10642703,zmiany-w-prawie-o-ruchu-drogowym-2026-prezydent-podpisal-wazna-ustawe.html)). Zmienia w ustawie o kierujących pojazdami art. 5b, 10a, 50, 100, 109, 109a i 110. Dla egzaminu teoretycznego istotny jest art. 2 pkt 3: zwolnienie z orzeczenia lekarskiego osoby ubiegającej się o wymianę ważnego krajowego prawa jazdy wydanego za granicą (obowiązuje od 18 maja 2026 r.). Poza tym doprecyzowanie tymczasowego elektronicznego prawa jazdy (wiązanie początku okresu próbnego z art. 5b ust. 5), rozszerzenie katalogu osób uprawnionych do kierowania ruchem oraz zwolnienie z opłaty za zezwolenie na kierowanie pojazdami uprzywilejowanymi dla członków OSP i podmiotów ratownictwa wodnego, górskiego i morskiego.

**Ustawa z 17 października 2025 r. (Dz.U. 2025 poz. 1872)**, w mocy od 30 czerwca 2026 r.: w ustawie o kierujących pojazdami zmienia wyłącznie art. 102 ([tekst](https://api.sejm.gov.pl/eli/acts/DU/2025/1872/text.pdf)).

**Ustawa z 29 maja 2026 r. o zmianie ustawy o drogach publicznych oraz niektórych innych ustaw (Dz.U. 2026 poz. 982)**, ogłoszona 22 lipca 2026 r. ([tekst](https://api.sejm.gov.pl/eli/acts/DU/2026/982/text.pdf), [metryka](https://eli.gov.pl/eli/DU/2026/982/ogl)). Art. 5 wchodzi w życie po 14 dniach od ogłoszenia, czyli około 6 sierpnia 2026 r., i dodaje branżowe centrum umiejętności jako podmiot mogący prowadzić kurs (art. 26 ust. 1 pkt 1a i nowy art. 26a). Reszta ustawy wchodzi 21 września 2026 r. Zawiera też przepis przejściowy (art. 16a) do okresu próbnego.

**Okres próbny (rozdział 14 ustawy).** Przepisy zaczynają być stosowane po upływie 6 miesięcy od 3 marca 2026 r. Okres próbny trwa 2 lata dla osoby, która ukończyła 18 lat, i 3 lata dla posiadacza prawa jazdy uzyskanego na podstawie art. 8a ust. 1 (siedemnastolatka), nie dłużej niż do ukończenia 20 lat. W okresie próbnym obowiązuje limit **0,0 promila**, kierowcy poniżej 18 lat nie mogą wykonywać transportu drogowego ani przewozu taksówką, a przekroczenie 12 punktów karnych wymusza praktyczne szkolenie w zakresie zagrożeń w ruchu drogowym w ciągu 12 miesięcy od naruszenia (opłata do 500 zł, art. 94). Art. 92 przewiduje przedłużenie okresu próbnego o kolejne 2 lata po dwóch prawomocnie stwierdzonych wykroczeniach przeciwko bezpieczeństwu w komunikacji; art. 93 jest uchylony ([rozdział 14, lexlege](https://lexlege.pl/ustawa-o-kierujacych-pojazdami/rozdzial-14-okres-probny/7702/)). Osoby z prawem jazdy sprzed dnia stosowania nie podlegają nowym obostrzeniom.

**Tymczasowe elektroniczne prawo jazdy (TEPJ).** Działa od 7 sierpnia 2023 r. na podstawie ustawy o aplikacji mObywatel. Generowane automatycznie w CEK po przekazaniu przez egzaminatora informacji o zdanym egzaminie, obejmuje AM, A1, A2, A, B1, B, B+E i T, ważne do odbioru dokumentu tradycyjnego, **nie dłużej niż 30 dni** i **wyłącznie na terytorium Polski** ([KPP w Ostrowi Mazowieckiej](https://mazowiecka.policja.gov.pl/wor/dzialania-policji/aktualnosci/84057,TEPJ-czyli-Tymczasowe-Elektroniczne-Prawo-Jazdy.html)). Poza tym okresem kierowanie bez plastikowego dokumentu jest wykroczeniem z art. 95 § 2 Kodeksu wykroczeń.

**Portal e-Usług.** Od 4 maja 2026 r. zapis na egzamin przeniesiono na info-kierowca.pl, patrz sekcja 3.3.

**Poziom UE.** 22 października 2025 r. przyjęto [dyrektywę (UE) 2025/2205](https://www.infor.pl/akt-prawny/E0L.2025.309.00089D0,dyrektywa-parlamentu-europejskiego-i-rady-ue-20252205-w-sprawie-praw-jazdy-zmieniajaca-rozporzadzenie-parlamentu-europejskiego-i-rady-ue-20181724-i-dyrektywe-parlamentu-europejskiego-i-rady-ue-2022256.html) o prawach jazdy oraz dyrektywę 2025/2206 o wzajemnym uznawaniu zakazów prowadzenia. Publikacja w Dz.Urz. UE 5 listopada 2025 r., transpozycja do 26 listopada 2028 r., stosowanie zasadniczo od 26 listopada 2029 r. ([Lex.pl](https://www.lex.pl/prawo-jazdy-nowe-przepisy-dyrektywa-22052205,43450.html), [komunikat PE](https://www.europarl.europa.eu/news/pl/press-room/20251016IPR30947/nowe-przepisy-ue-o-prawie-jazdy-zwieksza-bezpieczenstwo-na-drogach)). Kluczowe elementy: cyfrowe prawo jazdy jako format domyślny powiązany z Europejskim Portfelem Tożsamości (art. 5, ze skutkiem po 54 miesiącach od pierwszego aktu wykonawczego), okres próbny co najmniej dwuletni (art. 53), model jazdy z osobą towarzyszącą przed osiągnięciem dolnej granicy wieku (art. 47), ważność administracyjna kat. B 15 lat (art. 36, państwa mogą skrócić do 10 lat, 5 lat dla ciężarówek i autobusów), możliwość zastąpienia badania lekarskiego samooceną wnioskodawcy dla niektórych kategorii (art. 31). Obowiązkowe badania dla seniorów odrzucono, ale państwa mogą skracać ważność dokumentu osobom powyżej 65 lat. **Dyrektywa nie reguluje okresu ważności wyniku egzaminu teoretycznego** (teza negatywna, oparta na niepełnym odczycie tekstu, patrz sekcja 9). Polska nie opublikowała jeszcze projektu transpozycji; **projekt UD402 nie jest transpozycją tej dyrektywy.**

### 8.2. Projekty, czyli to, co jeszcze nie jest prawem

**Projekt UD402: reforma egzaminowania.** Wpis w [wykazie prac legislacyjnych Rady Ministrów](https://www.gov.pl/web/premier/projekt-ustawy-o-zmianie-ustawy-o-kierujacych-pojazdami) z 28 kwietnia 2026 r., organ odpowiedzialny: Minister Infrastruktury, osoba odpowiedzialna: Stanisław Bukowiec, sekretarz stanu; planowane przyjęcie przez RM w II kwartale 2026 r. Tekst opublikowano w RCL 30 czerwca 2026 r. Wcześniejszą zapowiedź resort ogłosił 30 marca 2026 r.: „Zostanie zlikwidowana część praktyczna egzaminu na placu manewrowym" ([Ministerstwo Infrastruktury](https://www.gov.pl/web/infrastruktura/reformujemy-system-egzaminowania-kierowcow)).

Zakres wg wpisu urzędowego: likwidacja egzaminu praktycznego na placu manewrowym dla kategorii B i B1 przy pozostawieniu placu w szkoleniu, „reforma egzaminu teoretycznego poprzez ograniczenie liczby pytań egzaminacyjnych oraz określenie standardów ich opracowywania", zniesienie Komisji do spraw weryfikacji pytań i utworzenie Centrum Egzaminowania, nowy system teleinformatyczny bazy pytań, zmiany w egzaminowaniu instruktorów, egzaminatorów i instruktorów techniki jazdy.

Zakres wg relacji z tekstu projektu (źródła wtórne):

| Element | Termin | Źródło |
|---|---|---|
| Szkolenie w OSK, likwidacja placu manewrowego na egzaminie B i B1, podział egzaminu | 1 stycznia 2027 r. | [GazetaPrawna](https://www.gazetaprawna.pl/wiadomosci/kraj/artykuly/11269603,prawo-jazdy-2027-koniec-placu-manewrowego-nowe-egzaminy-i-cyfrowa-karta-kursanta.html) |
| Obowiązkowe nagrywanie egzaminów, także wewnętrznych, wszystkie kategorie (dziś tylko B); nowe wymagania dla instruktorów (średnie wykształcenie, prawo jazdy od 3 lat zamiast 2) | 1 lipca 2027 r. | tamże, [zdajtesty.pl](https://www.zdajtesty.pl/2026/07/01/prawo-jazdy-na-nowych-zasadach-sprawdz-co-ma-zmienic-rzadowy-projekt/) |
| Centrum Egzaminowania w strukturze Instytutu Transportu Samochodowego, Rada Konsultacyjna, pytania pilotażowe bez wpływu na wynik | 1 stycznia 2028 r. | [zdajtesty.pl](https://www.zdajtesty.pl/2026/07/01/prawo-jazdy-na-nowych-zasadach-sprawdz-co-ma-zmienic-rzadowy-projekt/), [kdk.pl](https://www.kdk.pl/2026/news/202605-zmiany-w-egzaminach-na-prawo-jazdy-prawo.html) |
| Cyfrowa karta kursanta z podglądem postępów w aplikacji, planowaniem jazd, oceną instruktora i rejestracją tras GPS | 1 stycznia 2029 r. | [Bezpieczny Kierowca, uwagi PZS](https://portal.bezpiecznykierowca.eu/uwagi-pzs-do-projektu-szkolenie-kierowcow-w-osk-likwidacja-placu-cyfrowa-karta/) |
| Redukcja bazy pytań z ponad 3,5 tys. do około 1,5 tys. | wraz z reformą | [GazetaPrawna](https://www.gazetaprawna.pl/wiadomosci/kraj/artykuly/11269603,prawo-jazdy-2027-koniec-placu-manewrowego-nowe-egzaminy-i-cyfrowa-karta-kursanta.html) |
| **Termin ważności wyniku teorii** | od 1 stycznia 2027 r. | **sprzeczne**, patrz sekcja 9 |
| Szkolenie w OSK dla osób już posiadających uprawnienia, w celu doskonalenia lub przywracania umiejętności | 1 stycznia 2027 r. | [uwagi PZS](https://portal.bezpiecznykierowca.eu/uwagi-pzs-do-projektu-szkolenie-kierowcow-w-osk-likwidacja-placu-cyfrowa-karta/) |
| Likwidacja trzech zadań na placu dla B i B1 (jazda pasem do przodu i do tyłu, ruszanie na wzniesieniu) przy pozostawieniu zadania pierwszego (przygotowanie do jazdy) | 1 stycznia 2027 r. | tamże |

**Projekt nie zmienia niczego do zakończenia procesu legislacyjnego.** Materiał prasowy z 30 czerwca 2026 r. zastrzega to wprost: „projekt UD402 nie zmienia zasad egzaminowania z dnia na dzień. Obowiązujące przepisy pozostają bez zmian do czasu zakończenia procesu legislacyjnego" ([nowin.pl](https://www.nowin.pl/2026/06/30/wielkie-zmiany-w-egzaminach-na-prawo-jazdy-plac-manewrowy-ma-zniknac/)). Projekt **nie zmienia liczby godzin szkolenia** ani zasad e-learningu: nie znaleziono w opisie odniesień do art. 23 ust. 3 ani do poświadczenia z art. 31, nie ma też mowy o rozszerzeniu zwolnień z teorii między kategoriami.

**Projekt rozporządzenia o opłatach za dokumenty** (115,50 zł za prawo jazdy), patrz sekcja 7.3.

---

## 9. Sprzeczności i luki w źródłach

Ta sekcja jest ostrzeżeniem operacyjnym, nie ozdobnikiem. Materiał do produktu buduje się na tym, co niżej jest oznaczone jako pewne, i nigdy na tym, co oznaczone jako sprzeczne albo niepotwierdzone.

### 9.1. Sprzeczności między źródłami

**Długość planowanego terminu ważności wyniku teorii: 12 czy 24 miesiące.** Trzy źródła podają 24 miesiące ([TVN24, 30.06.2026](https://tvn24.pl/biznes/moto/egzamin-na-prawo-jazdy-2026-rzad-chce-kart-kursantow-i-egzaminow-bez-placu-manewrowego-st9121915), [Bankier, 30.06.2026](https://www.bankier.pl/moto/wiadomosc/Koniec-z-placem-manewrowym-Rzad-szykuje-rewolucje-w-prawach-jazdy-B-9160697.html), [zdajtesty.pl, 1.07.2026](https://www.zdajtesty.pl/2026/07/01/prawo-jazdy-na-nowych-zasadach-sprawdz-co-ma-zmienic-rzadowy-projekt/)), jedno podaje rok ([Forsal, 30.06.2026](https://forsal.pl/kraj/aktualnosci/artykuly/11269640,koniec-z-placem-manewrowym-termin-waznosci-egzaminu-teoretycznego-zmiany-dla-przyszlych-kierowcow-od-1-stycznia-2027-r.html)). Wszystkie z tego samego dnia. Oba źródła urzędowe milczą: ani [wpis UD402 w wykazie prac RM](https://www.gov.pl/web/premier/projekt-ustawy-o-zmianie-ustawy-o-kierujacych-pojazdami), ani [komunikat MI z 30.03.2026](https://www.gov.pl/web/infrastruktura/reformujemy-system-egzaminowania-kierowcow) nie wspominają o terminie ważności teorii. **Nie udało się dotrzeć do tekstu projektu w RCL**, więc rozstrzygnięcie 24 kontra 12 miesięcy jest arbitralne. Formuła bezpieczna dla produktu: „projekt ma przywrócić termin ważności teorii od 1 stycznia 2027 r., przy czym źródła wtórne podają rozbieżnie 12 albo 24 miesiące, a źródła urzędowe tej zmiany nie potwierdzają". Zapowiedź zachowania bezterminowości dla wyników sprzed wejścia nowelizacji też pochodzi wyłącznie z prasy.

**Data początku bezterminowości wyniku teorii: 23 lutego, 24 lutego czy 24 sierpnia 2014 r.** PORD Gdańsk podaje 24 lutego, WORD Bielsko-Biała 23 lutego, WORD Warszawa 24 sierpnia. Z ustawy nowelizującej wynika **24 sierpnia 2014 r.** (30 dni od ogłoszenia z 24 lipca 2014 r., art. 1 pkt 30 nie w wyjątkach z art. 15). Dwa ośrodki podają więc datę o pół roku za wczesną.

**Komunikacja WORD o zapisie na teorię bez kursu.** Trzy ośrodki potwierdzają wprost (Poznań, Warszawa, DORD Wrocław i Legnica), jeden zaprzecza (Olsztyn: „Na egzamin możesz zapisać się po ukończeniu kursu na prawo jazdy"), dwanaście milczy. Do tego przestarzały opis usługi w API Info-Car stwierdza wymóg ukończonego kursu. To nie jest spór prawny, tylko różnica w opisie ścieżki typowej, ale w praktyce może skutkować odmową zapisu na infolinii albo blokadą w systemie rezerwacji.

**Data uchwały mazowieckiej.** WORD Warszawa podaje uchwałę nr 179/25 z 19 listopada 2025 r., WORD Radom tę samą uchwałę z datą 28 listopada 2025 r., przy identycznych kwotach. Nie dotarto do tekstu uchwały w dzienniku urzędowym województwa. Kwoty (56,98 zł i 229,99 zł oraz 288 zł) są zgodne na obu stronach i można je uznać za wiarygodne.

**Data cytowanego rozporządzenia o kwalifikacji zawodowej.** WORD Kalisz podaje „5 kwietnia 2022", WORD Poznań „25 marca 2022" jako podstawę opłaty 50 zł za test kwalifikacyjny. Prawdopodobnie chodzi o datę wydania (25 marca) i ogłoszenia (5 kwietnia) tego samego rozporządzenia [Dz.U. 2022 poz. 739](https://api.sejm.gov.pl/eli/acts/DU/2022/739), ale nie zweryfikowano tego.

**Data rozpoczęcia stosowania okresu próbnego.** Policja podaje 3 września 2026 r. ([KMP Bydgoszcz](https://bydgoszcz.policja.gov.pl/kb1/informacje/wiadomosci/167265,Wybrane-aspekty-zmian-przepisow-dotyczacych-bezpieczenstwa-ruchu-drogowego.html)), portal branżowy 4 września 2026 r. ([Bezpieczny Kierowca](https://portal.bezpiecznykierowca.eu/okres-probny-nareszcie-rozwiazanie-watpliwosci-aktualizacja/)). Różnica wynika ze sposobu liczenia „po upływie 6 miesięcy" od 3 marca 2026 r. Nie odczytano dosłownego brzmienia przepisu przejściowego z tekstu urzędowego.

**„Zielony listek".** Art. 92 w brzmieniu reprodukowanym przez serwisy z tekstami ustaw nadal wymienia obowiązek oznaczenia pojazdu nalepką przez pierwsze 8 miesięcy okresu próbnego, ale część materiałów twierdzi, że obowiązek usunięto w toku prac legislacyjnych. Nie rozstrzygnięto na tekście urzędowym.

**Godziny szkolenia dla kategorii AM.** Rozporządzenie: 5 h teorii plus 1 h pierwszej pomocy plus 5 h praktyki. Strona OSK: „nie może to być mniej niż 10 godzin szkolenia teoretycznego i 10 godzin szkolenia praktycznej" oraz „kurs nie może trwać mniej niż 20 godzin" ([jacek.siedlce.net](https://jacek.siedlce.net/program/kategoria-am/)). To błąd źródła wtórnego, nie alternatywny stan prawny.

**Ważność poświadczenia „super OSK".** Część stron urzędowych i branżowych powtarza limit 5 lat. Art. 31 ust. 6 mówi wyłącznie o ważności do czasu zmiany stanu faktycznego. Przyjęto wersję z tekstu przepisu.

### 9.2. Błędy zakwestionowane w kontroli adwersaryjnej

Warto je znać, bo krążą w materiałach branżowych i mogą trafić do produktu przez kopiowanie.

| Twierdzenie obiegowe | Korekta |
|---|---|
| Test kwalifikacyjny po kursie wynika z art. 39b ust. 3 ustawy o transporcie drogowym | To **art. 39b<sup>1</sup> ust. 3**. Art. 39b ust. 3 brzmi w całości: „Kwalifikacja obejmuje zajęcia teoretyczne i praktyczne oraz testy kwalifikacyjne" i nie ustanawia kolejności ([Dz.U. 2025 poz. 1490](https://api.sejm.gov.pl/eli/acts/DU/2025/1490/text.pdf)) |
| 6-miesięczna ważność teorii przed 2013 r. wynikała z § 29 ust. 2 pkt 1 rozporządzenia z 2005 r. | To **§ 27 ust. 2 pkt 1**. § 29 ust. 2 dotyczy badania na zawartość alkoholu, § 42 ust. 3 kandydatów na instruktorów ([Dz.U. 2005 nr 217 poz. 1834](https://api.sejm.gov.pl/eli/acts/DU/2005/1834/text/O/D20051834.pdf)) |
| Nowelizacja z 2014 r. „skreśliła zdanie" o 6 miesiącach | Art. 1 pkt 30 **nadał ust. 1 nowe brzmienie** („otrzymuje brzmienie"). Skutek ten sam, opis techniki legislacyjnej nietrafny |
| Wymiana zagranicznego prawa jazdy: kryterium to „spoza konwencji o ruchu drogowym" | Od 3 marca 2026 r. kryterium brzmi „nie jest zgodne ze wzorem i zakresem danych wymaganych w konwencji o ruchu drogowym, o której mowa w art. 4 ust. 1 pkt 2 lit. b" |
| Każdy, kto oblał egzamin, jest traktowany jak przystępujący po raz pierwszy | § 10 ust. 10 obejmuje tylko osobę egzaminowaną w trybie art. 99 ust. 1 pkt 1 lub art. 102 ust. 2 z wynikiem negatywnym albo odzyskującą uprawnienia |
| Poza zwolnieniem z art. 23a teoria musi być odbyta w całości | Art. 27 ust. 4 pkt 1 lit. a wymaga minimum **80 procent** zajęć teoretycznych |
| Katalog obniżek z § 9 nie zna egzaminu państwowego | § 9 ust. 1 pkt 3 wprost dopuszcza zaświadczenie o pozytywnym wyniku egzaminu na B1, C1 lub D1 |
| Osoba z dysleksją ma wydłużony czas na egzaminie | Ma **wyłącznie** egzamin indywidualny z lektorem (§ 18 ust. 4); wydłużone limity dotyczą osób uprawnionych w rozumieniu ustawy o języku migowym |
| PKK kosztuje 30 zł | PKK jest bezpłatny |
| Opłata za prawo jazdy to 100,50 zł | 100 zł; opłata ewidencyjna zniesiona 1 lipca 2023 r. |
| Opłaty egzaminacyjne wynikają z rozporządzenia z 16 stycznia 2013 r. i wynoszą 30 zł i 140 zł | Rozporządzenie uchylone 10 listopada 2023 r.; stawki ustala sejmik |
| Wynik teorii jest ważny 6 miesięcy | Nieaktualne od 24 sierpnia 2014 r. |
| Teorię można łączyć tylko w zamkniętych zestawach kategorii (np. „A, C, D, T") | § 20 mówi ogólnie o „więcej niż jednej kategorii", bez żadnej listy |
| „Super OSK" musi mieć akredytację kuratora oświaty | Art. 31 ust. 1 pkt 5 uchylony od 3 marca 2026 r. |

Osobno: krążące twierdzenie, że przy teorii online kursant „eliminuje egzamin wewnętrzny z teorii", jest sprzeczne z art. 23 ust. 4a, jeżeli zajęcia mają być kursem w rozumieniu ustawy.

### 9.3. Czego nie udało się ustalić

1. **Tekst projektu UD402 w RCL.** Wszystkie ustalenia o planowanych zmianach opierają się na źródłach wtórnych z 30 czerwca i 1 lipca 2026 r. oraz na urzędowym wpisie w wykazie prac RM. Nie ustalono numeru pozycji projektu w RCL ani brzmienia przepisów przejściowych.
2. **Pełny tekst dyrektywy (UE) 2025/2205 z załącznikami.** EUR-Lex zwracał urwany tekst (do art. 11 włącznie). Teza o braku regulacji ważności wyniku teorii jest tezą negatywną opartą na niepełnym odczycie: **prawdopodobna, nie potwierdzona**. Numer artykułu o transpozycji i jego dosłowne brzmienie pozostają niezweryfikowane w źródle pierwotnym; daty 26 listopada 2028 r. i 26 listopada 2029 r. pochodzą ze zgodnych źródeł wtórnych.
3. **Status projektu podwyżki opłaty za prawo jazdy do 115,50 zł.** Nie potwierdzono w Dzienniku Ustaw ani wydania, ani niewydania rozporządzenia.
4. **Liczba „super OSK" w Polsce.** Brak rejestru krajowego, wykazy w BIP poszczególnych starostw, często jako załączniki DOC lub PDF.
5. **Skala realnego e-learningu ustawowego.** Brak danych ilościowych; większość ofert nazywanych e-learningiem to aplikacje do samodzielnej nauki.
6. **Konstrukcja prawna współpracy zwykłego OSK z „super OSK".** Jedyne źródło ma trzynaście lat i samo zastrzega ograniczenie. Nie znaleziono aktualnego stanowiska MI ani orzecznictwa rozstrzygającego, który ośrodek wydaje zaświadczenie.
7. **Stanowisko MI o kategoriach bez egzaminu teoretycznego.** Teza, że przy B+E czy C+E zwolnienie z art. 23a nie działa, bo przesłanka nie może się ziścić, opiera się na jednym artykule branżowym z 20 sierpnia 2019 r. ([szkola-jazdy.pl](https://www.szkola-jazdy.pl/co-z-ta-nieobowiazkowa-teoria/)), zreferowanym, nie zacytowanym z pisma. Brak sygnatury i potwierdzenia na gov.pl. **Niepotwierdzone.**
8. **Czy nowy OSK musi zaliczyć godziny z karty poprzednika.** Luka w rozporządzeniu, patrz sekcja 4.7.
9. **Zamknięta lista statusów PKK, wyłączność profilu, liczba profili na osobę, format numeru PKK.** Patrz sekcja 6.5.
10. **Czy zajęcia z pierwszej pomocy da się odbyć w oderwaniu od kursu.** Nie znaleziono przepisu rozstrzygającego. Są częścią szkolenia w OSK, więc wchodzą do warunku z art. 11 ust. 1 pkt 3 i art. 50 ust. 2 pkt 5, a nie do warunków przystąpienia do teorii.
11. **Podstawa prawna wersji językowych egzaminu.** Nie istnieje; to cecha oprogramowania, a nie przepisu. Data 16 lutego 2026 r. jako moment rozszerzenia ukraińskiego na C i C1 pojawiła się wyłącznie w wynikach wyszukiwania i nie została potwierdzona.
12. **Maksymalna długość filmu w pytaniu i osobny czas na jego obejrzenie.** Brak przepisu; informacja o 10 sekundach na zapoznanie się z wizualizacją nie została potwierdzona na żadnym otwartym źródle.
13. **Zwaloryzowane maksima z art. 56b w formie urzędowej.** Ustawa nie wymaga ich ogłoszenia; podane wartości to wyliczenie własne.
14. **Cenniki opolskiego, świętokrzyskiego i lubuskiego.** Nie sprawdzono.
15. **Status wyników teorii przedawnionych przed 24 sierpnia 2014 r.** Brak przepisu przejściowego.
16. **Czy obowiązek „zielonego listka" przetrwał.** Patrz 9.1.

### 9.4. Ograniczenia techniczne badania, które trzeba znać przy powtórnej weryfikacji

- **ISAP (isap.sejm.gov.pl) blokuje dostęp automatyczny CAPTCHĄ**, a część PDF-ów Dziennika Ustaw to skany bez warstwy tekstowej. Teksty aktów pobierano przez oficjalne API ELI Sejmu (api.sejm.gov.pl/eli) oraz eli.gov.pl, które serwują te same pliki. Linki do ISAP w materiałach źródłowych są nieweryfikowalne automatycznie, choć treść aktów o tych numerach się zgadza.
- **Cytowanie samego tekstu jednolitego Dz.U. 2025 poz. 1226 jako „stanu aktualnego" jest metodycznie wadliwe.** Po nim ustawę zmieniło pięć aktów. Każdy przepis trzeba sprawdzać przez [wykaz aktów zmieniających](https://api.sejm.gov.pl/eli/acts/DU/2011/151/references), a nie przez sam tekst jednolity. Ta pułapka realnie zadziałała przy art. 8 (wiek 17 lat), art. 14 (kryterium wymiany), art. 31 (akredytacja) i art. 50 ust. 2 pkt 4 lit. a (orzeczenie lekarskie).
- **Info-car.pl i info-kierowca.pl to aplikacje JavaScript (SPA)**, których nie da się odczytać statycznie. Nie istnieją publiczne podstrony profilowe per ośrodek z cennikiem i FAQ; katalog ośrodków dostępny jest tylko przez surowe API ([info-car.pl/api/word/word-centers](https://info-car.pl/api/word/word-centers/)), które podaje same adresy. Treść usługi z endpointu WordPress zawiera nieaktualne ceny i sprzeczne z ustawą stwierdzenie o wymogu ukończonego kursu.
- **Kilka domen WORD ma zepsute certyfikaty TLS**: word.kalisz.pl działa realnie tylko po http (certyfikat wskazuje na inną domenę hostingową), mord.krakow.pl zwraca „unable to verify the first certificate", niedostępne były też prawodrogowe.pl, wordkrosno.pl i rzecznikprawkursanta.pl. To nie oznacza porzuconych stron: treść word.kalisz.pl (cennik od 22.04.2026, statystyki za 2025 r.) jest aktualna.
- **Struktura serwisów WORD jest niejednolita.** Żaden z badanych ośrodków poza PORD Gdańsk nie ma sekcji FAQ. WORD Warszawa na podstronie kategorii A2 nadal odsyła do rozporządzenia Dz.U. 2019 poz. 1206, mimo że obowiązuje akt z 2023 r. MORD Nowy Sącz utrzymuje dwa różne cenniki pod dwoma adresami. Wnioski: nie traktować strony pojedynczego WORD jako źródła stanu prawnego, tylko jako źródło praktyki tego ośrodka, i zawsze sprawdzać datę obowiązywania przy cenniku.

---

## 10. Scenariusz "teoria zdana przed zapisem", co mówi prawo, a co robi rynek

Sytuacja jest prosta do opisania i kłopotliwa do sprzedania. Kandydat zakłada profil kandydata na kierowcę w starostwie, uczy się sam z aplikacji, zdaje państwowy egzamin teoretyczny w WORD, a dopiero potem szuka szkoły jazdy. Przychodzi po jazdy i pyta o cenę.

Prawo nie stawia mu żadnej przeszkody. Wymóg posiadania zaświadczenia o ukończeniu szkolenia [nie dotyczy części teoretycznej egzaminu państwowego](https://api.sejm.gov.pl/eli/acts/DU/2025/1226/text.pdf), więc teorię wolno zdać przed kursem albo w jego trakcie. Osoba z pozytywnym wynikiem [jest zwolniona z odbywania zajęć teoretycznych oraz z części teoretycznej egzaminu wewnętrznego](https://lexlege.pl/ustawa-o-kierujacych-pojazdami/art-23a/), a zwolnienie działa z mocy ustawy, nie z uprzejmości ośrodka. Oficjalna karta usługi państwa opisuje tę drogę wprost, jako jedną z dwóch równorzędnych: [samodzielnie przygotuj się do egzaminu teoretycznego i weź udział tylko w kursie praktycznym](https://www.gov.pl/web/gov/uzyskaj-prawo-jazdy). Wynik teorii nie ma dziś terminu ważności, co potwierdza [WORD Warszawa](https://www.word.waw.pl/egzaminy/egzamin-na-prawo-jazdy/teoria) ("Od dnia 24 sierpnia 2014 roku zniesione zostały przepisy regulujące termin ważności egzaminu teoretycznego") i [PORD Gdańsk](https://pord.pl/najczesciej-zadawane-pytania/) ("egzamin teoretyczny zdany po 24. 02. 2014 r. ważny jest bezterminowo").

Rynek zbudowany jest wokół czegoś innego: wokół jednego pakietu 30 godzin teorii plus 30 godzin praktyki w jednej cenie. W próbie 186 szkół z szesnastu województw, sprawdzonej 14 sierpnia 2026 r., **tylko 30 ośrodków (16 procent) w ogóle porusza ten scenariusz na swojej stronie**. Z tego 25 nazywa zdany egzamin państwowy wprost, a 23 mają wycenioną pozycję cennikową. Pozostałe 156 szkół milczy: nie zaprzecza, nie potwierdza, po prostu sprzedaje pakiet.

Napięcie ma trzy warstwy.

**Pierwsza jest cenowa.** Klient odejmuje 30 godzin od 60 i oczekuje istotnej różnicy. Rynek daje mu medianę około 100 zł, czyli 2 do 3 procent ceny kursu. [OSK Bravo w Poznaniu](https://szkolajazdy-poznan.pl/cennik/) wycenia to najdosłowniej: "Zaliczona teoria w WORD = rabat 50 zł od ceny kursu". Oczekiwanie to nie jest nowe: pod znaleziskiem na Wykopie z 3 stycznia 2015 r. użytkownik xsrx pisał "Powinno być taniej skoro odpadnie koszt prowadzenia części teoretycznej" i zebrał 49 wykopów ([wykop.pl](https://wykop.pl/link/2317420/chcesz-zdawac-na-prawo-jazdy-nie-musisz-chodzic-na-teorie)). Jedenaście lat później różnica to nadal kilkadziesiąt złotych.

**Druga warstwa jest proceduralna i nie jest opisana w akcie prawnym.** Zgodne branżowe źródła twierdzą, że zwolnienie działa tylko wtedy, gdy wpis o zdanej teorii jest w PKK **już w chwili pobrania profilu przez OSK**. Tak pisze miesięcznik [Szkoła Jazdy](https://www.szkola-jazdy.pl/co-z-ta-nieobowiazkowa-teoria/) ("musi mieć w PKK wpis o uzyskaniu pozytywnego wyniku państwowego egzaminu teoretycznego już w momencie, kiedy OSK pobiera profil") i FAQ dla ośrodków na [prawojazdy.com.pl](https://prawojazdy.com.pl/blog/czy-przyjmujac-kursanta-na-kurs-praktyczny-musi-on-miec-zdana-teorie-czy-moze-ja-zdac-w-trakcie-trwania-kursu/). Fundacja [Rzecznik Praw Kursanta](http://rzecznikprawkursanta.pl/?id=64&target=egzaminwewnetrzny) formułuje to samo słowami "przed rozpoczęciem kursu praktycznego". **Ta reguła nie znajduje potwierdzenia w tekście ustawy ani rozporządzenia**, a mimo to jest w branży traktowana jako wiążąca. To jest realna pułapka: kto zdał teorię tydzień po zapisaniu się do szkoły, słyszy, że jest za późno.

**Trzecia warstwa jest komunikacyjna.** Zwolnienie z teorii nie jest zwolnieniem z kursu. Zostają 4 godziny pierwszej pomocy, wszystkie godziny praktyki i praktyczna część egzaminu wewnętrznego. Miesięcznik Szkoła Jazdy podkreśla, że [ćwiczenia z pierwszej pomocy muszą odbyć także kursanci zwolnieni z części teoretycznej](https://www.szkola-jazdy.pl/co-z-ta-nieobowiazkowa-teoria/). Jedyna szkoła w całej próbie, która napisała to na stronie w jednym zdaniu, to [Champion w Witnicy](https://champion-prawojazdy.pl/oferta/): "30 godzin teorii, 30 godzin praktyki lub po zdanej teorii w WORD 4 godziny pierwszej pomocy i 30 godzin praktyki".

Zastrzeżenie do całej tej części: milczenie strony internetowej nie jest dowodem, że szkoła takiej opcji nie ma. W wielu przypadkach jest ona zapewne załatwiana telefonicznie. Badanie mierzy komunikację, nie praktykę biura.

## 11. Typologia rozwiązań stosowanych przez szkoły jazdy

Poniżej dwanaście zaobserwowanych wzorców, uszeregowanych od najczęstszego. Ocena legalności odnosi się wyłącznie do tego, co szkoła publikuje.

### 11.1. Milczenie i pełny pakiet mimo zdanego egzaminu (156 z 186 szkół, 84 procent)

Dominujący wzorzec. Cennik zna jedną cenę za "kurs kat. B", w której teoria i praktyka są nierozdzielne. Całe województwa nie mają ani jednego wyjątku: **śląskie (0 z 12)**, **dolnośląskie (0 z 12)**, **pomorskie (0 z 12)**, **łódzkie (0 z 12)**. Przykłady: [Szkoła Jazdy Jacek w Katowicach](https://jacekszkola.pl/kursy-cennik/) ("30 godzin teorii, Pierwsza Pomoc, 30 godzin praktycznej nauki jazdy", 3700 zł), [OSK Poldek w Gdańsku](https://poldek.pl/cennik/) ("30h zajęć teoretycznych (E-learning lub tradycyjne wykłady) | 30h zajęć praktycznych"), [Auto Szkoła Łukas w Łodzi](https://auto-szkola-lukas.pl/cennik/), [OSK Kosnowicz w Ostrowie Wielkopolskim](https://kosnowicz.pl/cennik-kursow-prawa-jazdy-ostrow-wielkopolski/).

Legalność: sam pakiet jest legalny. Nielegalne byłoby dopiero **wymuszenie** obecności na wykładach od osoby zwolnionej z art. 23a albo wpisanie jej do karty i do PKK 30 godzin teorii, których nie odbyła.

### 11.2. Symboliczna zniżka, od 50 do 250 zł (najczęstsza forma "uwzględnienia")

Szkoła przyznaje, że teorii nie prowadzi, i obniża cenę o kwotę, która nie ma związku z 26 godzinami wykładów.

- [OSK Bravo, Poznań](https://szkolajazdy-poznan.pl/cennik/): rabat 50 zł od 4200 zł.
- [OSK EXTRASZKOLENIA, Poznań](https://extraszkolenia.com.pl/cennik/): "Kategoria B, Zdana teoria w WORD, 30 godzin jazdy" 4450 zł przy pakiecie Standard 4500 zł. Dla porównania 4 dodatkowe godziny jazd w pakiecie Extra kosztują u nich 600 zł.
- [OSK Start, Krosno](https://www.start-naukajazdy.pl/cennik-od-15072026): "3500 zł (sama praktyka po zdanym państwowym egz. teoret.)" wobec 3600 zł za wykłady plus praktykę.
- [OSK FirstClass, Lublin](https://oskfirstclass.pl/cennik/): "Cena kursu dla osób, które zdały egzamin teoretyczny w WORD: 3800 zł" przy 3900 zł standardowo.
- [OSK Tomasz Borawski, Ełk](https://naukajazdy.elk.pl/cennik-kursow-na-prawo-jazdy/): "Kurs kat.B *Eksternistyczny, 30 h zajęć praktycznych, przy zdanym egzaminie teoretycznym w Word" 3500 zł wobec 3600 zł.
- [OSK DAŻAR, Świebodzin](http://www.dazar-prawojazdy.pl/cennik): "Potwierdzenie zdania z wynikiem pozytywnym egzaminu teoretycznego przez WORD obniża cenę kursu o 200,00 zł: PAMIĘTAJ, że musisz wówczas odbyć szkolenie w OSK z Pierwszej Pomocy Przedmedycznej".
- [ATA Centrum, Gorzów Wielkopolski](https://atacentrum.pl/Cennik/): "4250 zł, część praktyczna kursu po zdanym egzaminie teoretycznym w WORDzie" wobec 4500 zł.
- [OSK Driver, Rzeszów](https://driver.rzeszow.pl/cennik/): "Kurs praktyczny Kategoria B lub B78 Automat Dla osób, które zdały egzamin teoretyczny w WORD", 4299 zł wobec 4499 zł, przy czym pozycja zawiera nadal 4 godziny teorii (najpewniej pierwsza pomoc).

Legalność: bez zarzutu. Cena jest swobodą umowy.

### 11.3. Osobna pozycja cennikowa w tej samej cenie co kurs pełny

Produkt istnieje, ale nie daje oszczędności. To wzorzec sieciowy, nie przypadkowy.

- Sieć [OSK Smile](https://osksmile.pl/cennik/) ma w Ostrowcu Świętokrzyskim pozycję "Kurs prawa jazdy kat. „B" po zaliczonej teorii, 3600 zł", identyczną z ceną kursu pełnego, a w [oddziale w Starachowicach](https://starachowice.osksmile.pl/cennik/) analogiczną pozycję za 3200 zł, również równą kursowi pełnemu. Powtarzalność między dwoma niezależnymi oddziałami wskazuje na standard firmowy.
- [OSK Lider, Poznań](https://www.osk-lider.pl/cennik-kursu-kat-b/): "kurs eksternistyczny" w cenie 4450 zł, dokładnie tyle co wariant stacjonarny i e-learningowy.
- [ToTu-L, Warszawa](https://szkolajazdytotu.pl/cennik-kurs-prawa-jazdy-kategorii-b/): "KURS PODSTAWOWY, BEZ TEORII" 3490 zł, tyle samo co wariant z teorią stacjonarną i z e-kursem.

Legalność: bez zarzutu, ale komunikacyjnie to pułapka. Klient widzi swoją nazwę w cenniku i dopiero po chwili orientuje się, że nic nie zaoszczędził.

### 11.4. Realna zniżka (dwa przypadki w całej próbie)

- [OSK Pegaz, Poznań](https://prawojazdy-poznan.com.pl/cennik/): "Kurs prawa jazdy kat. B po zaliczonej w teorii w WORD, Tylko praktyka 30h" za **2750 zł** przy kursie pełnym 4150 zł. Różnica 1400 zł, czyli 34 procent. To jedyny znaleziony w całym badaniu przypadek, w którym cena odzwierciedla realny zakres usługi.
- [Champion, Witnica](https://champion-prawojazdy.pl/oferta/): "Cena kursu bez teorii lub z teorią on-line teoria 4390 pln. Cena kursu z teorią stacjonarną 5100 pln". Różnica 710 zł, ale liczona wobec wariantu stacjonarnego, nie wobec bazowego.

### 11.5. Kurs eksternistyczny jako nazwany produkt

Nazwa rynkowa, która wyparła sformułowanie "bez teorii" w części kraju.

- [OSK Wojtek, Tarnobrzeg](https://oskwojtek.pl/prawko-bez-teorii/) ma całą podstronę: "Nie masz czasu na wykłady? Praca albo nauka zajmuje Ci wszystkie popołudnia? A może wymaganą wiedzę zdobyłeś już we własnym zakresie? Dobra wiadomość! Nie musisz chodzić na część teoretyczną kursu!". To najmocniejsze sformułowanie w całym materiale.
- [Kierunkowskaz, Rzeszów](https://kierunkowskaz-rzeszow.pl/cennik/): "Kurs eksternistyczny to samodzielna nauka z naszych materiałów oraz zdawanie egzaminu teoretycznego państwowego przed rozpoczęciem zajęć praktycznych", 3700 zł (promocja 3550 zł).
- [ATUT, Nowa Sól](https://prawko-atut.pl/oferta/): "Jeżeli zdałeś już egzamin teoretyczny w Word, możesz skorzystać z naszego Kursu Eksternistycznego. Ten kurs skupia się wyłącznie na praktyce", bez podanej ceny.
- [OSK Kormoran, Kraków](https://www.kormoran.krakow.pl/kurs-eksternistyczny/): "Zajęcia teoretyczne realizowane we własnym zakresie i własnym tempie", 4600 zł.
- [OSK AutoSpeed](https://www.oskautospeed.net/kurs-eksternistyczny): "Kurs eksternistyczny na prawo jazdy możesz rozpocząć w dowolnym terminie, a nabór jest prowadzony w sposób ciągły", bez ceny.
- [Sitnik, Augustów](https://www.szkolajazdy.com.pl/oferta) formułuje to najbardziej prawniczo: "Do wyżej wymienionych kategorii zajęcia teoretyczne nie są obowiązkowe, gdyż istnieje możliwość zdania egzaminu teoretycznego jako eksternista".
- [Prawo jazdy bez wykładów u Sławka](https://uslawka.pl/nauka-jazdy-u-slawka-2/prawo-jazdy-bez-wykladow-u-slawka/) idzie dalej i sam prowadzi kursanta przez procedurę samodzielnego zdania teorii, deklarując, że "kurs jest zawsze tańszy od pełnego".

Legalność: bez zarzutu, o ile szkoła nie żąda potem wewnętrznego egzaminu teoretycznego, patrz 11.9.

### 11.6. Przeniesienie na e-learning albo "teorię w domu" jako sposób na uniknięcie tematu

Nie jest to odpowiedź dla kogoś, kto teorię już zdał, ale w praktyce zdejmuje ze szkoły problem sali wykładowej. Wzorzec dominuje w świętokrzyskim.

- [Szkoła Jazdy Squll, Kielce](https://squll.pl/oferta/): "możliwość rezerwacji kursu z nauką teorii w domu (samodzielne przygotowanie się do egzaminu państwowego teoretycznego w WORD)", w tej samej cenie 3500 zł.
- [Korona MM, Kielce](https://www.szkolajazdykoronamm.pl/cennik/): "30 h teoria stacjonarnie lub TEORIA W DOMU".
- [Szkoła Jazdy Słoneczna, Kielce](https://sj-sloneczna.pl/): "Teoria w domu, umożliwiamy wykłady przez Internet! lub w sali wykładowej".
- [L-ka, Gdynia](https://www.l-ka.com.pl/2-Cennik): "Teorię w naszym Ośrodku zamień na teorię w domu", w identycznej cenie 3999 zł.
- [OSK Chmara, Tczew](https://www.osk-chmara.pl/): "Zajęcia teoretyczne możesz odbyć również online bez wychodzenia z domu!".
- [OSK Zielnik, Kędzierzyn-Koźle](https://oskzielnik.pl/oferta): "Wykłady prowadzone są na żywo w 100% online".

### 11.7. Ominięcie problemu wyższą ceną, czyli pakiet ekspresowy "po zdanej teorii"

Szkoła adresuje kursanta ze zdaną teorią i każe mu **dopłacić**, bo produktem jest tempo, nie brak wykładów.

- [OSK Genesis, Gorzów Wielkopolski](https://oskgenesis.pl/): "Prawo jazdy w 13 dni!!! ( po zdanej teorii ) : 5800 zł", przy kursie teoria plus praktyka za 4200 zł i samej praktyce za 4000 zł.
- [OSK "Na Luzie", Suwałki](http://www.osknaluzie.iosk.pl/cennik-i-terminy.htm): "kat. B, Tylko praktyka, Manualna skrzynia, Ekspresowy, 4900 zł" wobec "Wykłady i praktyka" za 3500 zł, czyli o 1400 zł drożej.

Legalność: bez zarzutu, ale cennik nie rozróżnia, ile kosztuje brak teorii, a ile pośpiech.

### 11.8. Oferta wyłącznie jazd doszkalających dla osób z zewnątrz, z premią cenową

Nie jest to produkt dla kursanta ze zdaną teorią, ale to jedyna ścieżka, jaką wiele szkół otwiera dla kogoś "spoza". Premia za obcość wynosi typowo od 10 do 70 zł za godzinę.

- [OSK Yahuu, Leszno](https://oskyahuu.pl/cennik/prawo-jazdy-kategoria-b-leszno/): 150 zł dla własnego kursanta, **220 zł** dla kursanta z innej szkoły, największa znaleziona różnica.
- [FastCar, Białystok](https://fast-car.com.pl/cennik/): 130 zł wewnętrzna, 200 zł zewnętrzna.
- [OSK Rajdek, Paczków](https://rajdekpaczkow.wixsite.com/rajdek/cennik): 130 do 150 zł dla swoich, 200 zł dla pozostałych.
- [OSK Avant, Rybnik](https://avant.rybnik.pl/prawo-jazdy-kat-b/): 150 zł dla kursantów Avant, 180 zł dla osób z innych ośrodków.
- [ODTJ, Szczecin](https://www.odtj-szczecin.pl/cennik-kursu-nauki-jazdy): "200 zł/ 220* zł godz. [*cena jazd dla osób które nie odbywały kursu podstawowego w naszym ośrodku]".

### 11.9. Żądanie zaliczenia teorii albo wewnętrznego egzaminu teoretycznego mimo art. 23a

Wzorzec sprzeczny z prawem, udokumentowany po obu stronach: w relacji kursanta i w ofercie szkoły.

- Wątek [forum.prawojazdy.com.pl](https://forum.prawojazdy.com.pl/viewtopic.php?t=39576) z 6 listopada 2016 r., użytkownik komala123: "po wyjezdzeniu 30h Pan stwierdzil ze i tak musze u nich zaliczyc teorie zanim zaczne praktyczny egzamin. Wszedzie wyczytalem ze gdy mam zaliczona juz teorie to nie musze jej ponownie robic w osrodku. Jak to w koncu z tym jest? sa na to jakies paragrafy? Czuje ze chce wyciagnac tylko dodatkowe $$ za egzaminy".
- [OSK Kormoran w Krakowie](https://www.kormoran.krakow.pl/kurs-eksternistyczny/) w opisie kursu eksternistycznego nadal wymienia "egzaminy wewnętrzne: teoretyczny i praktyczny", mimo że art. 23a zwalnia z części teoretycznej egzaminu wewnętrznego. Ten sam błąd, o który kursant kłócił się z instruktorem w 2016 r., zapisany wprost w ofercie w 2026 r.

Legalność: **żądanie od osoby ze zdaną teorią państwową udziału w zajęciach teoretycznych albo w teoretycznej części egzaminu wewnętrznego jest sprzeczne z art. 23a ustawy o kierujących pojazdami.**

### 11.10. Odmowa rozpoczęcia jazd przed zdaną teorią

Wzorzec merytorycznie poprawny, komunikacyjnie odbierany jako odmowa sprzedaży. Wątek [forum.prawojazdy.com.pl](https://forum.prawojazdy.com.pl/viewtopic.php?t=38754) z 5 lutego 2016 r., użytkownik Apiro: "chce zaczac kurs zwiazany tylko z zajeciami praktycznymi. osk twierdzi ze nie moga ze mna jezdzic do puki nie zdam egzaminu teoretycznego w word". Ten sam porządek zdarzeń, tylko życzliwie sformułowany, opisuje [OSK STACH w Krakowie](https://stachprawojazdy.pl/cennik/kategoria-b-cennik): "Zajęcia praktyczne, nauka jazdy samochodem osobowym, rozpoczynają się po zdaniu egzaminu teoretycznego w MORD".

### 11.11. Kurs uzupełniający, czyli pojęcie oznaczające co innego

W żadnym z badanych cenników "kurs uzupełniający" nie oznaczał oferty dla kogoś ze zdaną teorią. Oznaczał: dokończenie przerwanego kursu, dodatkowe wykłady dla osób po kursie albo przejście z niższej kategorii.

| Ośrodek | Miasto | Co kryje nazwa | Cena |
|---|---|---|---|
| [OSK Autko](https://autko.wroclaw.pl/cena-kursu/) | Wrocław | kurs uzupełniający | 3400 zł |
| [OSK KopaMa](https://kursy.kopama.pl/cennik-kursow-prawa-jazdy-wroclaw/) | Wrocław | szkolenie uzupełniające 14 h | 2300 zł |
| [OSK Borawski](https://osk-borawski.pl/cennik/) | Łomża | kurs uzupełniający, 5 dni, 15 h | 3000 zł |
| [Auto Szkoła Premium](https://autoszkolapremium.pl/cennik.html) | Łódź | kurs doszkalający, 20 h praktyki | 2600 zł |
| [SIS-CAR](https://sis-car.eu/cennik/) | Szczecin | przeniesienie z innego OSK, 10 h plus egzamin | 1650 zł |
| [Szkoła Nauki Jazdy EXPERT](https://szkolanaukijazdy.katowice.pl/cennik/) | Bytom, Tarnowskie Góry | wykłady dla osób, które ukończyły kurs | 1000 zł |
| [Prawo Jazdy LIDER](https://www.prawojazdy-bielsko.pl/cennik.html) | Bielsko-Biała | kurs uzupełniający | 150 zł/godz. |

W przepisach "kurs uzupełniający" to w ogóle instytucja dla instruktorów i wykładowców rozszerzających uprawnienia, a nie dla kursantów.

### 11.12. Fałszywe tropy, czyli "bez teorii" znaczące ustawowe zwolnienie przy podnoszeniu kategorii

Najczęstsze źródło pomyłek przy pobieżnym czytaniu cenników. Frazy "bez teorii" i "brak teorii" niemal zawsze dotyczą przejścia B1 do B, A1 do A2, A2 do A albo kategorii z przyczepą, gdzie zwolnienie wynika wprost z rozporządzenia.

- [OSK ABM, Słupsk](https://oskabm.pl/cennik/): "BRAK TEORII, 15 GODZIN PRAKTYKI" dla BE(T) i "BRAK TEORII, 25 GODZIN PRAKTYKI" dla CE.
- [OSK Fenix, Tczew](https://oskfenix.com.pl/index.php/cennik/): "Kat. B posiadane B1, 20 godz., 1700 zł".
- [Akademia Jazdy Tempo, Gdynia](https://osk-tempo.pl/cennik/): "A, posiadane A2" za 1800 zł.
- [OSK Elka, Płock](https://www.elkaplock.pl/cennik): "Kurs Kat. B po B1" 3000 zł.
- [OSK Motyl, Ostrów Wielkopolski](https://oskmotyl.pl/cennik/): "Jeśli posiadasz kat. A1 lub A2, to przejście na wyższą kategorię np. A2 na A, 2000 zł".

Osobny, oczyszczony w trakcie badania fałszywy trop: [Auto Szkoła Juszczak w Łodzi](https://www.autojuszczak.com.pl/cennik) ma pozycję "Szkolenie dla osób z dokumentem PJ: 150 zł za godzinę", gdzie "PJ" oznacza posiadane prawo jazdy, a nie zdaną teorię.

## 12. Przegląd regionalny

Kolumna "wprost" liczy szkoły, których strona nazywa zdany państwowy egzamin teoretyczny jako warunek lub podstawę oferty. Kolumna "pozycja" liczy cenniki z produktem "bez teorii", "sama praktyka" albo "eksternistyczny", ale bez podanego warunku.

| Województwo | Szkół | Dominujący model teorii | Wprost | Pozycja | Przykład |
|---|---|---|---|---|---|
| dolnośląskie | 12 | stacjonarna domyślna, e-learning jako alternatywa | 0 | 0 | [OSK21 Legnica](https://www.osk21.com.pl/cennik/) sprzedaje sam kurs teoretyczny za 850 zł, ale jako powtórkę |
| kujawsko-pomorskie | 12 | 30 h stacjonarnie, często blok "teoria w 5 dni" | 1 | 0 | [JaZdam Bydgoszcz](https://jazdam.pl/prawo-jazdy-bydgoszcz-cennik-2025/) |
| lubelskie | 12 | 30 h w jednej cenie, e-learning hasłowo | 2 | 0 | [OSK FirstClass Lublin](https://oskfirstclass.pl/cennik/) |
| lubuskie | 12 | stacjonarna albo online, jedyna wyraźna różnica cenowa form | 5 | 0 | [ATA Centrum Gorzów](https://atacentrum.pl/Cennik/) |
| łódzkie | 12 | wykłady w sali popołudniami, e-learning jako płatny dodatek | 0 | 0 | [Automania Łódź](https://automanialodz.pl/prawo-jazdy-kategoria-b-lodz/) sprzedaje samą teorię za 700 zł |
| małopolskie | 11 | wybór: stacjonarnie, e-learning, eksternistycznie | 1 | 1 | [Albar Kraków](https://albar.krakow.pl/cennik/) |
| mazowieckie | 11 | 26 do 30 h, wybór formy, harmonogram nieopisany | 2 | 1 | [ToTu-L Warszawa](https://szkolajazdytotu.pl/cennik-kurs-prawa-jazdy-kategorii-b/) |
| opolskie | 11 | e-learning niemal standardem (9 z 11) | 1 | 0 | [OCSK Strażak Opole](https://ocsk.pl/faq/) |
| podkarpackie | 12 | "stacjonarnie lub online" w tej samej cenie | 4 | 0 | [OSK Driver Rzeszów](https://driver.rzeszow.pl/cennik/) |
| podlaskie | 11 | 30 h w pakiecie, e-learning ogólnikowo | 1 | 1 | [Sitnik Augustów](https://www.szkolajazdy.com.pl/oferta) |
| pomorskie | 12 | 30 plus 30 w jednej cenie, e-learning bez szczegółów | 0 | 0 | [OSK Herkules Gdańsk](https://www.osk-herkules.pl/kursy/kategoria-b-gdansk/) |
| śląskie | 12 | jedna cena za pakiet, e-learning opcjonalny | 0 | 0 | [OSK Gniewko Gliwice](https://prawojazdy-gliwice.pl/kurs-prawo-jazdy-kategoria-b-gliwice/) |
| świętokrzyskie | 11 | "teoria w domu" jako druga ścieżka przy zapisie | 3 | 0 | [OSK Smile Ostrowiec Św.](https://osksmile.pl/cennik/) |
| warmińsko-mazurskie | 11 | forma najczęściej nieopisana, jeden realny e-learning | 1 | 2 | [OSK Tomasz Borawski Ełk](https://naukajazdy.elk.pl/cennik-kursow-na-prawo-jazdy/) |
| wielkopolskie | 12 | e-learning bardzo rozpowszechniony (7 z 12) | 3 | 0 | [OSK Pegaz Poznań](https://prawojazdy-poznan.com.pl/cennik/) |
| zachodniopomorskie | 12 | e-learning konsekwentnie droższy od stacjonarnego | 1 | 0 | [Magnet Szczecin](https://www.emagnet.pl/cennik/) |
| **Razem** | **186** | | **25** | **5** | |

Trzy obserwacje regionalne, których nie widać w sumie.

**Lubuskie jest wyjątkiem, nie regułą.** Pięć z dwunastu szkół adresuje zdaną teorię wprost, i to na cztery różne sposoby: osobny produkt eksternistyczny ([ATUT Nowa Sól](https://prawko-atut.pl/oferta/)), pozycja cennikowa ([ATA Centrum](https://atacentrum.pl/Cennik/)), zniżka kwotowa ([OSK DAŻAR](http://www.dazar-prawojazdy.pl/cennik)) i pakiet ekspresowy ([OSK Genesis](https://oskgenesis.pl/)). Nie znalazłem wyjaśnienia tej koncentracji.

**Cztery województwa mają zero.** Śląskie, dolnośląskie, pomorskie i łódzkie. W dolnośląskim i pomorskim sprawdzono także dostępne podstrony FAQ ([OSK EKSPERT Wrocław](https://naukajazdyekspert.pl/cennik/), [ActiveDrive](https://activedrive.pl/cennik/), [Auto-Stop Wałbrzych](https://autostop.co), [PORD i strony gdańskie](https://pord.pl/najczesciej-zadawane-pytania/)), bez rezultatu.

**Wielkość miasta koreluje z jakością komunikacji, nie z ofertą.** Szkoły w Wałbrzychu, Jeleniej Górze, Słupsku, Tczewie, Piotrkowie Trybunalskim i Sieradzu częściej w ogóle nie publikują cennika, odsyłając do telefonu ([OSK KODEKS Sieradz](https://osksieradz.pl/), [OLIMP Piotrków](https://olimp.org.pl/), [B-eLka Koszalin](https://b-elka.pl/cennik/), [OSK AMBER Słupsk](https://oskamber.pl/), [TURBO Jelenia Góra](https://turbojg.pl)). [OSK ATOS w Piotrkowie](https://www.osk-atos.pl/) publikuje cennik jako nieczytalny skan PDF, a [Elka w Oświęcimiu](https://elkaoswiecim.pl/obowiazujacy-cennik/) jako grafikę.

## 13. Ceny i konstrukcja cennika

### 13.1. Punkt odniesienia i widełki

Ogólnopolska statystyka branżowa dla lipca 2026 r., zebrana na próbie 518 ośrodków, podaje średnią cenę kursu kat. B na poziomie **3928 zł krajowo i 4150 zł w miastach wojewódzkich** ([prawodrogowe.pl](https://www.prawodrogowe.pl/informacje/statystyka/ogolnopolskie-statystyki-cen-szkolen-stan-na-lipiec-2026)). Zebrana próba mieści się w tym przedziale, ale rozrzut jest ogromny: od 2100 zł w [OSK PLUS w Chełmie](https://oskpluschelm.pl/cennik/) (2000 zł dla uczniów) do 5499 zł za kurs podstawowy w [Auto Sukces w Szczecinie](https://auto-sukces.com.pl/cennik/) i 6000 zł za kurs weekendowy w [Zdam Prawko w Poznaniu](https://zdam-prawko.pl/cennik/). Najtańsze oferty to podmioty dotowane albo szkoleniowe: [ZDZ Zamość](https://zdz-zamosc.pl/kursy/prawo-jazdy-kat-b/) podaje "700 zł z dofinansowaniem UE" przy 2900 zł bez dofinansowania.

### 13.2. Ile kosztuje brak teorii

Kluczowa tabela całego raportu. Zestawienie wszystkich znalezionych par cenowych.

| Ośrodek | Miasto | Kurs pełny | Wariant bez teorii | Różnica |
|---|---|---|---|---|
| [OSK Pegaz](https://prawojazdy-poznan.com.pl/cennik/) | Poznań | 4150 zł | 2750 zł | **-1400 zł** |
| [Champion](https://champion-prawojazdy.pl/oferta/) | Witnica | 5100 zł (teoria stacjonarna) | 4390 zł | -710 zł |
| [ATA Centrum](https://atacentrum.pl/Cennik/) | Gorzów Wlkp. | 4500 zł | 4250 zł | -250 zł |
| [Wehicool](https://wehicool.olsztyn.pl/cennik.html) | Olsztyn | 4400 zł (stacjonarna) | 4150 zł | -250 zł |
| [OSK Driver](https://driver.rzeszow.pl/cennik/) | Rzeszów | 4499 zł | 4299 zł | -200 zł |
| [OSK DAŻAR](http://www.dazar-prawojazdy.pl/cennik) | Świebodzin | 3500 zł | rabat kwotowy | -200 zł |
| [OSK Genesis](https://oskgenesis.pl/) | Gorzów Wlkp. | 4200 zł | 4000 zł (sama praktyka) | -200 zł |
| [JaZdam](https://jazdam.pl/prawo-jazdy-bydgoszcz-cennik-2025/) | Bydgoszcz | 3900-4100 zł | 3700-3900 zł | -200 zł |
| [OSK Start](https://www.start-naukajazdy.pl/cennik-od-15072026) | Krosno | 3600 zł | 3500 zł | -100 zł |
| [OSK Tomasz Borawski](https://naukajazdy.elk.pl/cennik-kursow-na-prawo-jazdy/) | Ełk | 3600 zł | 3500 zł | -100 zł |
| [OSK JUREX](https://szkolajazdytarnow.pl/oferta/kurs-prawo-jazdy-kategorii-b-tarnow/) | Tarnów | 3600 zł | 3500 zł | -100 zł |
| [OSK FirstClass](https://oskfirstclass.pl/cennik/) | Lublin | 3900 zł | 3800 zł | -100 zł |
| [Pasja](https://pasja-naukajazdy.pl/cennik) | Olsztyn | 4400 zł | 4300 zł | -100 zł |
| [Magnet](https://www.emagnet.pl/cennik/) | Szczecin | 5300 zł | 5200 zł | -100 zł |
| [Albar](https://albar.krakow.pl/cennik/) | Kraków | 4400 zł | 4300-4500 zł | -100 zł do +100 zł |
| [Drive Point](https://drivepoint.pl/cennik/) | Szczecin | 4700 zł (wykłady) | 4600 zł | -100 zł |
| [OSK Bravo](https://szkolajazdy-poznan.pl/cennik/) | Poznań | 4200 zł | rabat kwotowy | -50 zł |
| [EXTRASZKOLENIA](https://extraszkolenia.com.pl/cennik/) | Poznań | 4500 zł | 4450 zł | -50 zł |
| [OSK Lider](https://www.osk-lider.pl/cennik-kursu-kat-b/) | Poznań | 4450 zł | 4450 zł | 0 zł |
| [ToTu-L](https://szkolajazdytotu.pl/cennik-kurs-prawa-jazdy-kategorii-b/) | Warszawa | 3490 zł | 3490 zł | 0 zł |
| [OSK Smile](https://osksmile.pl/cennik/) | Ostrowiec Św. | 3600 zł | 3600 zł | 0 zł |
| [OSK Smile](https://starachowice.osksmile.pl/cennik/) | Starachowice | 3200 zł | 3200 zł | 0 zł |
| [OSK "Na Luzie"](http://www.osknaluzie.iosk.pl/cennik-i-terminy.htm) | Suwałki | 3500 zł | 4900 zł (ekspres) | **+1400 zł** |
| [OSK Genesis](https://oskgenesis.pl/) | Gorzów Wlkp. | 4200 zł | 5800 zł (13 dni po teorii) | **+1600 zł** |

**Mediana różnicy to 100 zł.** Poza jednym przypadkiem (Pegaz) rynek nie wycenia teorii jako osobnego towaru. Poradniki branżowe mówią to samo, tylko oględniej: [GAZeLka](https://www.gazelka.pl/blog/prawo-jazdy-eksternistycznie-czym-jest-i-jak-zrobic/) pisze "Kurs eksternistyczny na prawo jazdy jest zazwyczaj tańszy o kilkadziesiąt złotych od standardowego kursu", a [wilq.pl](https://wilq.pl/kurs-eksternistyczny-co-to-jest-i-kto-moze-z-niego-skorzystac/) "pozwala zaoszczędzić nawet kilkadziesiąt złotych". Słowo "nawet" przy kwocie kilkudziesięciu złotych jest tu najlepszym skrótem sytuacji rynkowej.

### 13.3. Ile kosztuje sama teoria, kiedy jest sprzedawana osobno

Ta tabela pokazuje, dlaczego rynek nie potrafi wycenić rezygnacji z teorii: sam nie wie, ile ona jest warta. Rozrzut wynosi dwadzieścia razy.

| Ośrodek | Miasto | Pozycja | Cena |
|---|---|---|---|
| [Albar](https://albar.krakow.pl/cennik/) | Kraków | szkolenie teoretyczne w formie e-learningu | 50 zł |
| [Tyrakowscy](https://tyrakowscy.pl/cennik/) | Szczecin | dodatkowe zajęcia teoretyczne | 50 zł |
| [L-ka](https://www.l-ka.com.pl/2-Cennik) | Gdynia | dodatkowa godzina teorii | 60 zł |
| [OSK Autko](https://autko.wroclaw.pl/cena-kursu/) | Wrocław | lekcja teoretyczna | 60 zł |
| [Automania](https://automanialodz.pl/prawo-jazdy-kategoria-b-lodz/) | Łódź | 1 h teorii / cały kurs 30 h | 70 zł / 700 zł |
| [OSK STACH](https://stachprawojazdy.pl/cennik/kategoria-b-cennik) | Kraków | aktywacja e-learningu | 100 zł |
| [First Drive](https://www.firstdrive.pl/cennik) | Łódź | teoria online, e-learning plus wykłady LIVE | 150 zł |
| [AutoSTER](https://autoster.pl/cennik/) | Toruń | dodatkowe szkolenie teoretyczne, 10 h | 200 zł |
| [OSK EKSPERT](https://naukajazdyekspert.pl/cennik/) | Wrocław | teoria dodatkowa, 30 h | 300 zł |
| [OSK21](https://www.osk21.com.pl/cennik/) | Legnica | sam kurs teoretyczny | 850 zł |
| [OSK STACH](https://stachprawojazdy.pl/cennik/kategoria-b-cennik) | Kraków | blok zajęć teoretycznych na sali | 1000 zł |

### 13.4. Godzina jazd dodatkowych

Najkonsekwentniej publikowana pozycja cennika, obecna u ponad 80 procent szkół. Rdzeń rynku to 130 do 160 zł.

| Ośrodek | Miasto | Własny kursant | Z zewnątrz |
|---|---|---|---|
| [OSK PLUS](https://oskpluschelm.pl/cennik/) | Chełm | 70 do 80 zł | brak danych |
| [Auto-Moto Szkoła](https://auto-moto-szkola.pl/cennik/) | Nowy Sącz | 90 zł | brak danych |
| [ELKLASA](https://elklasa.pl/cennik) | Nowy Sącz | 120 zł (150 zł weekend) | brak danych |
| [First Drive](https://www.firstdrive.pl/cennik) | Łódź | 120 zł | 140 zł |
| [Partner Bis](https://partnerbis.pl/oferta/) | Inowrocław | 120 zł | 130 zł |
| [Gepard](https://edugepard.pl/cennik/) | Opole | 125 zł (od 5 h) | 155 zł |
| [ADK](https://nauka-jazdy-opole.eu/cennik) | Opole | 130 zł | 150 zł |
| [FastCar](https://fast-car.com.pl/cennik/) | Białystok | 130 zł | 200 zł |
| [OSK Avant](https://avant.rybnik.pl/prawo-jazdy-kat-b/) | Rybnik | 150 zł | 180 zł |
| [OSK Yahuu](https://oskyahuu.pl/cennik/prawo-jazdy-kategoria-b-leszno/) | Leszno | 150 zł | 220 zł |
| [OSK STACH](https://stachprawojazdy.pl/cennik/kategoria-b-cennik) | Kraków | 170 / 180 / 190 zł wg dnia tygodnia | brak danych |
| [Tyrakowscy](https://tyrakowscy.pl/cennik/) | Szczecin | 190 zł do 16:00, 200 zł po 16:00 | brak danych |
| [ODTJ](https://www.odtj-szczecin.pl/cennik-kursu-nauki-jazdy) | Szczecin | 200 zł | 220 zł |
| [OSK Kursant](https://kursant.wroclaw.pl/product/prawo-jazdy-kategorii-b/) | Wrocław | 200 zł | 300 zł w szybkim terminie |

Ceny bywają różnicowane także wg języka instruktora: [Auto Szkoła Paulina Małkowska w Sieradzu](https://autoszkolamalkowska.pl/cennik/) podaje 140 zł po polsku i 150 zł po angielsku, a dla osób już posiadających uprawnienia 160 i 170 zł.

### 13.5. Opłaty państwowe, które trzeba doliczyć

Nie są jednolite w kraju, bo od 2023 r. stawki ustalają sejmiki wojewódzkie. Na sierpień 2026 r. część teoretyczna kosztuje od 55 zł ([DORD Wrocław](https://dord.dolnyslask.pl/wroclaw/oddzial/egzaminy/cennik/)) przez 56,98 zł ([WORD Warszawa](https://www.word.waw.pl/egzaminy/egzamin-na-prawo-jazdy/egzaminy-oplaty)), 57 zł ([WORD Katowice](https://word.katowice.pl/egzaminy-na-prawo-jazdy/oplaty-za-egzamin/)) i 58 zł ([WORD Tarnobrzeg](https://www.word.tarnobrzeg.pl/index.php?option=com_content&view=article&id=19&Itemid=307)) do 59 zł w większości województw ([WORD Poznań](https://www.word.poznan.pl/egzaminy/oplaty/), [WORD Szczecin](https://word.szczecin.pl/oplaty/), [PORD Gdańsk](https://pord.pl/oplaty/)). Część praktyczna kat. B: od 222 zł we Wrocławiu do 239 zł w większości kraju.

## 14. E-learning jako realny wentyl bezpieczeństwa

### 14.1. Skala

E-learning albo "teoria w domu" pojawia się w około połowie zbadanych cenników, ale rozkład jest nierówny. Opolskie: 9 z 11 szkół. Wielkopolskie: 7 z 12. Śląskie: co najmniej 5 z 12. Łódzkie: forma domyślnie stacjonarna, e-learning jako płatny dodatek. Warmińsko-mazurskie: 8 z 11 szkół w ogóle nie opisuje formy zajęć teoretycznych.

### 14.2. Jak jest wyceniany

Kontrintuicyjnie: **e-learning częściej jest droższy albo równy wykładom, rzadko tańszy.**

| Ośrodek | Miasto | Stacjonarnie | E-learning |
|---|---|---|---|
| [SIS-CAR](https://sis-car.eu/cennik/) | Szczecin | 4900 zł | 5050 zł |
| [Magnet](https://www.emagnet.pl/cennik/) | Szczecin | 5300 zł | 5400 zł |
| [Nauka Jazdy Rondo](https://www.prawkorondo.pl/index.php?go=27) | Stargard | 4100 zł | 4200 zł |
| [OSK Prymus](https://osk-prymus.pl/index.php/oferta/cennik/kat-b) | Przemyśl | 3800 zł | 3870 zł |
| [OSK Elka](https://www.elkaplock.pl/cennik) | Płock | 4200 zł | 4300 zł |
| [OSK Lemon](https://osklemon.pl/cennik) | Rzeszów | 4190 zł | 4190 zł |
| [OSK Duet](https://duetosk.pl/kat-b-cennik/) | Krosno | 4100 zł | 4100 zł |
| [AutoDanielak](https://autodanielak.pl/cennik/) | Płock | 4500 zł | 4450 zł |
| [OSK Gniewko](https://prawojazdy-gliwice.pl/kurs-prawo-jazdy-kategoria-b-gliwice/) | Gliwice | 4200 zł | 4100 zł |
| [Champion](https://champion-prawojazdy.pl/oferta/) | Witnica | 5100 zł | 4390 zł |

E-learning jest więc sprzedawany jako wygoda, nie jako oszczędność. Jedyna szkoła, która go **odradza**, to [SIS-CAR w Szczecinie](https://sis-car.eu/cennik/): "Jeżeli masz taką możliwość to zdecydowanie stacjonarną. Instruktorzy prowadzący zajęcia praktyczne dostrzegają lepszą znajomość przepisów i łatwość pracy z kursantami po teorii stacjonarnej".

### 14.3. Jak jest sprzedawany klientowi ze zdaną teorią

Nie jest. To jest najważniejsze ustalenie tej sekcji. **W całym zebranym materiale nie ma ani jednego przypadku, w którym szkoła zaproponowała e-learning jako rekompensatę osobie, która już zdała teorię.** E-learning występuje jako trzecia droga odbycia teorii, obok wykładów i eksternistycznej samodzielnej nauki, a nie jako produkt dla kogoś, kto teorii już nie potrzebuje. Logicznie jest to spójne: kursant ze zdanym egzaminem nie ma czego robić na platformie.

E-learning zdejmuje jednak ze szkoły ten sam koszt, który zdejmuje kursant ze zdaną teorią: pustą salę wykładową. Dlatego bywa sprzedawany jako elastyczność startu, na przykład [OSK Herkules w Gdańsku](https://www.osk-herkules.pl/kursy/kategoria-b-gdansk/): "Teorię możesz zrealizować w trybie e-learningu i rozpocząć szkolenie w dowolnym momencie".

### 14.4. Uwaga prawna: większość tego, co nazywa się e-learningiem, nim nie jest

Ustawowe nauczanie na odległość może prowadzić **wyłącznie ośrodek z poświadczeniem spełniania dodatkowych wymagań**, potocznie super OSK, za które starosta pobiera 500 zł, a warunkiem jest między innymi 5 lat działalności. Platforma musi zapewniać indywidualny identyfikator kursanta, realizację zajęć w czasie wymaganym programem, zabezpieczenie kolejności zajęć i test po każdym module, bez którego nie da się iść dalej. Jedynym miejscem w całym zebranym materiale, gdzie ktoś to wyjaśnia, jest strona dostawcy oprogramowania [biz.prawko.pl](https://biz.prawko.pl/portal/super-osk/): "Super OSK to ośrodek szkolenia kierowców, który spełnia dodatkowe wymagania prawne (art. 31 ust. 1 ustawy o kierujących pojazdami). Dzięki temu może prowadzić szkolenie teorii całkowicie online, przez e-learning".

**Żadna ze 186 zbadanych szkół nie chwali się takim poświadczeniem.** Jedynym śladem jest [OSK Ryszard Świętoń w Koszalinie](https://swieton.pl/), którego strona ogólnikowo wspomina o statusie "Super OSK", bez opisu oferty. Znaczna część ofert nazywanych e-learningiem to w rzeczywistości aplikacja z bazą pytań i dostępem czasowym: [Auto Szkoła Ósemka w Ciechanowie](https://autoszkola-osemka.pl/cennik/) sprzedaje "dostęp do platformy e-learningowej na 120 dni", [OSK Yahuu w Lesznie](https://oskyahuu.pl/cennik/prawo-jazdy-kategoria-b-leszno/) "profesjonalną aplikację mobilną", a [WINNER w Giżycku](https://akademiawinner.pl/oferta) dostęp do e-testów kodem.

Marketing bywa też sprzeczny z ustawą. Blog [GAZeLki](https://www.gazelka.pl/blog/nauka-jazdy-wyklady-stacjonarne-vs-teoria-online-porownanie-wady-i-zalety/) obiecuje, że przy teorii online kursant "eliminujesz egzamin wewnętrzny z teorii", co dla kursu w rozumieniu ustawy nie jest prawdą, bo teoretyczna część egzaminu wewnętrznego odpada wyłącznie osobie ze zdanym egzaminem państwowym.

### 14.5. Kto dostarcza platformy

Rynek dzieli się na trzy warstwy, które strony dostawców celowo zacierają.

| Warstwa | Kto kupuje | Dostawcy | Ceny |
|---|---|---|---|
| Oficjalny e-learning części teoretycznej | OSK z poświadczeniem | [biz.prawko.pl](https://biz.prawko.pl/portal/super-osk/) (e-kierowca, Szczecin), [Grupa IMAGE](https://www.grupaimage.eu/p558/e-learning-dla-osk.html), [ePRAWKO](https://eprawko.eu/) (Liwona), z którego korzysta sieć [Ligi Obrony Kraju](https://lok.org.pl/nauka-jazdy) (47 ośrodków) | brak publicznych cenników, "na zamówienie" |
| Przygotowanie do egzaminu dla kursanta | kursant bezpośrednio | [prawko.pl](https://prawko.pl/cennik/), [ZdamyTo](https://www.zdamyto.com/cennik-dla-kursantow), [Ltesty](https://ltesty.pl/cennik/), [Prawo Jazdy 360](https://www.prawo-jazdy-360.pl/cennik), [SuperPrawoJazdy](https://superprawojazdy.pl/testy), [IMAGE Prawo Jazdy](https://imageprawojazdy.pl/) | 10 do 39 zł za miesiąc, 79 do 199 zł u prawko.pl z wykładami na żywo |
| Materiały pomocnicze odsprzedawane przez OSK | OSK hurtowo | [sklep szkola-jazdy.pl](https://www.szkola-jazdy.pl/produkt/e-kurs-teoria-w-domu/) | e-kurs "Teoria w domu" 69 zł, zestawy z podręcznikiem 50 do 85 zł |

Jedyny znaleziony cennik, który wprost wycenia formę teorii jako osobny wybór, to [Drive Point w Szczecinie](https://drivepoint.pl/cennik/): bez zajęć z teorii 4600 zł, e-learning 4600 zł, teoria w formie wykładów 4700 zł. Różnica między wykładami a ich całkowitym brakiem wynosi tam 100 zł, czyli około 2 procent ceny kursu.

## 15. Głos branży i nadzoru

### 15.1. Branża zna to zjawisko od 2015 r. i nazywa je "kursem bez teorii"

Termin jest rynkowy, nie prawny, i pojawił się natychmiast po wejściu w życie art. 23a. Portal Prawo Drogowe pisał 11 lutego 2015 r.: "Na kurs bez teorii można się zapisać za ok. 200 zł mniej niż do tej pory, mówi nam jeden z instruktorów", cytując jednocześnie prezesa Ogólnopolskiej Izby Gospodarczej Ośrodków Szkolenia Kierowców Romana Stencla: "Ośrodki proponujące stawki poniżej 1000 złotych muszą na czymś oszczędzać. Najczęściej tym elementem jest niestety po prostu okrojenie programu szkolenia" ([prawodrogowe.pl](https://www.prawodrogowe.pl/informacje/przeglad-prasy/szkolenia-kandydatow-na-kierowcow-i-spadajace-ceny)). Krytyka branżowa dotyczyła więc ceny i jakości, nigdy legalności.

Rok wcześniej, gdy zmiana była jeszcze projektem, ten sam portal zapowiadał: "Ośrodkom szkolenia kierowców pozostaną kursy praktyczne oraz kursy pierwszej pomocy (...). Ostatecznie i tak trzeba zaliczyć egzamin teoretyczny, a tzw. egzamin wewnętrzny z teorii często odbywał się tylko pro forma" ([prawodrogowe.pl](https://www.prawodrogowe.pl/informacje/kronika-legislacyjna/ostatecznie-i-tak-trzeba-zaliczyc-egzamin-teoretyczny)).

### 15.2. Branża jest dziś podzielona i dyskusja idzie w dwie przeciwne strony

**W stronę dalszej liberalizacji.** Właściciel OSK w dyskusji nad projektem nowej ustawy, 4 sierpnia 2026 r.: "Teorii można już nauczyć się samodzielnie. Istnieje wiele profesjonalnych platform szkoleniowych, jak choćby materiały Grupy IMAGE. Kursant może przygotować się do teorii bez udziału w wykładach organizowanych przez OSK, zdać egzamin teoretyczny w WORD i dopiero później rozpocząć szkolenie praktyczne" ([prawodrogowe.pl](https://www.prawodrogowe.pl/informacje/rozmowy/czy-kursant-rzeczywiscie-potrzebuje-osrodka-szkolenia-kierowcow)).

**W stronę przywrócenia rygoru.** Instruktor i wykładowca z Tarnowa Krzysztof Słomski, 28 lipca 2026 r., postuluje obowiązkowy wewnętrzny egzamin teoretyczny w OSK, przy czym sam traktuje zdawanie teorii w trakcie szkolenia praktycznego jako korzyść: "Osoba, która by zdała teorię w WORD/MORD podczas szkolenia praktycznego, zyskuje czas i nie czeka miesiąc na praktykę plus teorię. Jej wiedza nie znika" ([prawodrogowe.pl](https://www.prawodrogowe.pl/informacje/rozmowy/krzysztof-slomski-najpierw-w-osk-egzamin-wewnetrzny-teoretyczny)).

**Argument jakościowy, nie prawny.** Artykuł dla instruktorów "Przychodzi kursant, który zdał teorię...", opublikowany 1 września 2014 r. przez Jana Szumiała z Praskiej Auto Szkoły, nie kwestionuje zwolnienia, tylko przekonuje, że samouk "nie ma możliwości wyprzedzająco usłyszeć o sytuacjach nietypowych na drodze", zalecając zamiast dodatkowego szkolenia zwykły wywiad sprawdzający poziom wiedzy. Ten sam tekst podaje liczbę, która obraca argument przeciw wykładom: "Kursantowi po zaliczonym szkoleniu teoretycznym, w pamięci w najlepszym układzie pozostaje około 60% materiału omówionego w trakcie wykładów" ([l-instruktor.pl](https://www.l-instruktor.pl/aktualnosci/tdhstrhhtrhhrsthrsd.html)).

**Motyw ekonomiczny wypowiedziany otwarcie.** W wątku właścicieli OSK z sierpnia 2014 r. pytanie założycielskie brzmiało, czy zniesienie obowiązkowego egzaminu wewnętrznego z teorii to "gwóźdź do trumny dla małych szkół", skoro sala 25 metrów kwadratowych zostaje niewykorzystana ([forum.prawojazdy.com.pl](https://www.forum.prawojazdy.com.pl/viewtopic.php?t=36326)).

### 15.3. Co branża mówi o samej procedurze

Miesięcznik Szkoła Jazdy jest najpełniejszym źródłem wykładni operacyjnej i to on ustanowił dwie reguły powtarzane potem wszędzie: warunek wpisu w PKK w chwili pobrania profilu oraz obowiązkową pierwszą pomoc dla osób zwolnionych ([szkola-jazdy.pl](https://www.szkola-jazdy.pl/co-z-ta-nieobowiazkowa-teoria/)). Ten sam portal w styczniu 2015 r. przewidywał, że po zniesieniu koncesjonowanej teorii nastąpi "wysyp" materiałów e-learningowych ([szkola-jazdy.pl](https://www.szkola-jazdy.pl/nieobowiazkowa-teoria-czego-sie-spodziewac/)).

Dla kursantów niezwolnionych obowiązuje próg 80 procent zajęć teoretycznych, który analiza Związku Powiatów Polskich z 26 czerwca 2015 r. interpretuje jako tolerancję dla nieobecności, nie furtkę: "Może to być 80% z 30 godzin (...). Wydaje się zatem, że ustawodawca przyjął, że mogą zdarzyć się przypadki, w których kursant nie będzie mógł uczestniczyć w niektórych zajęciach w ramach grupy" ([wartowiedziec.pl](https://wartowiedziec.pl/komunikacja-i-transport/25861-zajcia-teoretyczne-w-osk)).

### 15.4. Sankcje i ryzyka

Ryzyko nie dotyczy zwolnienia z teorii, tylko dokumentowania go niezgodnie ze stanem faktycznym.

**Administracyjne.** Wielokrotne wystawienie zaświadczenia o ukończeniu szkolenia niezgodnie ze stanem faktycznym jest rażącym naruszeniem warunków działalności, skutkującym decyzją o zakazie prowadzenia OSK i skreśleniem z rejestru, a ponowny wpis nie wcześniej niż po 3 latach. Materiał szkoleniowy Związku Powiatów Polskich dla starostw wymienia to wprost jako przesłankę skreślenia ([wartowiedziec.pl, PDF](https://wartowiedziec.pl/attachments/article/4762/WK_osk.pdf)). Starsze orzecznictwo szło dalej: WSA w Bydgoszczy (II SA/Bd 920/09) uznał, że "wystarczające jest stwierdzenie jednorazowego faktu szkolenia niezgodnie z obowiązującym programem szkolenia lub jednorazowego wydania niezgodnego ze stanem faktycznym zaświadczenia o ukończeniu kursu" ([prawodrogowe.pl](https://www.prawodrogowe.pl/informacje/kronika-legislacyjna/niewlasciwie-prowadzona-karta-szkolen-i-zakaz-prowadzenia-osk)), przy czym wyrok zapadł jeszcze na gruncie Prawa o ruchu drogowym, przed ustawą o kierujących pojazdami, która dziś wymaga wielokrotności.

**Karne i aktualne.** Poświadczenie nieprawdy w karcie przeprowadzonych zajęć to art. 271 par. 1 kk, do 5 lat pozbawienia wolności. Prawo Drogowe pisało 27 marca 2026 r.: "Karta przeprowadzonych zajęć to dokument w osk, potwierdzający realizację teorii i praktyki. Na jej podstawie wydawane jest zaświadczenie o ukończeniu szkolenia. Dodajmy, iż także kursanci podpisujący karty z nieprawdziwymi informacja narażają się na konsekwencje" ([prawodrogowe.pl](https://www.prawodrogowe.pl/informacje/kronika-legislacyjna/falszowanie-karty-przeprowadzonych-zajec-do-5-lat-wiezienia)).

**Skutek dla kursanta bywa dotkliwszy niż dla szkoły.** Sprawa OSK w Wiśliczu (lata 2018 do 2024) zakończyła się prawomocnym wyrokiem dla właściciela przy 359 zarzutach, po czym Starostwo Powiatowe w Tarnowie zaczęło odbierać uprawnienia byłym kursantom: "Tych osób na chwilę obecną jest 45, ale sytuacja z tego co wiem jest rozwojowa" ([prawodrogowe.pl, 15 lipca 2026 r.](https://www.prawodrogowe.pl/informacje/przeglad-prasy/jest-tez-ciag-dalszy-falszowania-dokumentacji-kursow)). Mechanizmem jest unieważnienie egzaminu państwowego przez marszałka województwa.

**Branża domaga się ochrony kursanta.** Związek Pracodawców Transport i Logistyka Polska w konsultacjach nowelizacji, 13 sierpnia 2026 r.: "W obecnym stanie prawnym zdarzają się sytuacje, gdy w postępowaniu administracyjnym odbierane jest (często po wielu latach) prawo jazdy, w przypadku gdy doszło do uchybień przepisów ustawy o kierujących pojazdami po stronie ośrodka szkolenia kierowców lub po stronie instruktora prowadzącego szkolenie (bez winy lub bez udziału posiadacza prawa jazdy)" ([prawodrogowe.pl](https://www.prawodrogowe.pl/informacje/news-tygodnia/kursant-nie-powinien-byc-krzywdzony)).

Fundacja Rzecznik Praw Kursanta dopowiada drugą stronę: "Nieprzeprowadzenie egzaminu wewnętrznego praktycznego (i teoretycznego jeżeli jest wymagany) wiązać się będzie z przestępstwem" ([rzecznikprawkursanta.pl](http://rzecznikprawkursanta.pl/?id=64&target=egzaminwewnetrzny)).

### 15.5. Tło nadzorcze

Kontrola NIK z 2023 r. oceniła cały system bez znieczulenia: "W Polsce w zasadzie nie istnieje spójny system szkolenia i egzaminowania przyszłych kierowców. NIK zdiagnozowała problemy na każdym etapie systemu szkolenia: w jakości samych kursów, pracy instruktorów, w działalności WORD-ów oraz pracy egzaminatorów" ([prawodrogowe.pl](https://www.prawodrogowe.pl/informacje/rozmowy/szkolenie-w-2023-r-jest-gorzej-niz-zle-oceniala-nik)). Słabość nadzoru jest kontekstem, w którym nieformalne oferty teorii online funkcjonują bez reakcji organu.

W 2026 r. trwają prace nad projektem nowelizacji (UD402): cyfrowa karta kursanta z rejestracją GPS, likwidacja placu manewrowego na egzaminie kat. B i B1, Centrum Egzaminowania, redukcja bazy pytań oraz 24-miesięczna ważność wyniku teorii od 1 stycznia 2027 r. Wspólne uwagi trzech organizacji branżowych, PFSSK, PIGOSK i OIGOSK, złożone 30 lipca 2026 r., **nie odnoszą się do art. 23a ani do osób ze zdaną wcześniej teorią** ([pfssk.pl](https://www.pfssk.pl/projekt-ustawy-o-kierujacych-pojazdami-nasze-uwagi/)). Kwestia, którą ten raport bada, nie jest przedmiotem sporu legislacyjnego.

### 15.6. Rozjazd między prawem a komunikacją samych WORD-ów

Nawet ośrodki egzaminacyjne mówią różnymi głosami. [WORD Poznań](https://www.word.poznan.pl/egzaminy/zapisy/) opisuje ukończenie szkolenia w OSK jako "opcjonalne" i dodaje: "istnieje możliwość przystąpienia do części teoretycznej egzaminu państwowego na prawo jazdy przed rozpoczęciem szkolenia w OSK, w sytuacji tej po uzyskaniu pozytywnego wyniku egzaminu odbywa się część praktyczną szkolenia w OSK". [DORD we Wrocławiu](https://dord.dolnyslask.pl/wroclaw/oddzial/egzaminy/informacje/) pisze niemal identycznie. [WORD Warszawa](https://www.word.waw.pl/egzaminy/egzamin-na-prawo-jazdy/kategorie-prawa-jazdy/kat-a) zachęca: "Jeśli czujesz się na siłach, do państwowego egzaminu teoretycznego możesz przystąpić bez szkolenia teoretycznego w OSK".

Ale [WORD Kalisz](http://www.word.kalisz.pl/main.php?strona=2.1) każe przedłożyć dokumenty "po odbyciu szkolenia", a [WORD Olsztyn](https://word.olsztyn.pl/jak-zapisac-sie-na-egzamin/) pisze wprost: "Na egzamin możesz zapisać się po ukończeniu kursu na prawo jazdy". To nie jest spór prawny, tylko opis ścieżki typowej, ale w praktyce może skończyć się odmową zapisu na infolinii. Większość sprawdzonych WORD-ów (Radom, Katowice, Bielsko-Biała, Kraków, Nowy Sącz, Łódź, Lublin, Białystok, Rzeszów, Szczecin) **nie ma na stronie żadnej informacji dla osoby, która zdała teorię i nie ukończyła kursu.**

## 16. Głos kursantów (źródła anegdotyczne)

Wszystko w tej sekcji pochodzi z forów i Wykopu, jest niskiej wiarygodności pojedynczo i nie zostało zweryfikowane u drugiej strony. Wartość leży w powtarzalności wzorca, nie w prawdziwości konkretnej historii.

**"I tak musisz u nas zaliczyć teorię" to realne zdanie.** Najlepiej udokumentowany przypadek, [forum.prawojazdy.com.pl, 6 listopada 2016 r.](https://forum.prawojazdy.com.pl/viewtopic.php?t=39576), kursant, który zdał teorię w WORD przed oddaniem PKK i wyjeździł 30 godzin: "po wyjezdzeniu 30h Pan stwierdzil ze i tak musze u nich zaliczyc teorie zanim zaczne praktyczny egzamin (...) Czuje ze chce wyciagnac tylko dodatkowe $$ za egzaminy". Odpowiedź społeczności była jednoznaczna i oparta na art. 23a. Nikt w szkole mu tego nie powiedział, musiał szukać sam.

**Częstszy wariant to odmowa rozpoczęcia jazd.** [Wątek z lutego 2016 r.](https://forum.prawojazdy.com.pl/viewtopic.php?t=38754), użytkownik Apiro chciał kupić samą praktykę: "osk twierdzi ze nie moga ze mna jezdzic do puki nie zdam egzaminu teoretycznego w word". Tu szkoła miała rację merytorycznie, ale kursant usłyszał odmowę sprzedaży, nie wyjaśnienie procedury. To luka komunikacyjna, nie prawna.

**Kursanci mówią o teorii w OSK jednym słowem: fikcja.** Pod znaleziskiem na Wykopie z 3 stycznia 2015 r. użytkownik abiu: "Obowiazek chodzenia na kurs z teorii od lat w wiekszosci OSK byl fikcja" (51 wykopów). W tej samej dyskusji kontrapunkt od Eoghana: "dziwne, bo dwa miesiace temu robilem prawko i z 90% ludzi chodzilo na teorie" (85 wykopów) ([wykop.pl](https://wykop.pl/link/2317420/chcesz-zdawac-na-prawo-jazdy-nie-musisz-chodzic-na-teorie)). Fikcja formalna nie oznacza, że ludzie nie siedzą na sali.

**Egzamin wewnętrzny opisywany jest jako formalność.** [Wątek z 13 października 2016 r.](https://forum.prawojazdy.com.pl/viewtopic.php?t=39511), użytkownik Blacksmith: "U mnie w OSK podczas wykladow ci ktorzy juz konczyli nauke po prostu podchodzili do komputera i rozwiazywali testy. Gdy wykladowca uznal, ze idzie im dobrze to wypisywal im papier ukonczenia szkolenia (...) Te egzaminy wewnetrzne to ogolnie taki pic na wodzie". Ten sam wątek zawiera regułę, którą społeczność powtarza od lat, sformułowaną przez użytkownika jasper1: kto zaczyna od zdania teorii w WORD, nie chodzi na teorię i nie zdaje z niej egzaminu wewnętrznego, kto zaczyna od OSK, egzamin wewnętrzny ma.

**Nawet doświadczeni forumowicze się mylą.** W [wątku z lutego 2016 r.](https://forum.prawojazdy.com.pl/viewtopic.php?t=38792) stały bywalec forum najpierw zakwestionował ścieżkę PKK i egzamin bez kursu, powołując się na art. 23, i wycofał się dopiero po zacytowaniu art. 23a. Jego reakcja: "Uhmm, czyli, dzis PKK, jutro egzamin.. Musze to zrozumiec". Jeśli myli się instruktor na forum branżowym, kursant przy ladzie nie ma szans.

**Jakość teorii sama pcha ludzi do samodzielnej nauki.** Wpis na Wykopie z 15 stycznia 2022 r.: "Hej. Chce zrobic prawo jazdy kategorii B. Bylem w szkole na zajeciach z teorii. Dali mi ksiazke kilkaset stron, przeczytalem ja. Praktycznie nic sie nie nauczylem z tego" ([wykop.pl](https://wykop.pl/wpis/63095689/hej-chce-zrobic-prawo-jazdy-kategorii-b-bylem-w-sz)). W komentarzach polecane są nie szkoły, tylko platformy testowe: zdamyto.com (31,4 procent głosów w ankiecie pod wpisem) i prawo-jazdy-360.pl (27,1 procent). Wcześniejszy wpis, z 3 sierpnia 2013 r., streszcza doświadczenie wykładu w trzech słowach: "Do 14:30 mam tu siedziec ;_____;" ([wykop.pl](https://wykop.pl/wpis/4743359/prawojazdy-wyklady-teoretyczne-to-gorsza-strata-cz)).

**Sami właściciele OSK mówią to samo, tylko z drugiej strony lady.** W [wątku z 31 sierpnia 2014 r.](https://www.forum.prawojazdy.com.pl/viewtopic.php?t=36326) użytkownik JAKUB przewiduje dla nowego systemu formułę "3-ch Z: Zakuc, Zdac, Zapomniec".

**Zastrzeżenie o cezurze czasowej, istotne dla wiarygodności całej sekcji.** Wszystkie konkretne relacje o odmowie pochodzą z lat 2013 do 2022, z koncentracją wokół zmiany przepisów z 1 stycznia 2015 r. Materiał z lat 2023 do 2026 to już prawie wyłącznie content marketingowy szkół i poradników, nie głosy kursantów. **Nie znaleziono ani jednej relacji z lat 2024 do 2026, w której ktoś opisuje odmowę zapisu na samą praktykę.** Może to znaczyć, że praktyka się unormowała, albo że dyskusja przeniosła się na Reddita, TikToka i Facebooka, do których w tym badaniu nie było dostępu. Nie znaleziono też ani jednej relacji kursanta, któremu szkoła zaproponowała realną, wyraźną zniżkę za zdaną teorię: jedyne twarde liczby pochodzą z cenników, nie z relacji.

## 17. Wnioski dla systemu informatycznego dla szkół jazdy

Wymagania wynikające z opisanej wyżej rzeczywistości, bez projektowania bazy danych.

### 17.1. Stany kursanta, które trzeba umieć zapisać

1. **Źródło zaliczenia teorii**: zajęcia w OSK / e-learning w OSK / zwolnienie z art. 23a (zdany egzamin państwowy) / ustawowe zwolnienie z tytułu posiadanej kategorii (B1 do B, A1 do A2, A2 do A, C lub D do B) / zdejmowanie kodu automatycznej skrzyni. To pięć różnych ścieżek, a nie jedna flaga logiczna. Cenniki mylą je nagminnie, patrz 11.12.
2. **Moment zdania teorii względem pobrania PKK**: przed pobraniem profilu / po pobraniu, w trakcie kursu. Ta różnica przesądza w praktyce branżowej o zwolnieniu, mimo braku podstawy w akcie prawnym. System musi umieć oba stany zapisać i pokazać ostrzeżenie, a nie milcząco założyć zwolnienie.
3. **Zwolnienie z teoretycznej części egzaminu wewnętrznego** jako stan odrębny od zwolnienia z zajęć. Wynikają z tego samego przepisu, ale są dwiema różnymi pozycjami w dokumentacji, a szkoły potrafią uznać jedno i zapomnieć o drugim (patrz OSK Kormoran, 11.9).
4. **Kursant przeniesiony z innego OSK**: godziny odbyte gdzie indziej, karta przeprowadzonych zajęć przyjęta z zewnątrz, zwolnienie i pobranie PKK.
5. **Kursant "obcy"** kupujący wyłącznie godziny doszkalające, bez profilu i bez kursu. To jest realny segment i ma własną, wyższą stawkę.
6. **Stany PKK**: wygenerowany, zablokowany przez OSK, zwolniony przez organ, zaktualizowany o dane szkolenia, pobrany przez ośrodek egzaminowania, zaktualizowany o wynik egzaminu, zamknięty po wydaniu dokumentu. Nazwy statusów w interfejsach mogą się różnić, więc nie kodować ich jako słownika wziętego z jednego systemu.

### 17.2. Daty, które muszą istnieć osobno

- data zdania państwowego egzaminu teoretycznego (nie tylko fakt),
- data pobrania PKK przez OSK,
- data rozpoczęcia i zakończenia szkolenia,
- data i wynik teoretycznej oraz praktycznej części egzaminu wewnętrznego, jako dwie osobne pozycje,
- data ważności orzeczenia lekarskiego, bo to ona, a nie wynik teorii, jest realnym ogranicznikiem czasowym,
- **data wygaśnięcia wyniku teorii, dziś zawsze pusta.** Wynik jest obecnie bezterminowy, ale projekt UD402 zakłada 24 miesiące od 1 stycznia 2027 r., z zachowaniem bezterminowości dla wyników wcześniejszych. Pole musi istnieć teraz, żeby nie trzeba było migrować danych pod presją.

### 17.3. Dokumenty i godziny

- **Karta przeprowadzonych zajęć** jako obiekt pierwszej klasy, także w wersji przyjętej z innej szkoły, z zachowaniem oryginału obok nowej karty.
- **Liczba godzin teorii i praktyki raportowana do PKK musi odzwierciedlać stan faktyczny.** Dla kursanta zwolnionego z art. 23a to zero godzin teorii, nie domyślne 30. Wpisanie 30 to poświadczenie nieprawdy, z konsekwencjami opisanymi w 15.4. System nie może mieć wartości domyślnej, która sama wypełni to pole.
- **Cztery godziny pierwszej pomocy jako osobna, zawsze wymagana pozycja**, niezależna od zwolnienia z teorii. To najczęściej pomijany element całej układanki.
- **Próg 80 procent zajęć teoretycznych** dla kursantów niezwolnionych, 100 procent praktyki i pierwszej pomocy dla wszystkich. Dwa różne progi w jednym dokumencie.
- Suma godzin przy przeniesieniu musi liczyć obie szkoły, a nie tylko bieżącą.

### 17.4. Cennik

- **"Bez teorii" musi być osobnym produktem z własną ceną, nie procentowym rabatem od kursu pełnego.** Zebrane różnice mieszczą się w przedziale od minus 1400 zł do plus 1600 zł. Każdy hardkodowany procent będzie fałszywy dla większości ośrodków.
- **Cena zależna od wielu wymiarów jednocześnie**: dzień tygodnia (OSK STACH: 170, 180, 190 zł), pora dnia (Tyrakowscy: 190 i 200 zł), przynależność kursanta (OSK Yahuu: 150 i 220 zł), skrzynia biegów, język instruktora (Małkowska: 140 i 150 zł), oddział (OSK Rajdek: Nysa 3800 zł, Paczków 3900 zł, z dojazdem 4100 zł; OSK Smile: Ostrowiec 3600 zł, Starachowice 3200 zł).
- **Cennik potrzebuje wersjonowania z datą obowiązywania.** W próbie znaleziono co najmniej siedem różnych dat wejścia w życie: [OSK Start Krosno](https://www.start-naukajazdy.pl/cennik-od-15072026) od 15 lipca 2026 r., [ATA Centrum](https://atacentrum.pl/Cennik/) od 1 kwietnia 2026 r., [OSK Dario](https://dario-lublin.pl/ceny-i-promocje) od 15 czerwca 2026 r., [TEST Wilczewski](https://testwilczewski.pl/kurs-na-prawo-jazdy-kategorii-b/) od 10 kwietnia 2026 r., [OSK Belfer](https://oskbelfer.gniezno.pl/oferta/) podwyżka od 1 sierpnia 2026 r., [Prawo Jazdy LIDER](https://www.prawojazdy-bielsko.pl/cennik.html) od września 2026 r., [OSK Rajdek](https://rajdekpaczkow.wixsite.com/rajdek/cennik) od 1 listopada 2026 r. Cennik z jedną aktualną ceną nie obsłuży zapisu przed podwyżką.
- **Reguła "cena z dnia zapisu"** występuje realnie: [WORD Biała Podlaska](https://wordbp.pl/aktualnosci/zmiana-oplat-za-egzaminy-2026/) stosuje ją do opłat państwowych, a [ELKLASA w Nowym Sączu](https://elklasa.pl/cennik) zachowuje starą cenę dla wcześniej zapisanych.
- **Opłaty państwowe zależą od województwa** (teoria 55 do 59 zł, praktyka 222 do 298 zł) i zmieniają się w różnych terminach w każdym regionie. Nie hardkodować jednej krajowej kwoty.
- Modele płatności do obsłużenia: raty 0 procent, rata z dopłatą (OSK Gniewko: plus 100 zł), wpisowe (AS-Rybnik: 400 zł), rabat za jednorazową wpłatę (First Drive: minus 50 zł), płatność po kursie ([ELKLASA](https://elklasa.pl/cennik): "ZA KURS PŁACISZ DOPIERO PO ZAKOŃCZENIU SZKOLENIA"), dofinansowanie UE (ZDZ Zamość).

### 17.5. Nazewnictwo, które trzeba rozdzielić w modelu

Pięć pojęć nazywanych na rynku niemal identycznie, oznaczających zupełnie co innego:

| Termin rynkowy | Co realnie znaczy |
|---|---|
| kurs eksternistyczny / bez teorii / sama praktyka | kurs praktyczny dla osoby ze zdanym egzaminem państwowym (art. 23a) |
| bez teorii / brak teorii przy kategorii wyższej | ustawowe zwolnienie przy podnoszeniu kategorii (B1 do B, A2 do A, BE, CE) |
| szkolenie uzupełniające | jazdy doszkalające dla osoby, która **ukończyła** kurs podstawowy |
| kurs uzupełniający | w ustawie: kurs dla instruktora rozszerzającego uprawnienia, na rynku: dokończenie przerwanego kursu |
| kwalifikacja wstępna uzupełniająca | kierowcy zawodowi, ustawa o transporcie drogowym, inna kategoria uprawnień |

System, który skleja je w jedno pole "typ kursu", będzie generował błędne dokumenty i błędne wpisy do PKK.

### 17.6. Pułapki, których warto unikać

1. **Nie zakładać, że e-learning w cenniku oznacza ustawowe nauczanie na odległość.** W większości przypadków to aplikacja z bazą pytań. Ustawowy e-learning wymaga poświadczenia z art. 31, którego żadna ze 186 szkół nie ujawnia.
2. **Nie walidować numeru PKK sztywną długością.** Źródła podają sprzecznie 11 albo 20 znaków, przepis mówi tylko o unikalnym numerze.
3. **Dopuścić wiele PKK jednej osoby**, po jednym na ścieżkę kategorii. Urzędy opisują to niejednolicie i nie ma jednoznacznego rozstrzygnięcia.
4. **Nie zakładać, że kursant założy PKK zdalnie.** Część urzędów wprost tego wyklucza i wymaga osobistego stawiennictwa, mimo istnienia kanałów e-Doręczeń, ePUAP i portalu info-kierowca.
5. **Zapis na egzamin przeniósł się z info-car.pl na info-kierowca.pl 4 maja 2026 r.**, z obowiązkową cyfrową weryfikacją tożsamości, przy czym część stron WORD nadal linkuje do starego adresu ([WORD Białystok](https://word.bialystok.pl/news/2026/usluga-zapisz-sie-na-egzamin-na-prawo-jazdy-przeniesiona/)). Integracja i instrukcje dla kursanta muszą to uwzględniać.
6. **Nie ma jednego, maszynowo czytelnego źródła czasów oczekiwania na egzamin.** Każdy WORD publikuje je po swojemu, czasem tylko w PDF ([WORD Piła](https://word.pila.pl/egzaminy/liczba-dni-oczekiwania-na-egzamin/)), i wszystkie zastrzegają orientacyjność. Rozpiętość jest duża: [WORD Lublin](https://word.lublin.pl/czas-oczekiwania-na-egzamin) podaje 1 dzień na samą teorię, [WORD Włocławek](https://www.word.wloclawek.pl/info,more,35.html) od 9 do 14 dni, przy 27 dniach na praktykę kat. B.
7. **Wąskim gardłem jest praktyka, nie teoria.** To przesądza, gdzie w produkcie ma być kalendarz i powiadomienia.

---

# Część III. Co z tego wynika dla Drively

Ta część nie powstała z researchu w sieci. To zestawienie ustaleń z części I i II z aktualnym
kodem monorepo, stan na commit `2346ce61` z 14 sierpnia 2026 r.

## 18. Weryfikacja własna, przed przełożeniem na kod

Cała część III wisi na jednym przepisie, którego pierwszy badacz w ogóle nie znalazł, a wychwyciła
go dopiero kontrola adwersaryjna (patrz sekcja 9.2). Dlatego cztery nośne przepisy przeczytałem
osobiście, w tekście jednolitym pobranym z `api.sejm.gov.pl` i przekonwertowanym lokalnie, a nie
przez portal wtórny. Wszystkie cztery brzmią tak, jak podaje raport:

| Przepis | Co mówi | Status weryfikacji |
|---|---|---|
| art. 23a | osoba z pozytywnym wynikiem części teoretycznej egzaminu państwowego „jest zwolniona z odbywania zajęć, o których mowa odpowiednio w art. 23 ust. 2 pkt 1 lub ust. 5 pkt 1, oraz odpowiednio z części teoretycznej egzaminu wewnętrznego" | potwierdzony dosłownie |
| art. 27 ust. 4a | takiej osobie zaświadczenie wydaje się, jeżeli „uczestniczyła we wszystkich przewidzianych w programie zajęciach, o których mowa w art. 23 ust. 2 pkt 2 i 3, i uzyskała pozytywny wynik egzaminu wewnętrznego" | potwierdzony dosłownie |
| art. 50 ust. 2 pkt 5 | zakaz egzaminowania bez zaświadczenia o ukończeniu szkolenia „nie dotyczy części teoretycznej egzaminu państwowego" | potwierdzony dosłownie |
| art. 26 ust. 2 | nauczanie na odległość „jest prowadzone wyłącznie przez ośrodek szkolenia kierowców posiadający poświadczenie potwierdzające spełnianie dodatkowych wymagań" | potwierdzony dosłownie |

Do tego art. 23 ust. 2 rozbija szkolenie na cztery pozycje: pkt 1 teoria, pkt 2 nauka jazdy,
pkt 3 pierwsza pomoc, pkt 4 egzamin wewnętrzny. Art. 23a zdejmuje wyłącznie pkt 1. **Pierwsza
pomoc zostaje w komplecie**, i to jest element, który w tym scenariuszu wypada z pola widzenia
najczęściej.

Sens operacyjny w jednym zdaniu: kursant ze zdanym państwowym egzaminem teoretycznym odbywa
w szkole praktykę i pierwszą pomoc, zdaje wyłącznie praktyczną część egzaminu wewnętrznego,
i na tej podstawie dostaje zaświadczenie o ukończeniu szkolenia. Zero godzin teorii, legalnie,
z mocy ustawy, bez zgody kogokolwiek.

## 19. Rozjazdy między prawem a naszym kodem

### 19.1. Bramka zaświadczenia nie zna art. 27 ust. 4a i blokuje legalnie ukończony kurs

`apps/backend/apps/schools/services/completion_certificates.py:58` implementuje wyłącznie
art. 27 ust. 4, dla wszystkich tak samo:

```python
"internal_exam_passed": (
    requirement_status.internal_theory_exam_passed
    and requirement_status.internal_practical_exam_passed
),
```

Dla kursanta z art. 23a **teoretyczna część egzaminu wewnętrznego nie istnieje**, więc
`internal_theory_exam_passed` nigdy nie stanie się prawdą w sposób zgodny z prawdą. Efekt:
zaświadczenia nie da się wystawić nikomu, kto skorzystał z art. 23a, chyba że szkoła odhaczy
egzamin, którego nie było. Zmuszamy użytkownika do wpisania nieprawdy do dokumentu, który
starosta może kontrolować (konsekwencje opisuje sekcja 15.4 raportu).

Komentarz w kodzie mówi: „a school setting cannot waive a condition the act puts on the
certificate". Zdanie jest słuszne co do zasady i błędne co do faktu, bo tutaj **warunek uchyla
sama ustawa**, nie ustawienie szkoły. Warunek `theory_attendance` przechodzi przypadkiem, bo
`_ratio` traktuje zero wymaganych godzin jako komplet, ale to działa tylko wtedy, gdy szkoła
poprawnie skonfiguruje wariant oferty z `theory_hours = 0`.

Poprawka jest jedną gałęzią: jeżeli kursant ma zwolnienie z art. 23a, sprawdzamy 100 procent
praktyki, 100 procent pierwszej pomocy i praktyczną część egzaminu wewnętrznego, a progu
80 procent teorii nie sprawdzamy w ogóle.

### 19.2. Zwolnienie z art. 23a nie ma gdzie zamieszkać przed zapisem

`apps/backend/apps/schools/services/readiness/exams.py:31` wylicza flagę tak:

```python
requirement_status.theory_passed_in_word = exams.filter(
    kind=CourseExamKind.STATE, type=CourseExamType.THEORY, status=CourseExamStatus.PASSED,
).exists()
```

`CourseExam` jest przypięty do `enrollment`, a egzamin zdany przed zapisem z definicji nie ma
zapisu, do którego mógłby należeć. Scenariusz z tytułu raportu jest więc dziś niereprezentowalny
w chwili, w której ma znaczenie, czyli przy zapisie i wycenie.

Gorzej: obejście przez ręczne odhaczenie pola w formularzu gotowości
(`readiness/manual.py:18`, `CourseReadinessForm.tsx:198`) jest **kasowane po cichu**.
`update_manual_readiness` ustawia flagę, ale każda późniejsza zmiana dowolnego egzaminu tego
kursu wywołuje `sync_readiness_from_exams`, które przelicza pole z wierszy `CourseExam` i zapisuje
`False`. Biuro odhacza teorię przy zapisie, potem dodaje egzamin wewnętrzny praktyczny, i flaga
znika bez śladu w interfejsie.

Najtańsze wyjście nie wymaga nowego modelu: przy zapisie zakładamy wiersz
`CourseExam(kind=STATE, type=THEORY, status=PASSED, scheduled_at=<data zdania>)`.
Flaga staje się stabilna, a przy okazji dostajemy **datę zdania**, której dziś nigdzie nie ma,
a którą raport wymienia jako pierwszą z dat wymaganych osobno (sekcja 17.2). Pole
`theory_points` w tym samym modelu przyjmie wynik punktowy, jeśli kursant go poda.

### 19.3. Zwolnienie jest per kategoria, a my nigdzie tego nie sprawdzamy

Sekcja 4.3 raportu rozstrzyga to jednoznacznie: zdana teoria na kat. B **nie** zwalnia z teorii
na C, D ani A. Katalog par jest zamknięty i wąski. Tymczasem `theory_passed_in_word` to goła
wartość logiczna bez kategorii, a kursant z dwoma kursami (B zamknięty, C aktywny) to sytuacja
całkiem zwyczajna.

Przy rozwiązaniu z 19.2 kategoria bierze się sama, bo `CourseExam` należy do zapisu, a zapis ma
`category`. Warunek dla biura brzmi wtedy: zwolnienie uznajemy tylko wtedy, gdy egzamin
państwowy dotyczył tej samej kategorii co ten kurs.

### 19.4. `theory_mode = NONE` to fakt handlowy, który udaje fakt prawny

`CourseTheoryMode.NONE` („Brak teorii", `models/choices.py:193`) plus wariant oferty
`PRACTICE_ONLY` („Tylko praktyka", `choices.py:207`) opisują **produkt**, nie **status kursanta**.
Nic w modelu nie łączy jednego z drugim, więc szkoła może dziś sprzedać kurs bez teorii komuś,
kto teorii nie zdał, i system nie powie ani słowa. To jest dokładnie ten nielegalny przypadek,
o który branża się spiera (sekcja 15.4), i jedyne miejsce w całej układance, gdzie produkt może
kogoś realnie wpuścić w kłopoty z nadzorem.

Sekcja 17.5 raportu wymienia pięć rynkowych nazw, które znaczą pięć różnych rzeczy. My mamy dwa
pola, oba po stronie handlowej. Minimum to walidacja przy zapisie: wariant bez teorii wymaga
potwierdzonego zwolnienia (art. 23a albo ustawowe z tytułu posiadanej kategorii), inaczej
ostrzeżenie, a nie ciche przyjęcie.

### 19.5. Domyślne godziny nie odpowiadają rozporządzeniu

`theory_required = 30` i `first_aid_required = 6` (`enrollments.py:122` i `:124`) dają razem
36 godzin. W § 9 ust. 1 rozporządzenia kat. B to **26 godzin wykładów plus 4 godziny pierwszej
pomocy, razem 30** (tabela 4.1). Nasze 30 to najwyraźniej cała część teoretyczna, do której
doklejamy jeszcze 6 godzin pierwszej pomocy, czyli liczymy pierwszą pomoc dwa razy i zawyżamy
jej minimum o połowę.

Rzeczywiste wartości biorą się z oferty (`serializers/enrollments/create.py:391`:
`theory_hours` wariantu albo oferty), więc szkoła może to sobie ustawić poprawnie. Ale domyślne
i seedowane wartości ustawiają czyjeś oczekiwania, a przy 16 kategoriach z różnymi minimami
(tabela 4.1) warto mieć te liczby z przepisu, nie z pamięci.

Osobna, dobra wiadomość: rejestr szkolenia raportuje `theory_done`, czyli faktycznie odbyte
godziny (`services/training_register.py:68`), a nie wymagane. Dla kursanta z art. 23a wpisze
zero i to jest zachowanie prawidłowe. Ostrzeżenie z sekcji 17.3 („wpisanie 30 to poświadczenie
nieprawdy") nas nie dotyczy.

## 20. Co mamy dobrze i czego nie ruszać

| Element | Gdzie | Dlaczego to trafna decyzja |
|---|---|---|
| Teoria jako osobna, wyceniana opcja oferty z deltą kwotową | `SchoolCourseTheoryOption.price_delta`, `models/offers.py:140` | Sekcja 17.4: „bez teorii" musi być produktem z własną ceną, nie procentem. Rozrzut na rynku od minus 1400 zł do plus 1600 zł, żaden procent tego nie opisze |
| Godziny teorii brane z wariantu oferty, nie ze stałej | `serializers/enrollments/create.py:391` | Pozwala zejść do zera bez zmiany kodu, a różne kategorie mają różne minima |
| Daty wędrówki profilu PKK jako osobne znaczniki czasu | `pkk_downloaded_at`, `pkk_returned_at`, `enrollments.py:219` | Sekcja 17.2 wymienia datę pobrania PKK jako wymaganą osobno. Mamy też datę zwrotu, czego raport nawet nie postulował |
| Frekwencja liczona z rejestru obecności, z odwrotem do deklaracji | `completion_certificates.py:68` | Próg 80 procent mierzony na zajęciach faktycznie odbytych dla tego kursanta, zgodnie z art. 27 ust. 4 pkt 1 lit. a |
| Godziny przeniesione trzymane osobno od postępu | `record_book_practice_minutes`, `hours_carried_over_at` | Sekcja 17.3: suma przy przeniesieniu musi liczyć obie szkoły. Fundament już stoi, brakuje tylko strony teoretycznej |
| Kopia imienia i daty urodzenia na potrzeby rejestru | `student_name`, `student_birth_date`, `enrollments.py:105` | Rejestr to dokument, którego anonimizacja konta nie może wyczyścić |

Copy w strefie kierowcy odsyła już do `info-kierowca.pl`
(`strefa-kierowcy/lib/panel/waitingCopy.ts:45`), czyli do portalu, który zastąpił `info-car.pl`
4 maja 2026 r. (pułapka 17.6.5). Jedyne wystąpienia starego adresu są w archiwalnych audytach
i nie idą do użytkownika.

## 21. Kolejność prac, gdyby to trafiło do kolejki

Uszeregowane po tym, ile realnego ryzyka zdejmują, nie po wielkości.

1. **Gałąź art. 27 ust. 4a w bramce zaświadczenia** (19.1). Bez tego produkt wymusza wpisanie
   nieprawdy do dokumentu urzędowego. Zakres: jeden warunek w
   `evaluate_completion_eligibility`, jego etykiety i testy.
2. **Zapis faktu zdania teorii przy zapisie na kurs** (19.2 i 19.3), przez wiersz `CourseExam`
   rodzaju `STATE`/`THEORY` z datą. Zdejmuje cichy clobber ręcznej flagi i daje datę zdania.
3. **Walidacja pary wariant bez teorii i status kursanta** (19.4). Chroni szkołę przed
   sprzedaniem nielegalnego kursu.
4. **Poprawienie domyślnych minimów godzinowych** (19.5) i dołożenie tabeli minimów per
   kategoria tam, gdzie dziś stoi liczba 30.
5. **Zwolnienie z teoretycznej części egzaminu wewnętrznego jako stan odrębny** (sekcja 17.1
   punkt 3). Dziś mamy dwie flagi wyniku, brakuje trzeciego stanu „nie dotyczy".

Świadomie pomijam, bo to osobne tematy i nic w tym scenariuszu nie blokują: pełny automat stanów
PKK (17.1.6), wersjonowanie cennika z datą obowiązywania (17.4), karta przeprowadzonych zajęć
przyjęta z innego OSK jako obiekt pierwszej klasy (17.3), obsługa kursanta „obcego" kupującego
same jazdy doszkalające (17.1.5).

## 22. Dwie rzeczy, które trzeba obserwować, a nie wdrażać

- **Projekt UD402** zakłada przywrócenie terminu ważności wyniku teorii od 1 stycznia 2027 r.
  Źródła podają rozbieżnie 12 albo 24 miesiące, źródła urzędowe milczą (sekcja 8.2 i zastrzeżenia
  redakcyjne). Wniosek praktyczny jest odwrotny do intuicyjnego: **nie wdrażać żadnej z tych
  liczb**, ale przewidzieć, że data wygaśnięcia kiedyś przestanie być zawsze pusta.
- **Reguła „wpis o zdanej teorii musi być w PKK w chwili pobrania profilu przez OSK"**
  (sekcja 11.2 i zastrzeżenie 5 do części II) jest najsłabiej udokumentowanym, a jednocześnie
  najbardziej konsekwentnym elementem całego opisu. Pochodzi wyłącznie ze źródeł branżowych.
  Jeżeli okaże się prawdziwa, przesądza o kolejności operacji w biurze i o tym, kiedy wolno
  sprzedać wariant bez teorii. Warto to potwierdzić u praktyka, zanim cokolwiek na tym oprzemy.
