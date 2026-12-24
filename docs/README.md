# Drively - dokumentacja projektowa

Jedno drzewo dokumentacji dla monorepo. Cała dokumentacja mieszka tutaj, w
`docs/` - katalogi aplikacji (`apps/web`, `apps/backend`) trzymają wyłącznie kod.

Dokumentacja funkcji opisuje **co użytkownik może zrobić** (jednym, wspólnym
plikiem na temat - bez rozbicia na frontend i backend). Dokumentacja dla
programistów opisuje **jak to jest zbudowane** - warstwy, konwencje i wzorce.

Projekt jest zakończony. Co robi i dla kogo powstał, mówi [`PRODUCT.md`](../PRODUCT.md),
zasady interfejsu [`DESIGN.md`](../DESIGN.md), a to, czego brakuje do wersji
produkcyjnej, [`docs/ograniczenia.md`](ograniczenia.md).

## Co gdzie trzymamy

| Rodzaj dokumentu                                            | Miejsce                                                           |
| ----------------------------------------------------------- | ----------------------------------------------------------------- |
| Kontekst produktu                                           | [`PRODUCT.md`](../PRODUCT.md)                                     |
| Zasady UX/UI i audytu                                       | [`DESIGN.md`](../DESIGN.md)                                       |
| Kanoniczna kolejka wykonawcza                               | [`docs/backlog/zadania.md`](backlog/zadania.md)                   |
| Funkcje produktu (co robi aplikacja)                        | [`docs/features/`](features/)                                     |
| Dokumentacja dla programistów (architektura, wzorce, testy) | [`docs/development/`](development/)                               |
| Decyzje architektoniczne (ADR)                              | [`docs/decisions/`](decisions/)                                   |
| Znane ograniczenia i to, czego nie ma                       | [`docs/ograniczenia.md`](ograniczenia.md)                         |
| Makiety, od których zaczął się system projektowy            | [`docs/design/`](design/)                                         |
| Przegląd przepisów o egzaminie teoretycznym                 | [`docs/research/`](research/2026-08-14-egzamin-teoretyczny-pl.md) |

## Funkcje

### Konto użytkownika

- [Logowanie i rejestracja](features/auth.md) - zakładanie konta, logowanie e-mailem oraz przez Google i Facebook, weryfikacja e-maila i reset hasła.
- [Profil użytkownika](features/profile.md) - zarządzanie kontem: dane osobowe, zdjęcie, bezpieczeństwo, powiązania ze szkołami i akcje konta.
- [Preferencje profilu](features/profile-preferences.md) - wybór powiadomień (kanały, rodzaje, marketing) i widoczność sekcji nauki w panelu.
- [Powiadomienia](features/notifications.md) - jedna skrzynka ważnych zdarzeń (płatności, jazdy, Strefa kierowcy) z wyborem kanałów.

### Zapis na kurs

> **Moduły wyłączone domyślnie.** Kurs sprzedaje szkoła poza Drively, więc
> wyszukiwarkę, checkout i prowizję włączają dopiero flagi. Powód:
> [`../PRODUCT.md`](../PRODUCT.md) §13.

- [Wyszukiwarka szkół jazdy](features/public-school-search.md) - **domyślnie wyłączone.** Znajdowanie i porównywanie szkół, szczegóły oferty, opinie i przejście do zapisu.
- [Kategorie prawa jazdy](features/license-categories.md) - dostępne kategorie oraz jak wiek, wcześniejsze uprawnienia i dokumenty wpływają na dostępność kursu.
- [Kursy](features/courses.md) - warianty kursu, wybór sposobu realizacji teorii i cykl życia kursu od zapisu przez dokumenty i jazdy po egzaminy. Zapis prowadzi biuro szkoły, ścieżka zakupowa jest domyślnie wyłączona.
- [Usługi szkoły](features/school-services.md) - dodatkowe usługi jako dodatki do kursu, z cenami kursanta i saldem godzin. Samodzielne zakupy domyślnie wyłączone.
- [Płatności](features/payments.md) - **domyślnie wyłączone.** Jeden checkout na kurs, usługi i dostęp premium; statusy płatności, faktury i zwroty.

### Nauka

- [Nauka teorii](features/theory.md) - nauka wg kategorii, egzaminy próbne na czas, szybkie powtórki, praca nad błędami i postęp.
- [Strefa kierowcy](features/driver-zone.md) - materiały, aktualności prawne, droga do prawa jazdy i narzędzia dla kierowcy.

### Panel szkoły

- [Kursanci szkoły](features/school-students.md) - lista z filtrami, kolejki do instruktora, karta kursanta z postępem, formalnościami i saldem godzin.
- [Pracownicy szkoły](features/school-staff.md) - przeglądanie zespołu, szczegóły instruktorów, dołączanie przez kod i uprawnienia osób.
- [Lekcje jazdy](features/school-lessons.md) - umawianie, prowadzenie i dokumentowanie jazd oraz kalendarz i rozliczenia.
- [Dostępność i wolne terminy jazd](features/availability.md) - grafik szkoły i instruktorów oraz jak przekłada się na wolne terminy jazd.
- [Dokumenty kursanta](features/course-documents.md) - lista wymaganych dokumentów (PKK, badania, zgody) i ich weryfikacja przez szkołę.
- [Egzaminy](features/exams.md) - egzaminy wewnętrzne i WORD związane z kursem, ich statusy i wpływ na gotowość kursanta.
- [Pojazdy](features/vehicles.md) - flota pojazdów używanych na jazdach: dodawanie aut i zarządzanie statusami.
- [Finanse szkoły](features/finances.md) - podgląd przychodów i płatności kursantów. Rozliczenia z platformą domyślnie wyłączone, bo bez prowizji nie ma czego rozliczać.
- [Ustawienia szkoły](features/school-settings.md) - profil szkoły i dane rejestrowe. Widoczność w wyszukiwarce domyślnie wyłączona.
- [Opinie o szkołach](features/reviews.md) - wystawianie i moderowanie opinii oraz statystyka zdawalności WORD.
- [Operacje szkoły](features/school-operations.md) - skrzynka spraw, szybkie akcje i zadania biura.
- [Teoria w szkole](features/school-theory.md) - zajęcia grupowe, obecności i postęp teoretyczny kursantów.
- [Zapytania do szkoły](features/school-leads.md) - zgłoszenia od kandydatów, ich statusy i obsługa przez szkołę.
- [Zgłoszenia problemów](features/support-reports.md) - skrzynka zgłoszeń od użytkowników weba i aplikacji mobilnej.

