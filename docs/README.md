# Drively - dokumentacja projektowa

Jedno drzewo dokumentacji dla monorepo. Cala dokumentacja mieszka tutaj, w
`docs/` - katalogi aplikacji (`apps/web`, `apps/backend`) trzymaja wylacznie kod.

Dokumentacja funkcji opisuje **co uzytkownik moze zrobic** (jednym, wspolnym
plikiem na temat - bez rozbicia na frontend i backend). Dokumentacja dla
programistow opisuje **jak to jest zbudowane** - warstwy, konwencje i wzorce.

Kierunek produktu opisuje [`PRODUCT.md`](../PRODUCT.md), zasady interfejsu
[`DESIGN.md`](../DESIGN.md), a jedyna aktywna kolejka znajduje sie w
[`docs/backlog/launch-2026.md`](backlog/launch-2026.md).

## Co gdzie trzymamy

| Rodzaj dokumentu | Miejsce |
|---|---|
| Kierunek produktu i launch gates | [`PRODUCT.md`](../PRODUCT.md) |
| Zasady UX/UI i audytu | [`DESIGN.md`](../DESIGN.md) |
| Kanoniczna kolejka wykonawcza | [`docs/backlog/launch-2026.md`](backlog/launch-2026.md) |
| Funkcje produktu (co robi aplikacja) | [`docs/features/`](features/) |
| Dokumentacja dla programistow (architektura, wzorce, testy) | [`docs/development/`](development/) |
| Decyzje architektoniczne (ADR) | [`docs/decisions/`](decisions/) |
| Specyfikacje otwartych wierszy kolejki | [`docs/backlog/`](backlog/README.md) |
| QA eksploracyjne: metoda, pokrycie, znaleziska | [`docs/qa/`](qa/README.md) |
| Audyty: datowane migawki stanu, ktorych sie nie zmienia | [`docs/audits/`](audits/) |
| System projektowy: tokeny, plan wdrożenia, makiety | [`docs/design/`](design/) |
| Przekrojowe plany techniczne | ten katalog (`docs/`) |

## Funkcje

### Konto uzytkownika

- [Logowanie i rejestracja](features/auth.md) - zakladanie konta, logowanie e-mailem oraz przez Google i Facebook, weryfikacja e-maila i reset hasla.
- [Profil uzytkownika](features/profile.md) - zarzadzanie kontem: dane osobowe, zdjecie, bezpieczenstwo, powiazania ze szkolami i akcje konta.
- [Preferencje profilu](features/profile-preferences.md) - wybor powiadomien (kanaly, rodzaje, marketing) i widocznosc sekcji nauki w panelu.
- [Powiadomienia](features/notifications.md) - jedna skrzynka waznych zdarzen (platnosci, jazdy, Strefa kierowcy) z wyborem kanalow.

### Wyszukiwanie i zapis na kurs

- [Wyszukiwarka szkol jazdy](features/public-school-search.md) - znajdowanie i porownywanie szkol, szczegoly oferty, opinie i przejscie do zapisu.
- [Kategorie prawa jazdy](features/license-categories.md) - dostepne kategorie oraz jak wiek, wczesniejsze uprawnienia i dokumenty wplywaja na dostepnosc kursu.
- [Kursy](features/courses.md) - warianty kursu, wybor sposobu realizacji teorii i cykl zycia kursu od zapisu przez dokumenty i jazdy po egzaminy.
- [Uslugi szkoly](features/school-services.md) - dodatkowe uslugi jako dodatki do kursu i samodzielne zakupy, z cenami kursanta i saldem godzin.
- [Platnosci](features/payments.md) - jeden checkout na kurs, uslugi i dostep premium; statusy platnosci, faktury i zwroty.

### Nauka

- [Nauka teorii](features/theory.md) - nauka wg kategorii, egzaminy probne na czas, szybkie powtorki, praca nad bledami i postep.
- [Strefa kierowcy](features/driver-zone.md) - materialy, aktualnosci prawne, droga do prawa jazdy i narzedzia dla kierowcy.

### Panel szkoly

