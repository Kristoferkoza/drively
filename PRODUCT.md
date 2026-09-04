# Drively, kontekst produktu

**Stan:** obowiązujący kierunek produktu

**Ostatnia aktualizacja:** 2026-09-04

**Horyzont:** pilot jednej szkoły do końca 2026 r., marketplace w 2027 r.

**Rynki startowe:** Warszawa główna, Toruń rozpoznawczo

Ten dokument wyjaśnia, dlaczego budujemy Drively i jakie rezultaty mają
pierwszeństwo. Nie zastępuje specyfikacji funkcji. Kolejność realizacji znajduje
się wyłącznie w [`docs/backlog/zadania.md`](docs/backlog/zadania.md).

## 1. Teza produktu

**Do końca 2026 Drively jest systemem operacyjnym jednej szkoły jazdy oraz
kontem jej kursantów.** Kurs kupuje się u szkoły, poza Drively, tak jak dotąd.
Pilot ma odpowiedzieć na pytanie, czy produkt jest w ogóle potrzebny, zanim
powstanie wyszukiwarka, checkout i prowizja. Zakres, bramkę i uzasadnienie
niesie [`docs/backlog/pilot-2026.md`](docs/backlog/pilot-2026.md).

**Celem na 2027 jest marketplace kursów prawa jazdy połączony z systemem
operacyjnym dla szkół.** Teza się nie zmieniła, przesunęła się w czasie:
marketplace wraca po dowodzie z pilota, nie zamiast niego.

Główna obietnica dla kursanta, do końca 2026:

> Przejdź formalności, teorię, jazdy, dokumenty i kontakt ze szkołą w jednym
> koncie, zamiast w papierze, telefonach i SMS-ach.

Od 2027 obietnica dokłada do tego znalezienie i kupno właściwego kursu.

Główna obietnica dla szkoły:

> Prowadź dokumentację i codzienną pracę w jednym miejscu, bez przepisywania
> danych pomiędzy kalendarzem, kartą zajęć i teczką kursanta.

Panel szkoły jest docelowo produktem płatnym, nie darmowym dodatkiem do
prowizji. Bezpłatny jest wyłącznie do końca 2027, w ramach programu
partnerskiego.

## 2. Model biznesowy

**Do końca 2026 Drively nie ma przychodu.** Panel jest bezpłatny, kurs kupuje
się u szkoły poza Drively, więc nie ma ani prowizji, ani abonamentu. Właściciel
nie prowadzi w tym czasie zarejestrowanej działalności i jest to decyzja
świadoma, opisana w [`docs/backlog/pilot-2026.md`](docs/backlog/pilot-2026.md).

Docelowo przychód stoi na dwóch nogach i **obie działają równocześnie, żadna
nie zastępuje drugiej**:

1. **Abonament szkoły, około 100 zł miesięcznie.** Szkoły z programu
   partnerskiego mają panel za darmo do końca 2027, z trzymiesięcznym
   wyprzedzeniem przed pierwszą fakturą. **Opłata obowiązuje także po
   uruchomieniu wyszukiwarki** (decyzja właściciela z 2026-09-04): marketplace
   dokłada drugie źródło przychodu, a nie zwalnia szkoły z abonamentu. Panel
   jest osobnym produktem, za który szkoła płaci niezależnie od tego, ilu
   kursantów przyszło z Drively.
2. **Prowizja od kursu kupionego przez Drively, od 2027.** Stawką jest
   prowizja 5% pełnej ceny kursu. Baza prowizji to cena oferty i nie zmienia
   jej żaden sposób zapłaty. Kursant wybiera między płatnością całości a
   harmonogramem rat powiązanym z postępem nauki, z progami konfigurowanymi
   przez szkołę; prowizja nadal liczy się od pełnej ceny, a nie od pierwszej
   raty.

Pozostałe ustalenia, wszystkie dotyczące stanu docelowego:

3. Przychód uzupełniający: czasowy dostęp do nauki teorii.
4. Drively nie buduje drugiego marketplace'u płatnych materiałów, autorów ani
   ofert pracy.
5. Sprzedawcą kursu jest szkoła; Drively świadczy usługę pośrednictwa i
   fakturuje szkole prowizję. Środki należne szkole rozdziela u źródła
   licencjonowany operator płatności (produkt marketplace z KYC sprzedawcy po
   stronie operatora). Drively nie przechowuje środków szkoły na własnym
   rachunku.
6. Konstrukcję prowizji (baza, zaliczka vs raty, sprzedawca, faktury, zwroty,
   chargebacki, wypłaty, TTL) rozstrzyga
   [`docs/backlog/finanse/adr-2026-07-21-model-prowizji.md`](docs/backlog/finanse/adr-2026-07-21-model-prowizji.md).

