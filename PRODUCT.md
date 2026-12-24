# Drively, kontekst produktu

**Stan:** projekt zakończony, wersja do portfolio

**Ostatnia aktualizacja:** 2026-12-24

Ten dokument wyjaśnia, dla kogo powstało Drively, co robi i czego świadomie nie
robi. Nie zastępuje opisu funkcji w [`docs/features/`](docs/features/). Czego
brakuje do wersji, z której mogłaby korzystać prawdziwa szkoła, mówi
[`docs/ograniczenia.md`](docs/ograniczenia.md).

## 1. Teza produktu

**Drively jest systemem operacyjnym szkoły jazdy i kontem jej kursantów.** Kurs
kupuje się u szkoły, a w Drively przechodzi się przez formalności, teorię, jazdy,
dokumenty i egzaminy.

Obietnica dla kursanta:

> Przejdź formalności, teorię, jazdy, dokumenty i kontakt ze szkołą w jednym
> koncie, zamiast w papierze, telefonach i SMS-ach.

Obietnica dla szkoły:

> Prowadź dokumentację i codzienną pracę w jednym miejscu, bez przepisywania
> danych pomiędzy kalendarzem, kartą zajęć i teczką kursanta.

Projekt powstał jako jednoosobowy, prywatny produkt od pomysłu do działającej
aplikacji webowej, mobilnej i backendu. Nie działa komercyjnie, nie ma klientów,
a wszystkie szkoły i osoby w danych są zmyślone.

**Zakres pilota.** W kodzie i testach „pilot” oznacza domyślną konfigurację: panel
szkoły i konto kursanta, bez wyszukiwarki szkół, zakupu online i Strefy kierowcy.
Tamte moduły są napisane i włącza się je flagami, patrz §13.

## 2. Model płatności w kodzie

W domyślnej konfiguracji pieniądze nie przechodzą przez Drively: szkoła zapisuje
wpłaty, które przyjęła sama.

Moduł marketplace zakłada, że stawką jest prowizja 5% pełnej ceny kursu, a
sprzedawcą kursu jest szkoła. Baza prowizji to cena oferty i nie zmienia jej żaden
sposób zapłaty ani kod rabatowy platformy. Środki szkoły rozdziela operator
płatności, Drively ich nie przechowuje. Uzasadnienie:
[`docs/decisions/2026-07-21-model-prowizji.md`](docs/decisions/2026-07-21-model-prowizji.md).

## 3. Grupy użytkowników i ich główne zadania

| Użytkownik     | Najważniejsze zadanie             | Sukces użytkownika                                                      |
| -------------- | --------------------------------- | ----------------------------------------------------------------------- |
| Kursant        | Wiedzieć, co zrobić teraz         | Ma jedną kolejkę działań: PKK, dokumenty, jazda, teoria, egzamin        |
| Instruktor     | Obsłużyć dzień pracy na telefonie | Widzi grafik, domyka lekcję, dokumentację i podpis bez użycia komputera |
| Sekretariat    | Reagować na wyjątki               | Ma jedną skrzynkę spraw, szybkie akcje i kompletne dane kursanta        |
| Właściciel OSK | Kontrolować kondycję szkoły       | Widzi kilka wiarygodnych KPI i może wyeksportować dane                  |
| Zespół Drively | Utrzymać szkołę przy pracy        | Potrafi rozwiązać problem szkoły, błąd dokumentacji i incydent          |

## 4. Oficjalny cykl kursanta jako szkielet produktu

Drively prowadzi użytkownika przez następujące etapy:

1. badanie, dokumenty i uzyskanie PKK;
2. wybór pełnego kursu albo kursu praktycznego po samodzielnej teorii;
3. zapis na kurs i potwierdzenie zapisu;
4. przekazanie formalności do OSK;
5. teoria, praktyka, rozliczenia i kontakt;
6. egzaminy wewnętrzne i państwowe;
7. zakończenie kursu i dokumentacja.

Nie udajemy integracji z rejestrem PKK ani WORD, bo jej nie ma. Pokazujemy status
nadany w Drively, źródło informacji, datę aktualizacji i link urzędowy.

## 5. Zasady, według których powstawał zakres

Funkcja wchodziła do produktu, gdy odpowiadała „tak” przynajmniej na jedno pytanie:

1. Czy przybliża szkołę do porzucenia papieru i drugiego systemu?
2. Czy pozwala kursantowi i szkole bezpiecznie doprowadzić kurs do końca?
3. Czy zmniejsza ryzyko prawne, bezpieczeństwa lub operacyjne?
4. Czy bez niej ktoś trafia w produkcie na martwy koniec?

