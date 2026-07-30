# Drively mobile guidance

Expo SDK 54 / Expo Router / React Native 0.81 / React 19 mobile client using NativeWind 4, Tailwind 3, React Query, React Hook Form, Zod, SecureStore and Reanimated.

SDK 54 is the current product baseline so the app remains usable with the selected Expo Go workflow. Treat migration to development builds and a newer SDK as a separate planned change; do not upgrade opportunistically.

## Commands

```bash
pnpm nx serve mobile
pnpm nx check mobile
pnpm nx test mobile
pnpm nx lint mobile
pnpm nx knip mobile
```

`lint` is not part of `check` yet: it reports real React findings in exam,
payment, slot and school-switching logic that need device verification before
they are fixed. Run the target for the current list instead of quoting a count
from documentation. The reasoning is in `apps/mobile/eslint.config.js`; do not
silence the rules to make the target green.

`knip` mirrors the web target and is likewise outside `check` while its backlog
of dead exports is open (`L26-HYG-09`). Two entries in `knip.json` need their
reason recorded here, because JSON cannot hold a comment:

- **`expo-font`** looks unused because nothing imports it directly. It is
  load-bearing: `@expo-google-fonts/*` re-exports `useFonts`, which imports
  `loadAsync` from `expo-font`, and those packages declare no dependencies at
  all. Removing it breaks font loading at runtime.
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
- Use React Query for server state and React Hook Form + Zod for forms.
- Validate every backend response at the feature boundary.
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
