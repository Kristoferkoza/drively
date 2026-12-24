# Decyzje projektowe z 2026 roku

Uzasadnienia, których nie da się odczytać z kodu: czego świadomie nie
zbudowano, jakie ustalenia wiążą model danych i które pułapki kosztowały czas.
Decyzje architektoniczne o większym zasięgu mają własne pliki w tym katalogu.

## 1. Czego świadomie nie zbudowano

Kod nie pokazuje nieobecności, więc bez tej listy każdy brak czyta się jak
przeoczenie.

- **Analityki nie ma w aplikacji mobilnej** (2026-08-06).
  Zostaje na komputerze, tak jak książka ewidencji i rozliczenia. Kafel bez treści byłby gorszy niż brak kafla,
  a pełna analityka na 390 px jest nieczytelna.
- **Komenda korygująca pole źródła nie powstaje** (2026-08-06).
  Narzędzie do przepisywania własnego pomiaru atrybucji ma sens dopiero wtedy,
  gdy realna pomyłka wystąpi i będzie wiadomo, co dokładnie korygować.
- **Sześć metryk ze specyfikacji analityki zostaje niedowiezionych świadomie**
  (2026-08-06). Żadnej nie da się policzyć bez zmiany produktu:
  brak historii zdarzeń, reakcja na opinię nie istnieje w produkcie, brak
  słownika kategorii problemów, powód odwołania jest wolnym tekstem, koszt
  serwisu odroczył sam spec, eksporty unieważnione.
- **Broker zadań** (2026-07-22): Celery i django-q2 odrzucone, bo do zadań cyklicznych
  wystarcza ticker w compose (`run_scheduled_tasks`). Redis służy wyłącznie licznikom
  limitów zapytań.
- **`token_version`** (2026-07-20): niebudowany, redundantny wobec
  bramki `status=active`. Pełne uzasadnienie:
  [ADR](../decisions/2026-07-20-brak-token-version.md).
- **Grupowanie kluczy uprawnień po modułach**:
  powtarzałoby mapowanie, którego właścicielem jest backend.
- **`ForbiddenState` w czterech miejscach** (2026-07-23): panel
  płatności Drively (cichy redirect jest poprawny dla tras administracyjnych),
  teoria (403 to paywall, nie rola), moje-kursy i profil, mobile.
- **Dwa drzewa tras** (2026-07-31): publiczne ISR i zalogowane
  dynamiczne **świadomie nie scalone**, bo jedna trasa płaciłaby rozgałęzieniem
  wszędzie. Duplikacja wygląda na dług.
- **`Intl` i ICU na mobile**: aplikacja świadomie ich unika, bo
  Hermes wozi okrojone ICU. Reguła unijna liczona arytmetycznie.
- **Sufit liczby zapytań w budżetach** (2026-08-04): świadomie
  brak, mierzona jest własność „nie rośnie z danymi". Świadomie skrypt, nie test.
- **Wycofana marka w migracjach** (2026-07-17): celowo zostaje
  w `0024`, `0025` i `0035`, bo przepisanie sfałszowałoby dowód.
- **Reguła blokad etapów Strefy Kierowcy liczy się w webie, nie w backendzie**
  (2026-08-14): to drugie źródło prawdy wobec `readiness`,
  zaplanowane, nie przypadkowe. Przeniesienie do backendu, agent monitorujący
  zmiany przepisów (infrastruktura `DriverZoneEditorialDraftView` i klucz
  ingest już tworzą wpisy `PENDING`, brakuje samego agenta i ekranu
  zatwierdzania szkicu) oraz powiadomienia push o zmianie stanu formalnego
  zostały świadomie poza zakresem przebudowy, bez własnego wiersza w kolejce.
  Widełki czasu w bloku „Czekasz na" to ręcznie pisany słownik czterech
  pozycji z datą weryfikacji, wymaga przeglądu kwartalnego, inaczej
  zestarzeje się cicho.

## 2. Ustalenia, które wiążą kod

