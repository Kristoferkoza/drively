# Znane ograniczenia

Drively jest zakończonym projektem do portfolio. Ta lista mówi, czego brakuje do
wersji, z której mogłaby korzystać prawdziwa szkoła, i co zostało zostawione
świadomie.

## Brak wdrożenia produkcyjnego

- Aplikacja działa lokalnie. `compose.prod.yml` i obrazy istnieją, ale
  nie były uruchomione na serwerze pod prawdziwym ruchem.
- Ten plik nie stawia serwera plików, więc w trybie produkcyjnym zdjęcia z
  `/media/` wymagają proxy albo składowania obiektowego.
- Nie było próby odtworzenia bazy z kopii, testu obciążeniowego ani podpiętej usługi
  zbierającej błędy. Punkty zaczepienia są w `apps/common/observability.py`.
- Wydanie aplikacji mobilnej do sklepów nie powstało. Linki otwierające aplikację
  wymagają plików weryfikacyjnych na własnej domenie.

## Integracje, których nie ma

- **Płatności** działają na dostawcy demonstracyjnym. Adapter Przelewy24 jest
  napisany i ma testy, ale bez umowy z operatorem nie połączył się nigdy z jego
  serwerem.
- **PKK i WORD** nie mają publicznego API, więc statusy wpisuje człowiek.
- **Katalog pytań urzędowych** nie jest dołączony. Repozytorium ma 64 własne pytania
  bez zdjęć i filmów.
- **Regulamin i polityki** są szkicami dla wersji pokazowej, nie dokumentami
  sprawdzonymi przez prawnika.

## Zależności

- Aplikacja mobilna zostaje na Expo SDK 54. Audyt zgłasza podatności w narzędziach
  budowania tej wersji, a nie w kodzie, który trafia do telefonu. Usuwa je dopiero
  przejście na nowsze SDK.
- `pillow` 13.0.0 ma jedno zgłoszenie bez wydanej poprawki.
- TypeScript zostaje na 5.9, bo `typescript-eslint` nie obsługuje jeszcze wersji 7.

## Różnice między webem a aplikacją mobilną

- Wynik teorii w WORD kursant wpisuje w przeglądarce, aplikacja go nie przyjmuje.
- Analityka, książka ewidencji i rozliczenia szkoły są tylko w przeglądarce.
