# Mobile buildout: scope and code sharing

This document is a **technical mobile playbook**, not the product queue. Work is
selected only from `docs/backlog/zadania.md`, where order in the file is the
priority. What this file adds is what is specific to mobile: who the app serves,
and which layers it may share with the web panel.

How a task is picked, how a pull request is cut, which model to reach for and
when a pull request may be merged are written once, in the repository root
`CLAUDE.md` and the `drively-ship-slice` skill. The app's engineering rules and
its definition of done are in `apps/mobile/CLAUDE.md` and
`.claude/rules/mobile-expo.md`; this file repeats none of them.

---

## Scope

1. **Two audiences, not one.** Mobile serves both **learners/course participants**
   and **school employees**. Navigation and actions for staff are derived from the
   backend's **permission keys** (`canViewX` / `canManageX`, see
   `docs/development/permissions.md`), not coarse role names. The backend stays the
   single source of truth for memberships, permissions, eligibility and state
   transitions: mobile never builds a second permission system, and hiding a button
   never substitutes for backend authorization.
2. **Multi-school.** A user may belong to several schools and selects an active
   one; removed, inactive and pending memberships are handled.
3. **Driver Zone scope comes from the queue.** The module is built and documented
   (`docs/features/driver-zone.md`); whatever mobile still owes it is a row in
   `docs/backlog/zadania.md`, not a paragraph here.
4. **Discovery is city-first.** When school discovery reaches the app it follows
   the **public city-first school search** (`docs/features/public-school-search.md`),
   not the signed-in dashboard search, and never shows a flat nationwide list by
   default.

---

## Sharing code between the web panel and the mobile app

### The hard constraint

**React Native and React DOM do not share UI primitives.** `<div>`/`<button>`/CSS
render nothing in RN; `<View>`/`<Pressable>`/StyleSheet render nothing on web. The
web panel is Next.js + shadcn/Radix + Tailwind 4 (CSS-first); mobile is Expo + RN +
NativeWind + Tailwind 3 (JS config). **UI components are therefore rebuilt per
platform, not shared 1:1.** A single universal component layer (react-native-web
plus Tamagui or gluestack) would mean rewriting the whole web app.

So the **non-visual** layers are what may be shared, and UI stays per platform.

### What to share, three tiers

| Tier                                   | Share?   | What                                                                                                                                                                          | Why it's safe                                                                 |
| -------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| **1, share on first duplication**      | ✅ now   | TypeScript DTO/types, **Zod schemas**, domain constants/enums, pure formatters (money PLN, dates, phone), API **endpoint path builders**, React Query **query-key factories** | Pure TS, zero platform/framework imports, identical on both sides             |
| **2, share only once it clearly pays** | ⚠️ later | Platform-agnostic React Query **hooks** (with the fetch client injected per platform), validation/business rules that outgrow a single schema                                 | Shareable but adds indirection; wait until the same hook exists on both sides |
| **3, never share**                     | ❌       | UI components, styling, navigation, the **HTTP client itself** (web = `drively_*` cookies via `proxy.ts`; mobile = `Authorization: Bearer` + SecureStore), platform APIs      | Fundamentally platform-specific                                               |

**Design tokens are not shared code.** The web keeps its colour tokens as CSS
variables in `apps/web/src/app/globals.css`; mobile reads its own from
`apps/mobile/src/theme/tokens.json`, which `tailwind.config.js` and the
primitives that need a raw colour both import.
`scripts/claude/validate-token-parity.mjs` keeps the two in step: every token and
theme pair either matches up to 8-bit rounding or carries a stated reason to
differ.

### How a shared lib would work in this monorepo

- Location: `libs/**`, already listed in `pnpm-workspace.yaml`; no shared package
  exists yet. One package per domain, e.g. `libs/shared/types`,
  `libs/shared/validation`.
- Each is a real pnpm workspace package: its own `package.json` (name
  `@drively/<x>`), consumed through the `workspace:*` protocol and a TS path alias
  in each app's `tsconfig.json` (there is no root tsconfig, so the path is wired in
  `apps/mobile/tsconfig.json` and `apps/web/tsconfig.json`).
- **Framework-free rule (non-negotiable):** a shared lib must not import
  `react-dom`, `react-native`, `next`, or any Expo/DOM API. Pure TS (plus `zod`,
  and at most `react`/`@tanstack/react-query` for Tier 2 hooks). If it needs a
  platform API, it does not belong in `libs/`.
- Nx tags enforce direction: shared libs are tagged `scope:shared` (importable by
  both apps); `apps/mobile` is `scope:mobile`, `apps/web` is `scope:web`, and those
  two never import each other. Each lib gets a `check` target (typecheck +
  prettier), like the apps.

### The extraction trigger

Do **not** pre-build `libs/shared/*`. The trigger is concrete: **the moment a mobile
screen needs a type, schema or util that already exists in `apps/web`** (or the
other way round), extract _that one thing_ to `libs/shared/<domain>` and import it
from both. The extraction is its own pull request. Until then, a rule that
genuinely has to exist on both sides gets one named home per app and a
`scripts/claude/validate-*-parity.mjs` that fails when the two drift (root
`CLAUDE.md`, "One rule, one place").

### A dependency Metro cannot see

If a new dependency is a NativeWind or Expo peer that pnpm's isolated store hides
from Metro (a `react-native-*` peer, say), it goes in as a **direct** dependency of
`apps/mobile`. Installing any dependency needs the owner's approval first
(`.claude/rules/security.md`).