| Data       | Ustalenie                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-07-17 | Cały widoczny URL jest polski, ścieżka i parametry zapytania. Kontrakt API zostaje angielski z mapowaniem na granicy `server-only`                                                                                                                                                                                                                                                                                                                                                       |
| 2026-07-17 | Na uuid zostają: kursant (PII w adresie), lekcja, checkout, linki szkoły w wyszukiwarce i nazwy pól `schoolUuid` w API                                                                                                                                                                                                                                                                                                                                                                   |
| 2026-07-16 | Lejek to self-hosted event log, bez zewnętrznej analityki                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 2026-07-20 | Karta dokumentacji wydawana w całości, nie content-scoping per lekcja.                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 2026-07-20 | Karta dokumentacji to bramka na poziomie zapisu: uczysz to pełny agregat, nie uczysz to 403.                                                                                                                                                                                                                                                                                                                                                                                             |
| 2026-07-20 | „Mój kursant" znaczy przypisany **albo** uczony, bo instruktor na zastępstwie ma już kartę                                                                                                                                                                                                                                                                                                                                                                                               |
| 2026-07-21 | Uprawnienia stoją na rolach, nie na 35 checkboxach. Migracja modułu na silnik nie jest refaktorem bez zmiany zachowania, więc każdy moduł to świadoma decyzja, kto zyskuje i traci dostęp                                                                                                                                                                                                                                                                                                |
| 2026-07-21 | `SchoolInstructor` to model martwy, ale pole `instructors` **zostaje w kontrakcie publicznym** jako puste. Zero zmian po stronie klientów                                                                                                                                                                                                                                                                                                                                                |
| 2026-07-22 | Fala 1 RLS obejmuje trzy tabele bez ścieżek międzyszkolnych. Rolę zakłada wyłącznie middleware `/api/`, bo retencja musi czytać globalnie. To świadoma dziura, nie luka                                                                                                                                                                                                                                                                                                                  |
| 2026-07-22 | Rotacja sesji przy zmianie szkoły **odrzucona jako nieadekwatna**, nie pominięta                                                                                                                                                                                                                                                                                                                                                                                                         |
| 2026-07-26 | Progi ważności braków i zależność pojazdu od kategorii to wartości domyślne szkoły, nie prawda uniwersalna                                                                                                                                                                                                                                                                                                                                                                               |
| 2026-07-26 | Zaległość ostrzega i **nigdy nie blokuje**; `blocksScheduling` na stałe `false` jest polityką, nie zaślepką                                                                                                                                                                                                                                                                                                                                                                              |
| 2026-07-26 | Godziny widzi każdy, kto prowadzi jazdy; kwoty tylko `finances:view`                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 2026-07-26 | Zero nowych zależności: Resend przez `urllib` ze stdliba, nie SDK, bo instalacja paczki uruchamia kod trzeciej strony na komputerze, na którym powstaje projekt                                                                                                                                                                                                                                                                                                                          |
| 2026-07-26 | Zaświadczenie ukończenia w układzie roboczym, do podpisu ręcznego, z jawną adnotacją. Wzór dostępny jako skan (WORD Bydgoszcz) jest obrazem w PDF bez OCR na maszynie, więc układ powstaje z wymagań rozporządzenia, nie ze skanu 1:1                                                                                                                                                                                                                                                    |
| 2026-07-26 | Książka ewidencji osób szkolonych bez urzędowego wzoru: pola wzięte wprost z Dz.U. 2016/280 § 6 (imię, nazwisko, data urodzenia, rodzaj szkolenia, numer ewidencyjny instruktora) i § 17 (godziny, data, numer instruktora po zakończeniu lub przerwaniu). Produkt świadomie używa daty urodzenia, nie PESEL-u. Nieużywane wcześniej pole „numer ewidencyjny instruktora" włączone do użycia, dostaje edycję na karcie pracownika                                                        |
| 2026-07-26 | Postęp nauki teorii w aplikacji widoczny na karcie kursanta wyłącznie jako informacja, bez wpływu na gotowość kursanta ani na zaświadczenie                                                                                                                                                                                                                                                                                                                                              |
| 2026-07-29 | **Rozstrzygnięcie prawne:** podpis kursanta na urządzeniu instruktora zostaje, bo § 6 ust. 7 mówi o identyfikatorze i haśle, nie o urządzeniu                                                                                                                                                                                                                                                                                                                                            |
| 2026-07-30 | Oferty weryfikuje Drively ręcznie, nie szkoła. Oferta niezweryfikowana jest widoczna, ale nieporównywalna                                                                                                                                                                                                                                                                                                                                                                                |
| 2026-07-31 | Fallback dla szkoły bez grafiku to „Zapytaj o termin". „Data aktualizacji" to data zmiany po stronie szkoły, nie przeliczenia po naszej                                                                                                                                                                                                                                                                                                                                                  |
| 2026-07-31 | Szkoła widzi wyłącznie swój lejek; retencja 396 dni                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 2026-07-31 | Minimum danych, **bez osobnej zgody na kontakt**, retencja 24 miesiące, potem kasowanie, nie anonimizacja                                                                                                                                                                                                                                                                                                                                                                                |
| 2026-08-01 | Strefa Kierowcy wychodzi spod logowania; każdy etap „Drogi do prawa jazdy" dostaje własny adres, bo to fraza wyszukiwarkowa                                                                                                                                                                                                                                                                                                                                                              |
| 2026-08-01 | Agent redagujący treści prawne działa **poza produktem**: aplikacja nie zyskuje zależności od modelu językowego i nie płaci za tokeny na produkcji                                                                                                                                                                                                                                                                                                                                       |
| 2026-08-11 | Konto rozliczeniowe bez zewnętrznego KYC: szkoła podaje NIP, REGON i rachunek w panelu, konto startuje jako `PENDING`, a człowiek akceptuje je przed pierwszą sprzedażą. Przy kilku szkołach to wystarcza, bo bramka „nie sprzedajesz, dopóki nie sprawdzony" stoi na sprawnym kill switchu                                                                                                                                                                                              |
| 2026-08-11 | Zgoda na dokumenty prawne zapisuje **wersję**, nie tylko znacznik czasu, a zmiana dokumentu prosi o ponowną zgodę przy najbliższym logowaniu. Bez tego zmiana treści regulaminu cicho unieważniłaby każdą dotychczasową zgodę                                                                                                                                                                                                                                                            |
| 2026-08-11 | Mobile otwiera dokumenty prawne **w przeglądarce**. Dlatego nie zna numeru wersji, którą pokazał, a endpoint akceptacji go wymaga: bramka zgód na mobile jest zmianą kontraktu API, nie przeoczeniem                                                                                                                                                                                                                                                                                     |
| 2026-08-11 | Usunięcie konta to anonimizacja **z uwolnieniem adresu e-mail**: dane osobowe zastąpione znacznikami, historia szkolenia zostaje u szkoły bez PII (księga ewidencji), a ta sama osoba może założyć konto od nowa                                                                                                                                                                                                                                                                         |
| 2026-09-05 | Okres przechowywania załączników do dokumentów kursanta (24 miesiące) to **decyzja produktowa przez analogię do § 18**, nie ustalenie prawne: żaden przepis nie nazywa tych skanów, a udawanie podstawy jest gorsze niż jej brak. Dziesięcioletni zegar książki ewidencji odrzucony, bo trzymałby dane osobowe pięć razy dłużej, niż cokolwiek tego wymaga, a RODO każe taki okres uzasadnić. Zapisane przy stałej `ATTACHMENT_RETENTION_MONTHS` i w `docs/features/course-documents.md` |

