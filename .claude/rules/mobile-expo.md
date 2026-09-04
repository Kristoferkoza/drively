---
paths:
  - "apps/mobile/**"
---
# Mobile (Expo SDK 54 / React Native)

- Navigation through Expo Router (file-based), styling through NativeWind. Auth
  uses a Bearer header and SecureStore, with no change to the backend contract.
- To test on a phone, start with `pnpm --dir apps/mobile start`. `pnpm nx serve
  mobile` brings up the same server but **without the QR code**: Expo draws the
  QR and the key menu only when `process.stdout.isTTY`, and Nx on this machine
  has no pseudo-terminal support and redirects the output. Tests:
  `pnpm nx test mobile` (Jest). Gate: `pnpm nx check mobile` (typecheck +
  ESLint + prettier).
- `lint` has been part of `check` since 2026-08-28. It used to sit beside it
  because it reported real React bugs in the exam, payments, slots and school
  switching. Those are fixed, so a new finding is a regression rather than known
  debt. Two rule exceptions remain, each with its reason on the line above it
  (the offline-theory sync to disk, and the exam auto-submit when time runs
  out). Do not silence a rule to make the gate green.
- Playwright does not test the native mobile interface. Mobile UI is verified
  with Jest plus testing-library and by running the app in Expo by hand. Never
  report browser QA as evidence for a native screen.
- Parity with web means the same outcome for the user on frequent tasks, not a
  copy of the desktop UI (skill `drively-mobile-parity`).
- Animation and gestures go through Reanimated, following the
  `drively-mobile-animation` skill. Respect reduced motion.
- Publishing (EAS build/submit/update) is forbidden for the agent.