## 3. Grupy użytkowników i ich główne zadania

| Użytkownik | Najważniejsze zadanie | Sukces użytkownika |
|---|---|---|
| Kursant | Wiedzieć, co zrobić teraz | Ma jedną kolejkę działań: PKK, dokumenty, jazda, teoria, egzamin |
| Instruktor | Obsłużyć dzień pracy na telefonie | Widzi grafik, domyka lekcję, dokumentację i podpis bez użycia komputera |
| Sekretariat | Reagować na wyjątki | Ma jedną skrzynkę spraw, szybkie akcje i kompletne dane kursanta |
| Właściciel OSK | Kontrolować kondycję szkoły | Widzi kilka wiarygodnych KPI i może wyeksportować dane |
| Zespół Drively | Utrzymać szkołę przy pracy | Potrafi rozwiązać problem szkoły, błąd dokumentacji i incydent |

Persony kupującego wracają razem z marketplace'em, patrz §13.

## 4. Oficjalny cykl kursanta jako szkielet produktu

Drively prowadzi użytkownika przez następujące etapy:

1. badanie, dokumenty i uzyskanie PKK;
2. wybór pełnego kursu albo kursu praktycznego po samodzielnej teorii;
3. zapis na kurs i potwierdzenie zapisu;
4. przekazanie formalności do OSK;
5. teoria, praktyka, rozliczenia i kontakt;
6. egzaminy wewnętrzne i państwowe;
7. zakończenie kursu i dokumentacja.

Do końca 2026 sprzedaż odbywa się poza Drively, a kursant trafia do systemu
importem z linii poleceń. **Trasy zapisu w panelu jeszcze nie ma**, buduje ją
`PANEL-01` i jest to wiersz blokujący pilota. Porównanie ofert i zakup online
dochodzą przed krokiem 3 dopiero w 2027, patrz §13.

Nie udajemy integracji z rejestrem PKK ani WORD, jeśli jej nie ma. Pokazujemy
status nadany w Drively, źródło informacji, datę aktualizacji i link urzędowy.

## 5. Zasady priorytetyzacji

Każde zadanie powinno odpowiadać przynajmniej na jedno pytanie:

1. Czy przybliża szkołę do porzucenia papieru i drugiego systemu?
2. Czy pozwala kursantowi i szkole bezpiecznie doprowadzić kurs do końca?
3. Czy zmniejsza ryzyko prawne, bezpieczeństwa lub operacyjne?
4. Czy jest konieczne, aby pokazać pierwszej szkole spójny, pozbawiony martwych
   końców produkt?

Jeśli odpowiedź na wszystkie pytania brzmi „nie”, zadanie nie jest częścią
zakresu pilota.

## 6. Etapy produktu

### Etap 0, pilot jednej szkoły, do końca 2026

Etap obowiązujący dziś i poprzedzający wszystkie poniższe. Jedna warszawska
szkoła prowadzi w Drively dokumentację pełnego naboru, bez wyszukiwarki, bez
checkoutu i bez prowizji, i nie prowadzi przy tym papieru równolegle. Cztery
warunki bramki niesie
[`docs/backlog/pilot-2026.md`](docs/backlog/pilot-2026.md) §2.

Etapy A do D opisują drogę do marketplace'u i zaczynają się po zaliczonej
bramce pilota, czyli najwcześniej w 2027.

### Etap A, demo-ready przed rozmowami z pierwszymi partnerami

Najpierw rozwijamy aplikację wewnętrznie na bogatych, jawnie syntetycznych
danych. Do bramki demo-ready muszą działać:

- bezpieczny seed real-only/demo i duży scenariusz szkoły;
- spójny panel szkoły: kalendarz, kursant, skrzynka operacyjna, dokumentacja,
  podstawowe finanse, analityka i eksport;
- karta przeprowadzonych zajęć zgodna z potwierdzonym wzorem;
- mobilna ścieżka kursanta: „Co teraz?”, formalności, dokumenty, płatności,
  jazdy i booking;
- mobilna ścieżka instruktora: szczegół lekcji, status, dokumentacja i podpis;
- publiczne discovery, profil oferty i pełny checkout w sandboxie;
- przejście UI/a11y dla kluczowych ścieżek, w tym poprawiony kalendarz;
- Strefa Kierowcy domknięta do stanu prezentowalnego w zakresie przewodników
  i aktualności (rozstrzygnięcie A2 z 2026-08-01 zastąpiło wcześniejsze
  „ukryć" przez „domknąć"); pozostałe moduły niegotowe do prezentacji
  pozostają ukryte.

Spełnienie tej bramki oznacza, że Drively ma co pokazać. Nie oznacza jeszcze
gotowości do przyjmowania prawdziwych pieniędzy.

