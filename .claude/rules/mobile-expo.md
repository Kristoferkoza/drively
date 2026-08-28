---
paths:
  - "apps/mobile/**"
---
# Mobile (Expo SDK 54 / React Native)

- Nawigacja przez Expo Router (file-based); style przez NativeWind. Auth
  używa nagłówka Bearer i SecureStore, bez zmian kontraktu backendu.
- Start do testu na telefonie: `pnpm --dir apps/mobile start`. Przez `pnpm nx
  serve mobile` ten sam serwer wstanie, ale **bez kodu QR**: Expo rysuje QR i
  menu klawiszy tylko przy `process.stdout.isTTY`, a Nx na tej maszynie nie ma
  wsparcia dla pseudo-terminala i przekierowuje wyjście. Testy: `pnpm nx test mobile`
  (Jest). Bramka: `pnpm nx check mobile` (typecheck + ESLint + prettier).
- `lint` wchodzi do `check` od 2026-08-28. Wcześniej stał obok, bo zgłaszał realne
  błędy Reacta w egzaminie, płatnościach, slotach i przełączaniu szkół; są
  naprawione, więc nowe znalezisko to regresja, nie znany dług. Dwa wyjątki od
  reguł zostały, każdy z powodem nad swoją linią (synchronizacja teorii offline z
  dyskiem i auto-wysyłka egzaminu po upływie czasu). Nie wyciszaj reguły, żeby
  bramka była zielona.
- Playwright nie testuje natywnego interfejsu aplikacji mobilnej. Weryfikacja
  UI mobile odbywa się przez Jest + testing-library oraz ręczne uruchomienie
  w Expo; nie raportuj browser QA jako dowodu dla ekranów natywnych.
- Parytet z webem oznacza ten sam rezultat użytkownika dla częstych czynności,
  nie kopiowanie desktopowego UI (skill `drively-mobile-parity`).
- Animacje i gesty przez Reanimated zgodnie ze skillem
  `drively-mobile-animation`; szanuj reduced motion.
- Publikacja (EAS build/submit/update) jest zabroniona dla agenta.
