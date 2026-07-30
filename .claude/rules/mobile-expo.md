---
paths:
  - "apps/mobile/**"
---
# Mobile (Expo SDK 54 / React Native)

- Nawigacja przez Expo Router (file-based); style przez NativeWind. Auth
  używa nagłówka Bearer i SecureStore — bez zmian kontraktu backendu.
- Start do testu na telefonie: `pnpm --dir apps/mobile start`. Przez `pnpm nx
  serve mobile` ten sam serwer wstanie, ale **bez kodu QR**: Expo rysuje QR i
  menu klawiszy tylko przy `process.stdout.isTTY`, a Nx na tej maszynie nie ma
  wsparcia dla pseudo-terminala i przekierowuje wyjście. Testy: `pnpm nx test mobile`
  (Jest). Szybka bramka: `pnpm nx check mobile` (typecheck + prettier).
- `pnpm nx lint mobile` (ESLint + `eslint-config-expo`) istnieje, ale nie wchodzi
  jeszcze do `check`: zgłasza realne błędy Reacta w logice egzaminu, płatności,
  slotów i przełączania szkół. Uruchom target po aktualną listę zamiast cytować
  liczbę z dokumentacji. Napraw je, zanim wepniesz lint do bramki; powód jest w
  `apps/mobile/eslint.config.js`.
- Playwright nie testuje natywnego interfejsu aplikacji mobilnej. Weryfikacja
  UI mobile odbywa się przez Jest + testing-library oraz ręczne uruchomienie
  w Expo; nie raportuj browser QA jako dowodu dla ekranów natywnych.
- Parytet z webem oznacza ten sam rezultat użytkownika dla częstych czynności,
  nie kopiowanie desktopowego UI (skill `drively-mobile-parity`).
- Animacje i gesty przez Reanimated zgodnie ze skillem
  `drively-mobile-animation`; szanuj reduced motion.
- Publikacja (EAS build/submit/update) jest zabroniona dla agenta.