## 6. Co zobaczyć najpierw

1. Kursant (`enrolled@drively.com`): ekran „Co teraz?”, umawianie jazdy, teoria.
2. Instruktor (`instructor@drively.com`): dzień pracy i domykanie karty zajęć, najlepiej
   na szerokości telefonu.
3. Właścicielka szkoły (`owner@drively.com`): kalendarz, skrzynka spraw, karta kursanta,
   analityka.

Hasło kont i zawartość danych pokazowych opisuje
[`apps/backend/README.md`](apps/backend/README.md).

## 7. Web i aplikacja mobilna

Aplikacja mobilna nie kopiuje każdej trasy webowej. Wymagany jest **parytet
rezultatu** dla częstych czynności kursanta i instruktora. Rzadkie, złożone
operacje właściciela i sekretariatu zostają w panelu webowym, a aplikacja mówi
wtedy wprost, że dany widok jest tylko w przeglądarce.

## 8. Teoria

Moduł teorii obejmuje naukę, egzamin próbny według urzędowej struktury (32
pytania, 74 punkty, próg 68, 25 minut), pracę nad błędami i postęp połączony z
kursem. Urzędowego katalogu pytań nie ma w repozytorium: dołączony jest zestaw 64
własnych pytań, a katalog można zaimportować z pliku, patrz
[`docs/development/theory-question-import.md`](docs/development/theory-question-import.md).

## 9. Czego świadomie nie ma

- ofert pracy i produktów dla firm transportowych;
- profili autorów, płatnych materiałów i biblioteki Premium;
- crowdsourcingu tras i trudnych miejsc egzaminacyjnych;
- predykcji i rekomendacji, dla których nie ma danych;
- kosztów utrzymania floty i zaawansowanego planowania pojemności;
- instalacji u klienta: produkt jest usługą, nie kopią oprogramowania na cudzym
  serwerze.

Pozostałe decyzje „nie budujemy” z uzasadnieniem są w
[`docs/decisions/2026-decyzje-projektowe.md`](docs/decisions/2026-decyzje-projektowe.md).

## 10. Po czym poznać, że to działa

Miarą produktu miało być to, czy szkoła prowadzi w nim pełny nabór bez papieru i
drugiego systemu. Tego projekt nie sprawdził, bo żadna szkoła na nim nie
pracowała. Sprawdzone jest to, co da się sprawdzić bez niej: reguły domenowe,
uprawnienia i izolacja szkół w testach, a najważniejsze ścieżki w przeglądarce.

## 11. Nienegocjowalne ograniczenia

- Backend egzekwuje uprawnienia; ukrycie przycisku nie jest zabezpieczeniem.
- Dane jednej szkoły nie mogą przeciekać do innej szkoły.
- Powrót od operatora płatności nie potwierdza sukcesu bez zweryfikowanego webhooka.
- Dane pokazowe nie mogą udawać danych prawdziwej firmy.
- Pytanie offline musi mieć wersję, źródło i możliwość dezaktywacji.
- Dokument oznaczony jako kompletny musi przejść walidację wymaganych pól.
- Każda funkcja obsługuje loading, empty, error i data oraz dostępność.

## 12. Źródła prawdy

1. `PRODUCT.md`: kierunek i decyzje produktowe.
2. `DESIGN.md`: zasady doświadczenia i interfejsu.
3. `docs/backlog/zadania.md`: kolejka wykonawcza, dziś pusta.
4. `docs/features/*`: wdrożone zachowanie użytkowe.
5. Backend, uprawnienia i kontrakty API, reguły domenowe i transport.

## 13. Moduły wyłączone domyślnie

Kod istnieje, ma testy i włącza się flagami opisanymi w
[`docs/development/environment.md`](docs/development/environment.md). W domyślnej
konfiguracji adresy tych modułów odpowiadają 404, a backend odmawia.

- **Marketplace:** publiczna wyszukiwarka szkół, profil oferty, checkout na
  dostawcy demonstracyjnym albo Przelewy24, prowizja i konto sprzedawcy szkoły.
- **Strefa kierowcy:** droga do prawa jazdy, aktualności prawne i narzędzia.

Są wyłączone, bo platforma, która pośredniczy w sprzedaży, ma obowiązki, których
projekt pokazowy nie spełni: weryfikację sprzedawców, zwroty, faktury i
raportowanie. Osobie, która ogląda produkt, wystarcza spójny panel bez martwych
końców.
