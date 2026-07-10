# CLAUDE.md

Guidance for Claude Code when working in `apps/mobile`, the Drively React Native app.

## What this is

Expo (SDK 54) + Expo Router + React Native app for the Drively driving-school
platform. TypeScript, React 19. It talks to the same Django/DRF backend as the
web app (`apps/backend`) over the REST API at `/api/v1/`.

SDK 54 (not the newer 57) is deliberate: it is the latest SDK the public Expo Go
from the app stores runs, so the app loads in Expo Go without a custom dev build.
Bump the SDK only in lockstep with what Expo Go on the stores supports (or once we
move to EAS dev builds).

Expo changes fast - check the versioned docs at
https://docs.expo.dev/versions/v54.0.0/ before writing native or config code.

## Commands

From `apps/mobile` (or `pnpm nx <target> mobile` from the repo root):

```bash
pnpm start          # Expo dev server (scan the QR with Expo Go)
pnpm android        # open on Android emulator / device
pnpm ios            # iOS simulator (needs macOS) or Expo Go on an iPhone
pnpm typecheck      # tsc --noEmit
pnpm format:check   # prettier
pnpm check          # typecheck + format:check (the Nx `check` target)
```

There is no local production `build` target: iOS cannot be built on Windows, so we
build both platforms in the cloud with EAS Build (`eas build`) when we cut the
first real binary.

ESLint is intentionally not wired yet: `eslint-config-expo` pulls in
`eslint-plugin-react`, which crashes on ESLint 10 (the repo standard, `context.getFilename`
was removed). Typecheck + Prettier gate quality meanwhile; add a `lint` target back
once that incompatibility is resolved upstream.

## Environment

`EXPO_PUBLIC_API_URL` points the app at the backend. Copy `.env.example` to
`.env.local` and set the address the device can actually reach:

- iOS simulator / same machine: `http://localhost:8000`
- Android emulator: `http://10.0.2.2:8000`
- Physical phone (Expo Go): `http://<your-LAN-IP>:8000` (Django must bind 0.0.0.0
  and allow the host)

`EXPO_PUBLIC_*` values are inlined into the client bundle - never put secrets there.

## Architecture

File-based routing with Expo Router. Route groups gate on auth:

```
app/
  _layout.tsx          # providers: React Query + SessionProvider + SafeArea; imports global.css
  (auth)/
    _layout.tsx        # redirects to "/" when already signed in
    login.tsx          # email/password form (React Hook Form + Zod)
  (app)/
    _layout.tsx        # redirects to "/login" when signed out (route guard)
    index.tsx          # authenticated account screen (React Query -> GET /auth/me/)

src/
  lib/
    env.ts             # API base URL from EXPO_PUBLIC_API_URL
    api/client.ts      # apiFetch(): Bearer auth + refresh-on-401; ApiError/AuthError; login/logout
    auth/storage.ts    # token persistence in expo-secure-store (Keychain/Keystore)
    auth/session.tsx   # SessionProvider / useSession (loading | authenticated | guest)
    auth/schemas.ts    # Zod form schemas
  features/<feature>/  # one folder per feature (api.ts + screen-specific code)
```

### Auth / API

- The backend authenticates with `Authorization: Bearer <jwt>` and returns tokens
  in the response body (the web app's `drively_access/refresh` cookies do NOT apply
  here). Tokens live in `expo-secure-store`, never AsyncStorage.
- `apiFetch()` attaches the access token, and on a 401 refreshes once via
  `POST /api/v1/auth/token/refresh/` and retries. Refresh rotation is ON on the
  backend, so the client persists the NEW refresh token from every refresh
  response. If the refresh is rejected it throws `AuthError`, which the UI turns
  into a sign-out.
- Server state goes through React Query; local form state through React Hook Form.
  Validate every backend response with Zod at the feature boundary (see
  `features/account/api.ts`).

### Styling

NativeWind (Tailwind classes via `className`). Tokens live in `tailwind.config.js`;
global directives in `global.css` (imported once in the root layout). We pin
NativeWind v4 + Tailwind v3 (stable); the Tailwind v4 engine only ships in the
NativeWind v5 pre-release. Class names match `apps/web`; align the full palette
when a shared design system lands.

`react-native-css-interop`, `react-native-reanimated`, and `react-native-worklets`
are all direct dependencies (not left as transitive ones) because pnpm's isolated
store otherwise hides them from Metro/expo-doctor: css-interop provides the
`jsx-runtime` NativeWind's Babel transform makes every JSX file import, and
NativeWind (via css-interop) needs reanimated, which in SDK 54 needs worklets. The
reanimated/worklets Babel plugin is wired automatically by `babel-preset-expo`, so
`babel.config.js` stays minimal. NativeWind's `className` only auto-maps core React
Native components; for third-party components (e.g. `SafeAreaView`) use `style`.

`@types/react` is listed in `expo.install.exclude`: the repo-root pnpm `overrides`
pin it to 19.2.17 (for `apps/web` on React 19.2), which is one minor ahead of what
SDK 54 requests. Types-only, `tsc` is green, so we silence the doctor warning
rather than fight the workspace-wide override.

## Conventions

- Polish UI strings and comments (Polish-market product), ASCII in code files.
- Path alias `@/*` -> `src/*`. Route files live in `app/`, everything else in `src/`.
- Design mobile-first and keep forms and dialogs accessible (labels, roles) - see
  the a11y note in `apps/web/CLAUDE.md`.

## Not built yet (deferred)

Native social login (the backend OAuth flow is web-redirect based and needs a
small native token-exchange endpoint), push notifications, offline support, and
shared `libs/shared` code with the web app (extract only when real duplication
appears).