- [Kursanci szkoly](features/school-students.md) - lista z filtrami, kolejki do instruktora, karta kursanta z postepem, formalnosciami i saldem godzin.
- [Pracownicy szkoly](features/school-staff.md) - przegladanie zespolu, szczegoly instruktorow, dolaczanie przez kod i uprawnienia osob.
- [Lekcje jazdy](features/school-lessons.md) - umawianie, prowadzenie i dokumentowanie jazd oraz kalendarz i rozliczenia.
- [Dostepnosc i wolne terminy jazd](features/availability.md) - grafik szkoly i instruktorow oraz jak przeklada sie na wolne terminy jazd.
- [Dokumenty kursanta](features/course-documents.md) - lista wymaganych dokumentow (PKK, badania, zgody) i ich weryfikacja przez szkole.
- [Egzaminy](features/exams.md) - egzaminy wewnetrzne i WORD zwiazane z kursem, ich statusy i wplyw na gotowosc kursanta.
- [Pojazdy](features/vehicles.md) - flota pojazdow uzywanych na jazdach: dodawanie aut i zarzadzanie statusami.
- [Finanse szkoly](features/finances.md) - podglad przychodow, platnosci kursantow i rozliczen z platforma.
- [Ustawienia szkoly](features/school-settings.md) - profil szkoly, dane rejestrowe i widocznosc w wyszukiwarce.
- [Opinie o szkolach](features/reviews.md) - wystawianie i moderowanie opinii oraz statystyka zdawalnosci WORD.
- [Operacje szkoły](features/school-operations.md) - skrzynka spraw, szybkie akcje i zadania biura.
- [Teoria w szkole](features/school-theory.md) - zajęcia grupowe, obecności i postęp teoretyczny kursantów.
- [Zapytania do szkoły](features/school-leads.md) - zgłoszenia od kandydatów, ich statusy i obsługa przez szkołę.
- [Zgłoszenia problemów](features/support-reports.md) - skrzynka zgłoszeń od użytkowników weba i aplikacji mobilnej.

### Pozyskiwanie i mobile

- [Zapytania kursantów](features/student-leads.md) - lejek od zainteresowania do zapisu, źródła i retencja.
- [Nawigacja mobilna](features/mobile-navigation.md) - układ zakładek aplikacji mobilnej i przypisanie ich do ról.

## Dla programistow

- [Architektura](development/architecture.md) - warstwy backendu (api, selektory, serwisy, serializery) i konwencje frontendu (moduly, panel szkoly, nawigacja).
- [API](development/api.md) - konwencje kontraktu API i integracja frontendu (warstwa api.ts, Zod, server actions).
- [Wzorce frontendu](development/frontend-patterns.md) - wspoldzielone wzorce: formularze i akcje, DatePicker/TimeInput, StaticTable, renderowanie warunkowe.
- [Testy](development/testing.md) - jak uruchamiac i pisac testy frontendu i backendu.
- [Srodowisko](development/environment.md) - konfiguracja backendu przez zmienne srodowiskowe i Podman Compose.
- [Uprawnienia](development/permissions.md) - system uprawnien panelu szkoly (grupy uprawnien, helpery na backendzie i froncie).
- [Import pytan teorii](development/theory-question-import.md) - import oficjalnego katalogu pytan z XLSX przez komende zarzadzajaca.
- [Data dictionary metryk analityki](development/analytics-metrics-data-dictionary.md) - formula, zrodla danych, filtry i testy referencyjne dla istniejacych metryk: przychod miesieczny, podzial przychodu po kategoriach, rozklad ocen, zdawalnosc.
- [Rozbudowa aplikacji mobilnej](development/mobile-buildout.md) - playbook PR-po-PR: design system z weba, wspoldzielenie kodu web<->RN, reguly workflow i roadmapa ekranow.
- [Konwencja jezyka PL/EN](development/language-convention.md) - co jest zawsze po angielsku (identyfikatory, komentarze, testy, bledy API), co po polsku (UI, dane uzytkownika) i wyjatek dla segmentow tras.
- [QA w przeglądarce](development/browser-qa.md) - kiedy Playwright Test, kiedy MCP, jak stawiać środowisko pod weryfikację zmiany.
- [Wrażliwość danych](development/data-sensitivity.md) - klasy wrażliwości modeli i co z nich wynika dla odczytu.
- [Dostarczanie poczty](development/email-delivery.md) - wybór dostawcy, konfiguracja, statusy dostarczeń i polityka ponowień.
- [Budżety wydajności](development/performance-budgets.md) - trzy budżety p95, sposób pomiaru i dlaczego to skrypt, a nie test.
- [Claude Code w tym projekcie](development/claude-code.md) - jak agent jest tu skonfigurowany.
- [Narzędzia zewnętrzne](development/claude-code-third-party.md) - rejestr przyjętych i odrzuconych integracji z datami decyzji.

