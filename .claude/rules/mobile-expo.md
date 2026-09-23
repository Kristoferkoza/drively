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
- A `Text` that shrinks (`className="shrink"`) beside a badge or a counter in a
  row needs `numberOfLines`. Android keeps the wrapped layout it measured and
  paints the first line only, so a two-word name loses its second word with no
  ellipsis, while the layout box and the accessibility label both still carry
  the whole string. Neither a screenshot diff of the box nor a Jest test catches
  it; only reading the pixels does.
- Playwright does not test the native mobile interface. Mobile UI is verified
  with Jest plus testing-library and on the Android emulator, driven by
  `scripts/claude/android-drive.mjs` (commands at the top of the file). Never
  report browser QA as evidence for a native screen.
- `node_modules` is shared by every branch of the checkout. After `pnpm remove`
  of a package named in `app.config.ts` `plugins`, a branch that still lists
  the plugin fails `expo start` and `knip` with `Failed to resolve plugin for
  module "<name>"`, and knip then reports unrelated dependencies as unused.
  That is drift, not the branch's change: merge the removal first and
  `git merge origin/main` into the other branches before judging their gates.
- Parity with web means the same outcome for the user on frequent tasks, not a
  copy of the desktop UI (skill `drively-mobile-parity`).
- Animation and gestures go through Reanimated, following the
  `drively-mobile-animation` skill. Respect reduced motion.
- Publishing (EAS build/submit/update) is forbidden for the agent.
