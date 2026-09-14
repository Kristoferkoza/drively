# Mobile buildout, a design-system-aligned, PR-by-PR playbook

This document is a **technical mobile playbook**, not the product queue. Select
work only from `docs/backlog/zadania.md`, then use the matching stack below to
implement the assigned mobile slice one small PR at a time. The playbook explains
web/mobile sharing, native adaptation, testing and review boundaries.

Read first, every session: `PRODUCT.md`, `DESIGN.md`, the assigned canonical
`L26-*` item, this file, `apps/mobile/CLAUDE.md`, `apps/web/CLAUDE.md`, and root
`CLAUDE.md`. Ponytail mode is always on (lazy = the smallest thing that works).

---

## Scope update, approved multi-role buildout (2026-07)

Phase 1 (§5 roadmap, learner MVP through PR 9B) is **complete**. The approved
go-forward scope is broader and changes the process. When they conflict, the rules
in this section win:

1. **Two audiences, not one.** Mobile now serves both **learners/course participants**
   and **school employees**. Navigation and actions for staff are derived from actual
   backend **permission keys** (`canViewX` / `canManageX`, see
   `docs/development/permissions.md`), not coarse role names. The backend stays the
   single source of truth for memberships, permissions, eligibility, and state
   transitions, mobile never builds a second permission system, and hiding a button
   never substitutes for backend authorization.
2. **Multi-school.** A user may belong to several schools and must be able to select an
   active school; handle removed / inactive / pending memberships.
3. **Driver Zone scope comes from the queue, not from here.** This paragraph used
   to forbid building it; the module is now built and documented
   (`docs/features/driver-zone.md`). Its remaining mobile scope is the
   `L26-MOB-E01` row in the queue.
4. **Discovery is redesigned, city-first.** The future discovery flow is based on the
   **public city-first school search** (`docs/features/public-school-search.md`), not
   the current authenticated dashboard search. Never show a flat nationwide list by
   default.
5. **Stacked PRs, one fresh session per task.** Work proceeds as multiple logical
   stacks (A–I), each a chain of small stacked PRs. Before starting a task, reserve
   capacity for its exact slice count. Continue until its final slice; never
   normally stop after an intermediate PR such as `1/3`. Start each task in a fresh
   session so context from the previous task is discarded. Never merge, the user
   reviews and merges.

The ordered roadmap lives in `docs/backlog/zadania.md`, where order in the file
is the priority. The capability map below is a delivery record and does not
override it. The code-sharing tiers, design system and engineering rules in §1
and §3 still apply unchanged.

---

## 0. How each session works

The same way it works everywhere else. How a task is picked, how a slice is cut,
which model to reach for, and when a pull request may be merged are written once,
in the repository root `CLAUDE.md` and the `drively-ship-slice` skill. Nothing
about mobile changes any of it, and the copy that used to sit here had drifted:
it pointed at a queue file that no longer exists and repeated a merge rule that
has since gained an exception.

What is genuinely specific to mobile starts with the sharing rules in §1 and the
definition of done in §6.

---

## 1. Research, sharing code between the web panel and the mobile app

### The hard constraint

**React Native and React DOM do not share UI primitives.** `<div>`/`<button>`/CSS
render nothing in RN; `<View>`/`<Pressable>`/StyleSheet render nothing on web. The
web panel is Next.js + shadcn/Radix + Tailwind 4 (CSS-first); mobile is Expo + RN +
NativeWind + Tailwind 3 (JS config). **UI components are therefore rebuilt per
platform, not shared 1:1.** Chasing a single universal component layer (react-native-web
+ Tamagui/gluestack) would mean rewriting the whole web app, not worth it. YAGNI.

So we share the **non-visual** layers and keep UI per-platform.

### What to share, three tiers

| Tier | Share? | What | Why it's safe |
|------|--------|------|---------------|
| **1, share on first duplication** | ✅ now | TypeScript DTO/types, **Zod schemas**, domain constants/enums, pure formatters (money PLN, dates, phone), API **endpoint path builders**, React Query **query-key factories** | Pure TS, zero platform/framework imports, identical on both sides |
| **2, share only once it clearly pays** | ⚠️ later | Platform-agnostic React Query **hooks** (with the fetch client injected per platform), validation/business rules that outgrow a single schema | Shareable but adds indirection; wait until the same hook exists on both sides |
| **3, never share** | ❌ | UI components, styling, navigation, the **HTTP client itself** (web = `drively_*` cookies via `proxy.ts`; mobile = `Authorization: Bearer` + SecureStore), platform APIs | Fundamentally platform-specific |