### Pozyskiwanie i mobile

- [Zapytania kursantów](features/student-leads.md) - lejek od zainteresowania do zapisu, źródła i retencja.
- [Nawigacja mobilna](features/mobile-navigation.md) - układ zakładek aplikacji mobilnej i przypisanie ich do ról.

## Dla programistów

- [Architektura](development/architecture.md) - warstwy backendu (api, selektory, serwisy, serializery) i konwencje frontendu (moduły, panel szkoły, nawigacja).
- [API](development/api.md) - konwencje kontraktu API i integracja frontendu (warstwa api.ts, Zod, server actions).
- [Wzorce frontendu](development/frontend-patterns.md) - współdzielone wzorce: formularze i akcje, DatePicker/TimeInput, StaticTable, renderowanie warunkowe.
- [Testy](development/testing.md) - jak uruchamiać i pisać testy frontendu i backendu.
- [Praca lokalna](development/local-environment.md) - porty, kod QR aplikacji mobilnej i dostęp do backendu z telefonu.
- [Środowisko](development/environment.md) - konfiguracja backendu przez zmienne środowiskowe i Podman Compose.
- [Uprawnienia](development/permissions.md) - system uprawnień panelu szkoły (grupy uprawnień, helpery na backendzie i froncie).
- [Import pytań teorii](development/theory-question-import.md) - przykładowy zestaw 64 pytań i import oficjalnego katalogu z XLSX.
- [Data dictionary metryk analityki](development/analytics-metrics-data-dictionary.md) - formula, źródła danych, filtry i testy referencyjne dla istniejących metryk: przychód miesięczny, podział przychodu po kategoriach, rozkład ocen, zdawalność.
- [Rozbudowa aplikacji mobilnej](development/mobile-buildout.md) - zakres aplikacji (kursanci i kadra, wiele szkół) i współdzielenie kodu web<->RN; reguły i definicja gotowości są w `apps/mobile/CLAUDE.md`.
- [Konwencja języka PL/EN](development/language-convention.md) - co jest zawsze po angielsku (identyfikatory, komentarze, testy, błędy API), co po polsku (UI, dane użytkownika) i wyjątek dla segmentów tras.
- [QA w przeglądarce](development/browser-qa.md) - kiedy Playwright Test, kiedy MCP, jak stawiać środowisko pod weryfikację zmiany.
- [Wrażliwość danych](development/data-sensitivity.md) - klasy wrażliwości jako opis modeli i dwa miejsca, które filtrują kolumny według poziomu.
- [Dostarczanie poczty](development/email-delivery.md) - wybór dostawcy, konfiguracja, statusy dostarczeń i polityka ponowień.
- [Budżety wydajności](development/performance-budgets.md) - trzy budżety p95, sposób pomiaru i dlaczego to skrypt, a nie test.
- [Claude Codę w tym projekcie](development/claude-code.md) - jak agent jest tu skonfigurowany.
- [Narzędzia zewnętrzne](development/claude-code-third-party.md) - rejestr przyjętych i odrzuconych integracji z datami decyzji.

## Decyzje architektoniczne (ADR)

- [Toolchain Playwright](decisions/2026-07-15-playwright-toolchain.md) - wybór
  narzędzia i granice użycia MCP vs Playwright Test.
- [Kierunek wizualny](decisions/2026-07-22-kierunek-wizualny.md) - tożsamość
  „Tablicy". Częściowo nadpisany decyzją z 2026-07-27, obowiązuje `DESIGN.md` §5.
- [Model prowizji](decisions/2026-07-21-model-prowizji.md) - kto jest sprzedawcą
  kursu, od czego liczy się prowizja i co dzieje się z nią przy zwrocie.
- [Bez `token_version`](decisions/2026-07-20-brak-token-version.md) - dlaczego dostęp
  odbiera status członkostwa, a nie unieważnianie tokenów.
- [Decyzje projektowe z 2026 roku](decisions/2026-decyzje-projektowe.md) - czego
  świadomie nie zbudowano, ustalenia wiążące kod i pułapki.

## Pozostałe

- [Znane ograniczenia](ograniczenia.md) - czego brakuje do wersji produkcyjnej.
- [Granice modułów Nx](nx-module-boundaries.md) - jak włączyć egzekwowanie granic przy pierwszej `libs/shared/*`.
- [Lista zadań](backlog/zadania.md) - kolejka, przez która przeszła cała praca, dziś
  pusta. Zawiera **jedyną legendę** statusów w repozytorium, a jej spójności pilnuje
  `node scripts/claude/validate-backlog.mjs`.

## Konwencje

- Pliki funkcji: polski z pełną diakrytyką. Opisują działanie, nie implementację.
- Pliki dla programistów: techniczne, po angielsku.
- Nazwy plików: ASCII, kebab-case. Dokumenty datowane (plany, audyty) prefiksuj
  `YYYY-MM-DD-`.
- W treści zwykły `-` zamiast długich myślników (em / en dash).
