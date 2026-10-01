# Drively mobile guidance

Expo SDK 54 / Expo Router / React Native 0.81 / React 19 mobile client using NativeWind 4, Tailwind 3, React Query, React Hook Form, Zod, SecureStore and Reanimated.

SDK 54 is the current product baseline so the app remains usable with the selected Expo Go workflow. Treat migration to development builds and a newer SDK as a separate planned change; do not upgrade opportunistically.

## Commands

Nx targets for every app are listed once in `README.md`; this file adds only
what is specific to `apps/mobile`.

`lint` is part of `check`. It used to be held out while it reported real React
findings in exam, payment, slot and school-switching logic; those are fixed and
the target is clean, so a new one is a regression rather than a known debt.

Two rule exceptions survive, each on its own line with the reason above it: the
offline-theory effect that writes the manifest to disk and reads the sizes back,
and the exam auto-submit that fires when a deadline passes. Both are effects
synchronising with something outside React, which is what effects are for. The
rule they disable warns about state derived from props, and neither has any.
Do not add a third without arguing it in the same place; do not silence a rule
to make the target green.

**`expo start` reports `eslint-config-expo@57.0.0 - expected version: ~10.0.0`,
and that is deliberate. Do not run `expo install --fix`**, which would "resolve"
it by going back to the `10.x` line. Expo renumbered this package from `10.x` to
`57.x`; the `57` line pulls `eslint-plugin-react-hooks@^7`, which is where
`react-hooks/set-state-in-effect` and `react-hooks/refs` come from. Those two
rules do not exist in `10.x`. Downgrading would turn the lint green and leave
every one of the findings in place, unseen: silencing the rules by the back door.

Expo never flags a *higher* patch of the `expo` package itself, only a lower one
(`validateDependenciesVersions.ts` special-cases it with `semver.ltr` and the
comment "we never want to go backwards with the expo patch version"). Expo Go
compatibility is decided by the SDK version alone, not by the patch: Expo Go
checks `sdkVersion == Constants.SDK_VERSION`, so any `54.0.x` runs on any Expo Go
build for SDK 54.

`knip` mirrors the web target and is likewise outside `check` by design: a
separate gate whose report is read, not trusted blindly, the same reasoning
`apps/web/CLAUDE.md` states for web's `knip`. Not because of an open backlog:
`L26-HYG-09` closed and a current run reports zero dead exports. Three entries
in `knip.json` need their reason recorded here, because JSON cannot hold a
comment:

- **`expo-font`** looks unused because nothing imports it directly. It is
  load-bearing: `@expo-google-fonts/*` re-exports `useFonts`, which imports
  `loadAsync` from `expo-font`, and those packages declare no dependencies at
  all. Removing it breaks font loading at runtime.
- **`expo-system-ui`** has no import site anywhere and is still load-bearing:
  Android ignores `userInterfaceStyle: "automatic"` from `app.json` unless the
  package is installed, so removing it turns dark mode off on every Android
  device while types, lint and tests all stay green. Verified on a device
  (L26-HYG-12) and pinned by `src/theme/systemTheme.test.ts`.
- **`expo-updates`** is assumed by knip's Expo plugin, not by this app. The
  product baseline is the Expo Go workflow, and EAS Update is out of an agent's
  reach by policy.

Route files under `app/` are knip entries: Expo Router resolves them from the
filesystem, so without that they would all read as unreferenced.

Use the Expo plugin and versioned SDK 54 documentation for native/config APIs. Do not use the Expo `expo-tailwind-setup` skill: it targets the NativeWind 5/Tailwind 4 path, while this app intentionally uses NativeWind 4/Tailwind 3.

Never read `.env.local`. `EXPO_PUBLIC_*` values are public bundle configuration and must not contain secrets.

## Architecture

- Routes live in `app/`; reusable application code lives in `src/`.
- Bearer tokens are stored in `expo-secure-store`, never AsyncStorage.
- Refresh rotation persists the new refresh token after each successful refresh.
- Use React Query for server state. A form of three or more fields, or one
  that validates fields against each other, uses React Hook Form with a Zod
  schema and `FormField`; a quick edit of one or two fields stays on
  `useState`. Every query key comes from the factory in `src/lib/query/keys.ts` (`keys.<domain>.all`,
  `keys.<domain>.<read>(...)`), for reads, invalidations and `setQueryData`
  alike; a literal `queryKey: [...]` is a regression.
- Every navigation target comes from `src/lib/routes.ts` (`courseRoutes.lessons.format({ uuid })`),
  and `routes.test.ts` checks each template against a file in `app/`; a literal
  path in `router.push`, `href` or `pathname` is a regression.
- Validate every backend response at the feature boundary.
- A failed API call reaches the screen through `apiErrorMessage(cause, { fallback })`
  (`src/lib/api/errorMessage.ts`), so the backend's own refusal wins; a fixed
  sentence in `setError` after an API error is a regression.
- A failure line (a field, a mutation or a screen) renders through `FormError`
  (`src/components/ui/FormError.tsx`), with the spacing passed as `className`;
  a hand-written `Text` with `accessibilityRole="alert"` in `text-destructive`
  is a regression.
- A control that is only an icon is `IconButton`
  (`src/components/ui/IconButton.tsx`), 44x44 with the label the screen reader
  reads; `Button` carries text. A hand-built icon-only `Pressable` is a regression.
- A chat thread screen composes `ChatThread` (`src/features/chat/ChatThread.tsx`)
  and passes only what differs: the data, the send, who may be reported, the
  unread landmark and a gate; a screen-local transcript or composer is a regression.
- A list row is `NavRow` (`src/components/ui/NavRow.tsx`): `leading` for an
  hours column or a status glyph, `stripe` for the one marked row, no `onPress`
  for a row that leads nowhere, and its own title lines as children. A new
  hand-built `Pressable` row with a `ChevronRight` is a regression.
- A list of rows is mapped with `mapRows` (`src/components/ui/rows.ts`), which
  hands each row its `first`/`last`; a `FlatList` asks `rowPosition` in
  `renderItem`. A new call site counting `length - 1` itself is a regression.
- A screen under `kurs/[uuid]` reads the course through `useMyCourse(uuid)`
  (`src/features/courses/useMyCourse.ts`), so every one of them shares the
  cache entry; a screen-local query calling `fetchMyCourse` is a regression.
- A person's name outside a learner's payload (staff, the account) comes from
  `fullName(person, fallback)` in `src/lib/fullName.ts`; a learner's already
  arrives as `fullName` from the backend.
- NativeWind class mapping is reliable for core React Native components; use `style` or a documented adapter for third-party components.

## Product parity

Before adding or porting a feature, invoke `drively-mobile-parity`:
- backend/domain and the web panel define capability and edge cases;
- mobile adapts navigation, hierarchy, interaction and information density;
- do not copy desktop layouts or web server actions;
- verify permissions, API errors, keyboard, back behavior, safe areas, touch targets and screen-reader output.

## Motion

Invoke `drively-mobile-animation` for animation, gestures or transition review.
- Use Reanimated/native primitives, not CSS, DOM, Framer Motion or GSAP.
- Support reduced motion through Reanimated/React Native APIs.
- Verify on a relevant device or emulator with reduced motion on and off.

## Completion

Run `pnpm nx check mobile`, relevant Jest tests, and manual device/emulator verification. API or permission changes also require the corresponding root skills and backend/web consumer checks.

The device pass is the only one that bundles the app the way Metro does. Jest
resolves modules its own way, so a resolution break (two copies of React, a
peer pnpm hides from Metro) passes every test and fails only at start-up.
