---
paths:
  - "apps/backend/apps/common/demo_seed/**"
  - "apps/backend/apps/common/management/commands/seed_demo_data.py"
  - "apps/backend/tests/**/seed*"
---
# Dane demo i seedy

Wiedza z realnych regresji tego repozytorium:

- Kotwicz sloty i harmonogramy na lokalnej dacie (Europe/Warsaw), nie na UTC;
  przesunięcie o północ tworzyło rezerwacje w złym dniu.
- Uwzględniaj urlopy instruktorów przy generowaniu lekcji; seed nie może
  planować zajęć w dniach nieobecności.
- Dopuszczaj kursantów bez przypisanego instruktora — kod konsumujący dane demo
  nie może zakładać, że relacja zawsze istnieje.
- Identyfikuj rekordy stabilną sygnaturą biznesową (email, slug, para
  szkoła+data), nigdy twardym PK; PK różnią się między środowiskami.
- Rejestruj efekty uboczne seeda (powiadomienia, harmonogramy, zdarzenia), aby
  ponowne uruchomienie ich nie dublowało.
- Seed musi być deterministyczny i idempotentny: ponowne uruchomienie nie
  narasta duplikatami ani nie zmienia istniejących danych bez flagi resetu.
- `seed_demo_data` wolno uruchomić przeciwko lokalnej bazie deweloperskiej —
  typowo po to, by przygotować dane przed sesją Playwright. Nigdy przeciwko
  bazie produkcyjnej ani nieznanej; komenda resetuje rekordy demo i nie ma
  trybu próbnego, więc najpierw potwierdź, do której bazy celujesz. Testy
  pytest wywołujące komendę na izolowanej bazie testowej są dozwolone
  i preferowane jako weryfikacja.
- Konta demo: domena `drively.com`, wspólne hasło zdefiniowane w
  `apps/backend/apps/common/demo_seed/constants.py`; nie hardkoduj tych wartości
  w innych miejscach — importuj stałe.
