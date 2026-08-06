# ADR: kill-switch członkostwa stoi na statusie, nie na wersji tokenu

Data: 2026-07-20. Status: przyjęte. Backlog: `L26-LIFE-03`.

## Kontekst

Specyfikacja cyklu życia członkostwa przewidywała mechanizm `token_version`:
licznik na członkostwie, podbijany przy odebraniu dostępu, sprawdzany przy
każdym żądaniu, żeby wydany wcześniej token przestał działać natychmiast, a nie
po wygaśnięciu TTL.

## Decyzja

**`token_version` nie powstaje.** Wszystkie trzy kryteria akceptacji spełnia już
bramka `status=active` dostarczona w `L26-LIFE-01`.

## Uzasadnienie

Każda trasa panelu rozwiązuje członkostwo żądającego przez
`get_active_staff_memberships` (`apps/backend/apps/schools/selectors/common.py`,
filtr `status=ACTIVE`), więc odebranie albo zawieszenie dostępu odcina go **na
następnym żądaniu**, niezależnie od czasu życia tokenu. Licznik wersji byłby
wobec tego redundantny.

Byłby też architektonicznie niespójny. Drively ma jeden globalny token
tożsamości (ustalenie „jeden globalny login"), a `EmailVerifiedJWTAuthentication`
nie zna kontekstu szkoły. Wersja per członkostwo w globalnej klasie
uwierzytelniania nie ma się o co oprzeć: token nie wie, o którą szkołę pytać.

## Konsekwencje

- Dostawą `L26-LIFE-03` jest **test regresyjny** kodujący gwarancję kill-switcha
  (`apps/backend/tests/schools/test_membership_kill_switch.py`), a nie nowy
  mechanizm.
- Twarda podłoga defense-in-depth dla ścieżek, których scoped selektor nie
  chroni (zapomniany filtr, `raw()`, zadania w tle, komendy zarządzające), to
  **ten sam koncept co `L26-SEC-07`**: RLS w Postgresie plus manager rzucający
  przy braku zadeklarowanego zakresu. Nie należy jej dublować mechanizmem
  tokenowym.
- Jeżeli kiedyś pojawi się potrzeba unieważnienia tokenu natychmiast i globalnie
  (nie per szkoła), właściwym miejscem jest warstwa tokenów, a nie członkostwo.

Zapisane przy usuwaniu `docs/backlog/refactor-cykl-zycia-czlonkostwa.md`, którego
wszystkie wiersze są zamknięte. Reszta tamtego dokumentu opisuje stan wdrożony
i jest odtwarzalna z kodu; ta decyzja, jako negatywna, nie jest.