### Etap B, zamknięci partnerzy projektowi

Po demo-ready pokazujemy produkt małej grupie szkół i instruktorów, zbieramy ich
realne dokumenty i weryfikujemy workflow. Partnerzy nie są publicznym startem.
Zmiany po ich uwagach mają pierwszeństwo przed funkcjami P2.

### Etap C, pilot transakcyjny

Włączamy realnego PSP, onboarding/KYC sprzedawcy, zwroty, reconciliation,
monitoring i ograniczoną liczbę prawdziwych ofert. Każda szkoła i cena są
zweryfikowane.

### Etap D, premiera Warszawa i Toruń

Publiczny start następuje dopiero po spełnieniu kryteriów go/no-go zapisanych w
kanonicznym backlogu. Miasta mogą wystartować osobno.

## 7. Mobile parity

Pełna funkcjonalność mobilna pozostaje celem docelowym, ale nie oznacza kopiowania
każdej trasy webowej jeden do jednego.

Przed premierą wymagamy **parytetu rezultatu** dla częstych czynności kursanta i
instruktora. Rzadkie, złożone operacje właściciela i sekretariatu mogą pozostać w
dopracowanym responsywnym panelu webowym. Każda decyzja o odroczeniu ma być
widoczna w backlogu, a nie ukryta w implementacji.

**W 2026 parytet rezultatu realizuje responsywny panel webowy, nie aplikacja.**
Wydania mobilnego w tym roku nie ma: instruktor, biuro i kursant pracują na
panelu, a publikacja do sklepów jest pierwszą pracą 2027. Cel docelowy bez
zmian.

## 8. Teoria

Teoria jest produktem uzupełniającym, nie głównym kierunkiem inwestycji. Przed
rozbudową SRS ważniejsze są:

- aktualny, wersjonowany katalog pytań;
- wyjaśnienia i praca nad błędami;
- bezpieczny tryb offline;
- szybka dezaktywacja wycofanego pytania;
- potwierdzone prawo do komercyjnego wykorzystania tekstów i multimediów;
- połączenie postępu teorii z kursem i feedem „Co teraz?”.

## 9. Zakres celowo odroczony

Do czasu potwierdzenia głównego marketplace'u nie rozwijamy:

- ofert pracy i produktów dla firm transportowych;
- profili autorów i firm w Strefie Kierowcy;
- płatnych materiałów, wypłat dla autorów i osobnej biblioteki Premium;
- crowdsourcingu tras i trudnych miejsc egzaminacyjnych;
- zaawansowanych predykcji, AI i rekomendacji bez danych z pilota;
- kosztów TCO floty i zaawansowanego planowania pojemności;
- rozbudowanych raportów cyklicznych ponad MVP analityki.

Kod może pozostać za flagą. Nie należy wykonywać ryzykownego usuwania modeli i
migracji tylko po to, aby uprościć nawigację.

**Korekta 2026-08-01 (decyzja właściciela, [`docs/backlog/decyzje-2026-08-01-po-audycie.md`](docs/backlog/decyzje-2026-08-01-po-audycie.md)).**
Strefa Kierowcy **wychodzi z tej listy** i jest rozwijana jako przewaga nad
konkurencją, w ustalonej kolejności: instrukcje krok po kroku dla każdego etapu
drogi do prawa jazdy, potem aktualności prawne, a oferty pracy i płatne materiały
dopiero, jeśli starczy czasu. Odroczone pozostają wyłącznie te dwa ostatnie
elementy oraz profile autorów i crowdsourcing tras.

**Korekta 2026-08-10.** Tablica ogłoszeń o pracę i przyjmowanie treści od
użytkowników zostały usunięte z kodu, nie odłożone: obie funkcje istniały w
całości, a żadna nie miała trafić na premierę, więc utrzymywanie ich za flagą
kosztowało przegląd bez korzyści. Kolejka moderacji została, bo jest jedyną
drogą publikacji aktualności prawnych ze szkiców automatu. Zakres finalnej
Strefy Kierowcy zamknęły wiersze `L26-DZ-*` kolejki.

**Korekta 2026-09-02 (QA-FIN-005, decyzja właściciela 2026-08-26).** Ścieżka
płatności za materiały edukacyjne w Strefie Kierowcy została usunięta z kodu,
nie odłożona: stawka prowizji 10% nie miała drugiego miejsca w żadnym
kanonicznym dokumencie i nie była chroniona żadnym strażnikiem. Materiał,
autor, moderacja i kategorie zostają - znika wyłącznie atrybut ceny/płatności.
Posty, które w seedzie miały status PAID/FREEMIUM, zostają opublikowane jako
darmowe, nie znikają.