## 3. Pułapki, które kosztowały czas

- **Obalona teza o retencji**: jednolity soft-delete plus
  anonimizacja jest niezgodny z § 18 Dz.U. 2018 poz. 1885, który wymaga dwóch
  reżimów (karta 24 miesiące i zniszczenie, książka 10 lat). Sam **eksport**
  wskrzeszał zniszczony wpis przez `get_or_create`.
- **Obalona teza o zgodzie RODO**: podstawą jest obowiązek prawny
  i umowa, nie zgoda. Zbieranie zgody byłoby gorsze niż bezużyteczne, bo
  sugerowałoby prawo do jej wycofania.
- **`anon: 100/day` liczy IP serwera Next**: jedna wizyta zjada
  dobowy budżet całej witryny, publiczna lista zwraca 500, a produkcyjny
  `next build` przerywa się na prerenderze **i kasuje poprzedni `.next`**.
- **`SchoolVehicle.save()` nadpisuje `is_active`** wartością `status == ACTIVE`,
  więc filtr po tym polu dawałby licznik aut w serwisie na stałe
  równy zeru.
- **Filtrowane wywołanie menedżera ignoruje prefetch**:
  `offer.variants.filter(...)` odpala zapytanie mimo `prefetch_related`.
- **Zmiana hasła unieważnia token tego telefonu**: aplikacja
  działałaby jeszcze około 15 minut i wyrzuciła użytkownika bez powodu.
- **Ręczne `Content-Type: multipart/form-data` gubi boundary**,
  więc serwer widzi pusty formularz.
- **Backend na prośbę o jazdę dłuższą niż pozostałe godziny zwraca pustą listę
  dni, nie błąd**, więc „instruktor nic nie wystawił" i „nie masz
  tylu godzin" są nie do odróżnienia.
- **Objaw kłamie przy throttlingu**: kilkadziesiąt niepowiązanych
  specyfikacji pada na `page.waitForURL` i wygląda to na masową regresję.
  Diagnoza była błędna dwa razy, zanim okazało się, że to dwa limity naraz.
- **Schemat formularza nie może mieszkać w module `use server`**
  : komponent kliencki dostaje wtedy proxy zamiast schematu,
  a resolver pada na „not a Zod schema". Widać to wyłącznie w przeglądarce,
  jako sekcję, która się nie wczytała: bramki są zielone.
- **Strażniki NativeWind są na kształcie źródła, nie na wyniku**
  : klasa zamienia się w styl dopiero w czasie wykonania, więc
  test odczytujący wysokość sprawdzałby atrapę. Drugi strażnik najpierw usuwa
  komentarze, bo pliki tłumaczące tę pułapkę muszą nazwać klasę po imieniu.