## Decyzje architektoniczne (ADR)

- [Toolchain Playwright](decisions/2026-07-15-playwright-toolchain.md) - wybór
  narzędzia i granice użycia MCP vs Playwright Test.
- [Kierunek wizualny](decisions/2026-07-22-kierunek-wizualny.md) - tożsamość
  „Tablicy". Częściowo nadpisany decyzją z 2026-07-27, obowiązuje `DESIGN.md` §5.
- [Model prowizji](backlog/finanse/adr-2026-07-21-model-prowizji.md) - baza
  prowizji, sprzedawca, PSP. Mieszka przy module finansów, bo tam jest
  czytany przez `scripts/claude/validate-commission-rate.mjs`.

## Plany

- [Plan majorow zaleznosci](major-upgrades.md) - status i warunki bumpow: lucide, recharts i eslint 10 scalone, TS 7 zaparkowany.
- [Granice modulow Nx](nx-module-boundaries.md) - jak wlaczyc egzekwowanie granic przy pierwszej `libs/shared/*`.

## Backlogi

- [Kanoniczny backlog premiery 2026](backlog/launch-2026.md) - jedyna kolejnosc
  pracy, bramki demo/pilota, kryteria i odroczenia. Zawiera **jedyna legende**
  statusow i priorytetow w repozytorium.
- [Indeks specyfikacji backlogu](backlog/README.md) - mapa modulow i refactorow;
  nie jest druga kolejka.
- Struktura: **modul** to podfolder z jednym plikiem na kanoniczne ID nazwanym
  tym ID (`backlog/operacje/ops-01-*.md`); **refactor** to plik plasko z sekcja
  `## [ID]` na zadanie (`backlog/refactor-abac.md`). Kolumna `Spec` w kolejce
  podaje dokladna sciezke.
- Spojnosc kolejki pilnuje `node scripts/claude/validate-backlog.mjs`, wpiety w
  preflight jako bramka globalna.
- Czy klasa `✅` jest prawdziwa, sprawdza `node scripts/claude/verify-evidence.mjs`:
  dla każdego zamkniętego wiersza numer PR-a z łańcucha dowodowego musi być
  zmergowany i musi leżeć na `main` (wprost albo przez stos). Potrzebuje `gh`
  i sieci, więc nie jest bramką preflightu, tylko audytem na żądanie.
- Profile realnych szkol (dane zrodlowe seeda) zyja w kodzie seeda,
  `apps/backend/apps/common/demo_seed/school_profiles/`, razem ze zrodlem i data
  weryfikacji kazdego profilu.
- Archiwum backlogu **nie istnieje jako katalog**; sladem po usunietym pliku jest
  historia gita (`git show <sha>:<sciezka>`, SHA podane w `backlog/README.md`).
- Specyfikacja zuzyta przez zamkniety wiersz jest usuwana razem z zamknieciem
  porzadkow, a kolumna `Spec` takiego wiersza brzmi `—`. Plan sprzed wdrozenia
  nie jest opisem produktu; opis produktu jest w `features/` i `development/`.

## Konwencje

- Pliki funkcji: polski z pełną diakrytyką. Opisują działanie, nie implementację.
- Pliki dla programistów: techniczne, po angielsku.
- Nazwy plików: ASCII, kebab-case. Dokumenty datowane (plany, audyty) prefiksuj
  `YYYY-MM-DD-`.
- W treści zwykły `-` zamiast długich myślników (em / en dash).