**Non-goal (2026-08-01):** Drively nie jest i nie będzie sprzedawane jako
instalacja u klienta. Model prowizyjny i marketplace nie mają sensu w wariancie
on-premise, więc nie jest to kwestia kosztu, tylko sprzeczność z tezą produktu.
Zapisane, bo temat wracał, a nigdzie nie było odpowiedzi.

Abonament z §2 tego nie zmienia: szkoła płaci za działającą usługę, którą
prowadzimy, a nie za kopię oprogramowania na własnym serwerze. Argument
prowizyjny przestał być jedynym powodem, decyzja została ta sama.

## 10. Miary sukcesu

**North Star do końca 2026:** szkoła prowadzi w Drively pełny nabór i nie
prowadzi przy tym papieru ani drugiego systemu. Jedna szkoła, przez sześć
tygodni. Nie ma tu liczby do maksymalizowania, jest warunek do spełnienia,
bo przy jednej szkole każdy wskaźnik ilościowy opisywałby szum.

Wskaźniki prowadzące:

- kursanci z wykonanym następnym krokiem;
- kompletność dokumentacji oraz liczba spraw wymagających reakcji;
- aktywacja i retencja szkoły po 7 i 30 dniach;
- odsetek kart zajęć domkniętych w Drively, a nie na papierze;
- liczba odbytych rozmów rozpoznawczych z zapisaną odpowiedzią.

Wskaźniki zakupowe wracają razem z marketplace'em, patrz §13.

## 11. Nienegocjowalne ograniczenia

- Backend egzekwuje uprawnienia; ukrycie przycisku nie jest zabezpieczeniem.
- Dane jednej szkoły nie mogą przeciekać do innej szkoły.
- Redirect z PSP nie potwierdza sukcesu bez zweryfikowanego webhooka/statusu.
- Dane syntetyczne nie mogą wyglądać jak prawdziwe dane realnej firmy.
- Pytanie offline musi mieć wersję, źródło i możliwość dezaktywacji.
- Dokument oznaczony jako kompletny musi przejść walidację wymaganych pól.
- Każda funkcja obsługuje loading, empty, error i data oraz dostępność.
- Krytyczny przepływ ma monitoring i sposób ręcznego odzyskania po błędzie.

## 12. Źródła prawdy

1. `PRODUCT.md`: kierunek i decyzje produktowe.
2. `DESIGN.md`: zasady doświadczenia i interfejsu.
3. `docs/backlog/zadania.md`: jedyna kolejka wykonawcza.
4. `docs/features/*`: wdrożone zachowanie użytkowe.
5. Backend, uprawnienia i kontrakty API, reguły domenowe i transport.
6. Szczegółowe pliki `docs/backlog/*`: specyfikacje pomocnicze, nie osobne
   źródła kolejności.

Gdy dokumenty są sprzeczne, agent zatrzymuje implementację, wskazuje konflikt i
aktualizuje źródło prawdy w tym samym PR-ze co zatwierdzona decyzja.

## 13. Zakres 2027, po zaliczonej bramce pilota

Wszystko poniżej jest celem, nie stanem obecnym. Żaden wiersz kolejki na 2026
tego nie dotyczy, a powody odroczenia niesie
[`docs/backlog/pilot-2026.md`](docs/backlog/pilot-2026.md) §5.

**Marketplace:** publiczna wyszukiwarka szkół, profil oferty, checkout,
płatności online i prowizja. Kurs staje się kupowalny w Drively, a nie tylko
u szkoły.

**Persony, które wtedy wracają:**

| Użytkownik | Najważniejsze zadanie | Sukces użytkownika |
|---|---|---|
| Osoba szukająca kursu | Wybrać wiarygodną ofertę w swojej lokalizacji | Rozumie cenę, zakres, termin, szkołę i może rozpocząć zakup |
| Kupujący | Bezpiecznie opłacić kurs | Zna sprzedawcę, warunki i prawdziwy status płatności |

**Miary, które wtedy wracają:** liczba opłaconych kursów miesięcznie jako North
Star, zweryfikowane kupowalne oferty na miasto, szkoły z aktywnym kontem
sprzedawcy, przejście od wyniku wyszukiwania przez profil i ofertę do
opłacenia, wskaźnik zwrotów i chargebacków oraz czas od zakupu do pierwszej
jazdy.

**Wydanie mobilne:** publikacja aplikacji do sklepów jest pierwszą pracą 2027.

Razem z marketplace'em wracają obowiązki platformy handlowej, których dziś nie
mamy. Wylicza je [`docs/backlog/pilot-2026.md`](docs/backlog/pilot-2026.md) §1
i §5, i to jest jedno miejsce, w którym mają być wyliczone.
