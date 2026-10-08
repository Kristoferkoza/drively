# Drively - dokumentacja projektowa

Jedno drzewo dokumentacji dla monorepo. Cala dokumentacja mieszka tutaj, w
`docs/` - katalogi aplikacji (`apps/web`, `apps/backend`) trzymaja wylacznie kod.

Dokumentacja funkcji opisuje **co uzytkownik moze zrobic** (jednym, wspolnym
plikiem na temat - bez rozbicia na frontend i backend). Dokumentacja dla
programistow opisuje **jak to jest zbudowane** - warstwy, konwencje i wzorce.

Kierunek produktu opisuje [`PRODUCT.md`](../PRODUCT.md), zasady interfejsu
[`DESIGN.md`](../DESIGN.md), a jedyna aktywna kolejka znajduje sie w
[`docs/backlog/zadania.md`](backlog/zadania.md).

## Co gdzie trzymamy

| Rodzaj dokumentu | Miejsce |
|---|---|
| Kierunek produktu i launch gates | [`PRODUCT.md`](../PRODUCT.md) |
| Zasady UX/UI i audytu | [`DESIGN.md`](../DESIGN.md) |
| Kanoniczna kolejka wykonawcza | [`docs/backlog/zadania.md`](backlog/zadania.md) |
| Funkcje produktu (co robi aplikacja) | [`docs/features/`](features/) |
| Dokumentacja dla programistow (architektura, wzorce, testy) | [`docs/development/`](development/) |
| Decyzje architektoniczne (ADR) | [`docs/decisions/`](decisions/) |
| Specyfikacje otwartych wierszy kolejki | [`docs/backlog/`](backlog/README.md) |
| Kierunek na 2026: pilot jednej szkoły | [`docs/backlog/pilot-2026.md`](backlog/pilot-2026.md) |
| Audyty: datowane migawki stanu, ktorych sie nie zmienia | [`docs/audits/`](audits/) |
| System projektowy: tokeny, plan wdrożenia, makiety | [`docs/design/`](design/) |
| Przekrojowe plany techniczne | ten katalog (`docs/`) |

## Funkcje

### Konto uzytkownika

- [Logowanie i rejestracja](features/auth.md) - zakladanie konta, logowanie e-mailem oraz przez Google i Facebook, weryfikacja e-maila i reset hasla.
- [Profil uzytkownika](features/profile.md) - zarzadzanie kontem: dane osobowe, zdjecie, bezpieczenstwo, powiazania ze szkolami i akcje konta.
- [Preferencje profilu](features/profile-preferences.md) - wybor powiadomien (kanaly, rodzaje, marketing) i widocznosc sekcji nauki w panelu.
- [Powiadomienia](features/notifications.md) - jedna skrzynka waznych zdarzen (platnosci, jazdy, Strefa kierowcy) z wyborem kanalow.

### Zapis na kurs

> **Powierzchnie wyłączone do 2027.** Do końca 2026 kurs sprzedaje szkoła poza
> Drively, więc wyszukiwarka, checkout i prowizja nie są częścią produktu.
> Opisy poniżej oznaczone jako wyłączone mówią o kodzie, który istnieje i jest
> zgaszony, a nie o tym, czego dziś używa szkoła. Powód i termin powrotu:
> [`../PRODUCT.md`](../PRODUCT.md) §13.

- [Wyszukiwarka szkol jazdy](features/public-school-search.md) - **wyłączone do 2027.** Znajdowanie i porownywanie szkol, szczegoly oferty, opinie i przejscie do zapisu.
- [Kategorie prawa jazdy](features/license-categories.md) - dostepne kategorie oraz jak wiek, wczesniejsze uprawnienia i dokumenty wplywaja na dostepnosc kursu.
- [Kursy](features/courses.md) - warianty kursu, wybor sposobu realizacji teorii i cykl zycia kursu od zapisu przez dokumenty i jazdy po egzaminy. Zapis prowadzi biuro szkoły, ścieżka zakupowa jest wyłączona do 2027.
- [Uslugi szkoly](features/school-services.md) - dodatkowe uslugi jako dodatki do kursu, z cenami kursanta i saldem godzin. Samodzielne zakupy wyłączone do 2027.
- [Platnosci](features/payments.md) - **wyłączone do 2027.** Jeden checkout na kurs, uslugi i dostep premium; statusy platnosci, faktury i zwroty.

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
- [Finanse szkoly](features/finances.md) - podglad przychodow i platnosci kursantow. Rozliczenia z platforma wyłączone do 2027, bo bez prowizji nie ma czego rozliczać.
- [Ustawienia szkoly](features/school-settings.md) - profil szkoly i dane rejestrowe. Widocznosc w wyszukiwarce wyłączona do 2027.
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
- [Rozbudowa aplikacji mobilnej](development/mobile-buildout.md) - zakres aplikacji (kursanci i kadra, wiele szkół) i współdzielenie kodu web<->RN; reguły i definicja gotowości są w `apps/mobile/CLAUDE.md`.
- [Konwencja jezyka PL/EN](development/language-convention.md) - co jest zawsze po angielsku (identyfikatory, komentarze, testy, bledy API), co po polsku (UI, dane uzytkownika) i wyjatek dla segmentow tras.
- [QA w przeglądarce](development/browser-qa.md) - kiedy Playwright Test, kiedy MCP, jak stawiać środowisko pod weryfikację zmiany.
- [Wrażliwość danych](development/data-sensitivity.md) - klasy wrażliwości jako opis modeli i dwa miejsca, które filtrują kolumny według poziomu.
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
  prowizji, sprzedawca, PSP. Dotyczy 2027, bo w 2026 nie ma prowizji. Mieszka
  przy module finansów, bo tam jest czytany przez
  `scripts/claude/validate-commission-rate.mjs`.

## Plany

- [Plan majorow zaleznosci](major-upgrades.md) - status i warunki bumpow: lucide, recharts i eslint 10 scalone, TS 7 zaparkowany.
- [Granice modulow Nx](nx-module-boundaries.md) - jak wlaczyc egzekwowanie granic przy pierwszej `libs/shared/*`.

## Backlogi

- [Lista zadan](backlog/zadania.md) - jedyna kolejnosc pracy. Kolejnosc w pliku
  jest priorytetem, a zadanie ukonczone znika z pliku razem ze swoim ID w cudzych
  kolumnach `Zalezy od`. Zawiera **jedyna legende** statusow w repozytorium.
- [Kierunek na 2026](backlog/pilot-2026.md) - pilot jednej szkoly, bez
  wyszukiwarki, checkoutu i wydania mobilnego; co i dlaczego odroczono na 2027.
- [Indeks specyfikacji backlogu](backlog/README.md) - mapa plikow pomocniczych;
  nie jest druga kolejka.
- Spojnosc listy pilnuje `node scripts/claude/validate-backlog.mjs`, wpiety w
  preflight jako bramka globalna. Historia zamknietych zadan mieszka w `git log`
  i w numerach pull requestow, wiec repozytorium nie prowadzi archiwum wierszy.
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