**Design tokens are a special case** (see §2): the web keeps token values *only* as
CSS variables in `apps/web/src/app/globals.css`, nothing importable today. For now,
**transcribe** the values into mobile's `tailwind.config.js` (a one-time copy, done in
PR 1). Only build a shared `@drively/tokens` data package once keeping two copies in
sync actually hurts (a real second edit, not a hypothetical). `ponytail:` one-time
copy now; single-source package when drift bites.

### How a shared lib works in THIS monorepo

- Location: `libs/**` (already in `pnpm-workspace.yaml`; `libs/` is reserved and empty). One package per domain, e.g. `libs/shared/types`, `libs/shared/validation`.
- Each is a real pnpm workspace package: its own `package.json` (name `@drively/<x>`), consumed via the `workspace:*` protocol and a TS path alias in each app's `tsconfig.json` (there is no root tsconfig, wire the path in `apps/mobile/tsconfig.json` and `apps/web/tsconfig.json` as needed).
- **Framework-free rule (non-negotiable):** a shared lib must not import `react-dom`, `react-native`, `next`, or any Expo/DOM API. Pure TS (+ `zod`, +at most `react`/`@tanstack/react-query` for Tier-2 hooks). If it needs a platform API, it doesn't belong in `libs/`.
- Nx tags enforce direction: tag shared libs `scope:shared` (importable by both apps); `apps/mobile` is `scope:mobile`, `apps/web` is `scope:web`, and those two never import each other. Give each lib a `check` target (typecheck + prettier), like the apps.

### The extraction trigger

Do **not** pre-build `libs/shared/*`. The trigger is concrete: **the moment a mobile
screen needs a type/schema/util that already exists in `apps/web`** (or vice-versa),
extract *that one thing* to `libs/shared/<domain>` and import it from both. First
likely candidates: the auth `User` type + `loginSchema` (already duplicated between
`apps/web` and `apps/mobile/src/lib/auth/schemas.ts`), then per-feature response
schemas as each screen lands. Extraction is itself a small PR.

---

## 3. Mobile engineering rules (enforce in every PR)

- **Routing**: Expo Router, file-based. Main authenticated area uses a **bottom Tab navigator** (`app/(app)/(tabs)/`). Keep route groups gating auth as they are.
- **Styling**: NativeWind `className` on core RN components; `style` on third-party ones (e.g. `SafeAreaView`). Pull colors/spacing from the Tailwind theme, never hard-coded hex in components.
- **Lists**: `FlatList`/`FlashList` with `keyExtractor` for any list that can grow, never `.map()` inside a `ScrollView`.
- **Every screen handles four states**: loading (skeleton/spinner), empty (`EmptyState`), error (retry), and data. No screen ships with only the happy path.
- **Server state** via React Query; **validate every backend response with Zod** at the feature boundary (`src/features/<x>/api.ts`). **Form state** via React Hook Form + Zod.
- **Accessibility**: touch targets ≥ 44px, `accessibilityLabel`/`accessibilityRole` on interactive elements, `hitSlop` on small controls, forms wrapped in `KeyboardAvoidingView` (as `login.tsx` already does).
- **Structure**: one component per file; screens stay thin (compose feature components). Route files in `app/`, everything else in `src/`. Feature code in `src/features/<feature>/` (`api.ts`, `components/`, local `schemas.ts`). Shared primitives in `src/components/ui/`.
- **Secrets**: only `EXPO_PUBLIC_*` (inlined into the bundle). Never commit or echo a secret.
- **Polish** UI strings; **English** code comments and test names
  (`docs/development/language-convention.md`); ASCII in identifiers.

---

## 6. Definition of done + verification (per PR)

A PR is ready to open only when, from `apps/mobile`:

```bash
pnpm typecheck                         # tsc --noEmit, clean
pnpm format:check                      # prettier, clean
npx expo-doctor                        # all checks pass
npx expo export --platform android     # bundles with no unresolved modules
```

`expo export` is the integration test `tsc` can't do, it catches Metro/pnpm module
resolution gaps (the css-interop / metro-runtime class of bug). Run it every time.
Where the PR has real runtime surface (a new screen/flow), also drive it via `/verify`
or note a manual Expo Go check. On the Android emulator that check is scripted by
`scripts/claude/android-drive.mjs`, which dumps the screen through `uiautomator`,
finds an element by its text, taps, types, screenshots and resizes; the usage lines
at the top of the file list the commands, and Playwright has no reach into a native
screen, so this is the only way a mobile task gets an assertion on what rendered. Then `/code-review` the diff and address findings
before opening the PR.

If a new dependency is a NativeWind/Expo peer that pnpm's isolated store hides from
Metro (e.g. `react-native-*` peers), add it as a **direct** dep of `apps/mobile`,
see the build-gotchas in `apps/mobile/CLAUDE.md`.

---
