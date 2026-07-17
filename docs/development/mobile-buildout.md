# Mobile buildout — a design-system-aligned, PR-by-PR playbook

This document is a **technical mobile playbook**, not the product queue. Select
work only from `docs/backlog/launch-2026.md`, then use the matching stack below to
implement the assigned mobile slice one small PR at a time. The playbook explains
web/mobile sharing, native adaptation, testing and review boundaries.

Read first, every session: `PRODUCT.md`, `DESIGN.md`, the assigned canonical
`L26-*` item, this file, `apps/mobile/CLAUDE.md`, `apps/web/CLAUDE.md`, and root
`CLAUDE.md`. Ponytail mode is always on (lazy = the smallest thing that works).

---

## Scope update — approved multi-role buildout (2026-07)

Phase 1 (§5 roadmap, learner MVP through PR 9B) is **complete**. The approved
go-forward scope is broader and changes the process. When they conflict, the rules
in this section win:

1. **Two audiences, not one.** Mobile now serves both **learners/course participants**
   and **school employees**. Navigation and actions for staff are derived from actual
   backend **permission keys** (`canViewX` / `canManageX`, see
   `docs/development/permissions.md`), not coarse role names. The backend stays the
   single source of truth for memberships, permissions, eligibility, and state
   transitions — mobile never builds a second permission system, and hiding a button
   never substitutes for backend authorization.
2. **Multi-school.** A user may belong to several schools and must be able to select an
   active school; handle removed / inactive / pending memberships.
3. **Driver Zone is out of scope.** The entire `strefa-kierowcy` / Driver Zone module
   will be redesigned separately. Do not build or port it here; touch it only to avoid
   regressions from shared code.
4. **Discovery is redesigned, city-first.** The future discovery flow is based on the
   **public city-first school search** (`docs/features/public-school-search.md`), not
   the current authenticated dashboard search. Never show a flat nationwide list by
   default.
5. **Stacked PRs, about 20 per night run, with a fresh coordinator per task.** Work
   proceeds as multiple logical stacks (A–I), each a chain of small stacked PRs.
   Before starting a task, reserve capacity for its exact slice count. Continue
   until its final slice; never normally stop after an intermediate PR such as
   `1/3`. The outer runner discards that coordinator context before starting the
   next task. Never merge — the user reviews and merges.

The ordered roadmap lives in `docs/backlog/launch-2026.md`. The **"Phase 2 —
multi-role stacks"** section at the bottom is a capability map and historical
delivery record. It does not override the canonical order. §1–§3 (code-sharing
tiers, design system, engineering rules) still apply unchanged.

---

## 0. How each session works

1. Read the assigned item in `docs/backlog/launch-2026.md`, then cross-check its
   claimed state with routes, API, tests and merged PRs.
2. Map the `L26-*` item to the relevant capability below. Do not pick the next
   unchecked mobile item unless the canonical backlog assigns it. If the slice is
   bigger than 400 changed non-generated lines, split it into reviewable, working
   increments.
3. Create a branch, build the slice, verify (§6), and open a PR of at most 400
   changed non-generated lines (§4). Return a durable result so the coordinator can
   continue with the next safe stacked PR of the same task. The outer night runner
   targets about 20 PRs across fresh task-level coordinator sessions and does not
   start a stack that cannot fit in the remaining capacity. The user reviews and
   merges later; do not merge yourself.
4. Update the canonical `L26-*` status and this capability map in the same PR.
5. Return only the compact durable result. Each slice already runs in a fresh
   worker context; do not copy diffs, full logs or earlier task history forward.

Use agents for focused work only. Use **sonnet** for mechanical exploration and
implementation, and reserve the top model for tricky integration; do not trade
quality for context savings. Use the skills: `ponytail` always, `/code-review`
before opening a PR, `/verify` when the PR has runtime surface, `/simplify` if a
diff feels heavy.

---

## 1. Research — sharing code between the web panel and the mobile app

### The hard constraint

**React Native and React DOM do not share UI primitives.** `<div>`/`<button>`/CSS
render nothing in RN; `<View>`/`<Pressable>`/StyleSheet render nothing on web. The
web panel is Next.js + shadcn/Radix + Tailwind 4 (CSS-first); mobile is Expo + RN +
NativeWind + Tailwind 3 (JS config). **UI components are therefore rebuilt per
platform, not shared 1:1.** Chasing a single universal component layer (react-native-web
+ Tamagui/gluestack) would mean rewriting the whole web app — not worth it. YAGNI.

So we share the **non-visual** layers and keep UI per-platform.

### What to share — three tiers

| Tier | Share? | What | Why it's safe |
|------|--------|------|---------------|
| **1 — share on first duplication** | ✅ now | TypeScript DTO/types, **Zod schemas**, domain constants/enums, pure formatters (money PLN, dates, phone), API **endpoint path builders**, React Query **query-key factories** | Pure TS, zero platform/framework imports — identical on both sides |
| **2 — share only once it clearly pays** | ⚠️ later | Platform-agnostic React Query **hooks** (with the fetch client injected per platform), validation/business rules that outgrow a single schema | Shareable but adds indirection; wait until the same hook exists on both sides |
| **3 — never share** | ❌ | UI components, styling, navigation, the **HTTP client itself** (web = `drively_*` cookies via `proxy.ts`; mobile = `Authorization: Bearer` + SecureStore), platform APIs | Fundamentally platform-specific |

**Design tokens are a special case** (see §2): the web keeps token values *only* as
CSS variables in `apps/web/src/app/globals.css` — nothing importable today. For now,
**transcribe** the values into mobile's `tailwind.config.js` (a one-time copy, done in
PR 1). Only build a shared `@drively/tokens` data package once keeping two copies in
sync actually hurts (a real second edit, not a hypothetical). `ponytail:` one-time
copy now; single-source package when drift bites.

### How a shared lib works in THIS monorepo

- Location: `libs/**` (already in `pnpm-workspace.yaml`; `libs/` is reserved and empty). One package per domain, e.g. `libs/shared/types`, `libs/shared/validation`.
- Each is a real pnpm workspace package: its own `package.json` (name `@drively/<x>`), consumed via the `workspace:*` protocol and a TS path alias in each app's `tsconfig.json` (there is no root tsconfig — wire the path in `apps/mobile/tsconfig.json` and `apps/web/tsconfig.json` as needed).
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

## 2. The design system to mirror (extracted from `apps/web`)

Put these into `apps/mobile/tailwind.config.js` `theme.extend` in **PR 1**. Values are
hex (safe for RN + Tailwind 3; the web source is OKLCH). **Light theme first** — dark
values are captured for the later dark-mode PR, not PR 1 (YAGNI).

### Semantic colors (light)

| Token | Hex | Use |
|-------|-----|-----|
| `background` | `#F2F6FB` | screen background |
| `foreground` | `#1F2A37` | primary text |
| `surface` / `card` | `#FFFFFF` | cards, sheets |
| `primary` | `#0E6CCA` | brand actions, links |
| `primary-foreground` | `#FFFFFF` | text on primary |
| `primary-hover` | `#0D63BA` | pressed primary |
| `secondary` | `#23497F` | secondary brand (navy) |
| `muted` | `#E7ECEF` | subtle fills |
| `muted-foreground` | `#4B5563` | secondary text |
| `border` / `input` | `#B1B5B9` | borders, inputs |
| `ring` | `#0E6CCA` | focus ring |
| `destructive` | `#DC2626` | errors, destructive |
| `success` | `#15803D` | success |
| `warning` | `#E39228` | warning text; bg `#FEF3C7` |
| `info` | `#0E6CCA` | info text; bg `#E7ECEF` |

Dark-theme equivalents (for the dark-mode PR): background `#0B1628`, foreground
`#DDE6F5`, surface `#12233E`-ish, border `~#33465e`, muted-foreground `~#8aa0bd`,
primary unchanged. Web dark mode is **class-based** (`next-themes` `.dark`), not OS
media query — mirror with NativeWind `dark:` + a manual toggle (default to OS via
`useColorScheme`), when that PR comes.

### Radius, typography, spacing

- **Radius** (base 16px): `sm` 4, `md` 8, `lg` 16, `xl` 24. Cards default to `lg`+border+subtle shadow.
- **Fonts**: `Manrope` (body), `Archivo` (headings/display). Load via `@expo-google-fonts/*` + `expo-font` in PR 1. **Only weights 400 and 700 exist** — the web bans every other weight (`font-normal` / `font-bold` only). Enforce the same on mobile: never `font-medium`/`font-semibold` etc.
- **Type scale** (px): xxs 10, xs 12, sm 14, base 16, lg 20, xl 24, 2xl 32, 3xl 48. Line-height 150% up to 2xl, tighter for display.
- **Spacing**: standard Tailwind scale — no custom values.

### Component conventions to carry over

- **No native pickers.** Web forbids native `<select>`/date/time and uses `form-fields/*` adapters. On mobile, build equivalent adapters (a styled select sheet, a date picker) rather than dumping raw platform pickers into forms — same principle: controlled, accessible, on-brand.
- **Icons are always wrapped** (web: `IconText`, `BgIcon`, `Badge`, `Spinner` — each applies `shrink-0`). Build the mobile equivalents; no bare icons floating in flex rows.
- **`EmptyState`** is the single shared empty-list component (don't hand-roll). Mirror it.
- **`Badge`** auto-picks a status icon per variant (success→check, warning→info, destructive→x, pending→clock). Mirror that default-icon-per-status behaviour.
- **`MetricTile` + grid** is the standard KPI/stat pattern for the dashboard.
- **Button micro-interaction**: web buttons "lift" on hover and settle on active. Optional parity on mobile via a small press scale/opacity (Reanimated), gated so it respects reduce-motion. Nice-to-have, not required for a first pass.

---

## 3. Mobile engineering rules (enforce in every PR)

- **Routing**: Expo Router, file-based. Main authenticated area uses a **bottom Tab navigator** (`app/(app)/(tabs)/`). Keep route groups gating auth as they are.
- **Styling**: NativeWind `className` on core RN components; `style` on third-party ones (e.g. `SafeAreaView`). Pull colors/spacing from the Tailwind theme, never hard-coded hex in components.
- **Lists**: `FlatList`/`FlashList` with `keyExtractor` for any list that can grow — never `.map()` inside a `ScrollView`.
- **Every screen handles four states**: loading (skeleton/spinner), empty (`EmptyState`), error (retry), and data. No screen ships with only the happy path.
- **Server state** via React Query; **validate every backend response with Zod** at the feature boundary (`src/features/<x>/api.ts`). **Form state** via React Hook Form + Zod.
- **Accessibility**: touch targets ≥ 44px, `accessibilityLabel`/`accessibilityRole` on interactive elements, `hitSlop` on small controls, forms wrapped in `KeyboardAvoidingView` (as `login.tsx` already does).
- **Structure**: one component per file; screens stay thin (compose feature components). Route files in `app/`, everything else in `src/`. Feature code in `src/features/<feature>/` (`api.ts`, `components/`, local `schemas.ts`). Shared primitives in `src/components/ui/`.
- **Secrets**: only `EXPO_PUBLIC_*` (inlined into the bundle). Never commit or echo a secret.
- **Polish** UI strings and comments; ASCII in code.

---

## 4. Workflow rules (hard constraints)

- **Ponytail full** on all code. Climb the ladder before writing: does it need to exist? is it already in the repo? stdlib/native/existing-dep before new code? Mark deliberate corners with `ponytail:` comments.
- **One slice per branch.** Branch name: `feat/mobile-<slug>` (or `fix/`, `chore/`, `refactor/`). Branch off `main`.
- **PR/code-review scope ≤ 400 changed non-generated lines** (additions +
  deletions, excluding lockfile/configured generated paths). If a screen is bigger,
  split: PR A = data layer (schema, `api.ts`, query hook), PR B = UI. State the
  split in the PR body.
- **Merge only after the user approves.** Open the PR with `gh pr create`, then STOP. Never merge, never `--admin`, never push to `main`.
- **Conventional Commits without AI attribution.** Never add `Co-Authored-By` or
  another AI authorship trailer to a commit or PR.
- **Verify before opening the PR** (§6). Paste the verification results into the PR body.
- **PR body in Polish** (keep commands and code symbols unchanged):
  ```
  ## Cel
  <jeden akapit: jaki ekran/slice powstaje i jaki widok webowy odwzorowuje>
  ## Zgodność z design systemem
  <użyte tokeny, typografia i komponenty; świadome odstępstwa>
  ## Kod współdzielony
  <elementy przeniesione do libs/shared albo "brak">
  ## Testy
  - tsc --noEmit: ✓
  - prettier --check: ✓
  - expo-doctor: N/N ✓
  - expo export (android): ✓ bundled
  - /verify lub informacja o teście na urządzeniu: <...>
  ## Rozmiar diffu: <n> (bez lockfile)
  ```
- **Keep handoffs compact.** Do not copy diffs, full logs, or unrelated history
  into the next worker. Task-level coordinators are fresh processes.

---

## 5. Roadmap — Phase 1, learner MVP (COMPLETE)

Phase 1's learner MVP is finished. Its two trailing items were carried into the
active Phase 2 roadmap, where their real status lives — PR 7 (Powiadomienia)
shipped as Stack C C01–C02, and PR 8 (Profil) is still open as Stack C C03–C06.
The go-forward work is the Phase 2 multi-role roadmap at the bottom of this file.
Kept here as history.

Tick items **in the PR that ships them**. Split any item that would exceed 400
changed non-generated lines.

- [x] **PR 1A — Design-token foundation.** Transcribe §2 colors/radius/type into `tailwind.config.js` `theme.extend` (single-sourced in `src/theme/tokens.json`); load Manrope + Archivo (`@expo-google-fonts`); build base primitives in `src/components/ui/`: `Screen` (SafeArea + bg), `Text`/`Heading` (font + weight-locked), `Button` (primary/secondary/outline/ghost/destructive × sizes), `Card`, `Badge` (status-icon defaults). Retrofit the account screen onto them. *(Historically split from PR 1 for reviewability; `Field` + `login.tsx` retrofit are PR 1B — shipped where their consumer lands.)*
- [x] **PR 1B — `Field` primitive + retrofit `login.tsx`.** Build `Field` (label + error, wraps inputs) + a token-styled `Input` (focus-ring border) and retrofit `login.tsx` onto the primitives (`Screen`/`Field`/`Input`/`Button`/`Heading`/`Text`, token colors).
- [x] **PR 2 — App shell.** Bottom Tab navigator (`app/(app)/(tabs)/`) with the primary sections (Home, Kursy, Teoria, Powiadomienia, Profil) as tabs; placeholder screens using `EmptyState`. Move the current account screen under Profil. *(Also added the `EmptyState` primitive.)*
- [x] **PR 3A — Home dashboard: welcome header + theory progress.** `MetricTile` primitive + `src/features/theory/api.ts` (license-categories + summary, Zod-validated) wired into the Home tab: welcome header + theory `MetricTile`s (solved questions, accuracy, mock exams), with loading/error/data states.
- [x] **PR 3B — Home dashboard: driving progress + quick actions.** Added the driving-progress `MetricTile` (primary course derived like web `findPrimaryCourse`, reusing `features/courses/api.ts`) and an always-visible quick-actions section (Teoria/Kursy shortcuts routing to the tabs).
- [x] **PR 4 — Moje kursy (list)**: enrolled courses list (`FlatList`) with per-card status badge, practice-progress bar, and next-lesson banner; loading/error/empty/data states. `src/features/courses/api.ts` holds a **list-only subset** of the course schema (Zod strips the rest). *(libs/shared extraction deferred: the web `myCourseSchema` is 308 lines entangled with exam/lesson/raw-transform machinery — extract the shared shape when the course-detail screen (PR 5) needs the same fields, not a list subset. See §1 trigger.)*
- [x] **PR 5 — Course detail (overview / "Przegląd").** Tap a course card → `app/(app)/kurs/[uuid].tsx` (pushed on the `(app)` stack, native header for back). Read-only overview mirroring the web `[uuid]/page.tsx`: hero (label/school/status/start date), next-lesson card, progress rows (theory/practice/first-aid), instructor (assigned badge + tel:), payment status/amount, school contact (tel:/mailto:). `features/courses/api.ts` gains an **overview-only subset** (`myCourseDetailSchema` + `fetchMyCourse`); Zod strips lessons/exams/chat/proposals. *(libs/shared extraction still deferred — the web `myCourseSchema` is entangled with web-only transforms (`createRawSchema`/`dateTimeSchema`/exam+lesson sub-schemas) and mobile needs a differently-validated subset, so there is no 1:1 shape to dedup. Extract when a shape is genuinely shared identically, per §1.)*
- [x] **PR 5C — Course detail: Egzaminy (exams).** Overview → `app/(app)/kurs/[uuid]/egzaminy.tsx` (the overview moved to `[uuid]/index.tsx`; sub-areas are pushed screens off the `(app)` stack, not a top-tab bar — lazy, avoids a `@react-navigation/material-top-tabs` dependency). Read-only exam list (`FlatList`, four states) mirroring the web exams data: kind/type, status badge, scheduled date, theory-points / practical pass-fail result, result note. `features/courses/api.ts` gains a read-only `courseExamSchema` subset + `fetchCourseExams` (the `{ items, ...counts }` response is unwrapped to `items`).
- [x] **PR 5B — Course detail: Jazdy (read-only agenda).** The "Najbliższa jazda" card on the overview opens `app/(app)/kurs/[uuid]/jazdy.tsx`: an upcoming-lessons agenda (`SectionList` grouped by day, four states) from the existing `calendar/range/` feed. The backend pre-computes each event's `tone`/`statusLabel`/times, so the client just renders (tone → token-color status dot). Single request (`today..+30`, within the endpoint's 31-day cap); lessons only (bookable slots filtered out). `features/courses/api.ts` gains `fetchCourseLessons` — returns `null` when the calendar is unavailable (no assigned instructor → 400/403/404, mirroring the web fallback) so the screen shows a distinct "niedostępny" state. *(Booking mutations — reserve/reschedule/cancel — deferred to a later PR; this is read-only.)*
- [x] **PR 5D — Course detail: Wiadomości (chat).** Overview → `app/(app)/kurs/[uuid]/wiadomosci.tsx`: message thread (inverted `FlatList`, own/staff bubbles) + a composer gated by the payload's `canSend`, wrapped in `KeyboardAvoidingView`. Opening the thread marks it read (best-effort). `features/courses/api.ts` gains `fetchCourseChat` / `sendCourseChatMessage` / `markCourseChatRead` over `my-courses/{uuid}/chat/`; send invalidates the chat query to refetch. Course detail (overview + Egzaminy + Jazdy + Wiadomości) is now complete.
- **PR 6 — Teoria** (the full web module, ported in reviewable slices). The license category scopes every screen (`license_category` query param, carried between mobile screens as a route param). The paywall reads `GET /api/v1/payments/access/` → `theory` (`hasTheoryAccess` gates unlimited practice; `canCreateExamSession` / `freeExamAttemptsRemainingToday` gate the daily mock exam). The Teoria tab owns a nested stack (`(app)/(tabs)/teoria/`) so sub-screens push with a native header and clean `/teoria/...` paths.
  - [x] **PR 6A — Theory foundation + hub + history.** `features/theory/api.ts` gains `fetchTheoryAccess` (payments-access gate, locked fallback), `fetchExamAttempts`, and the access/attempt schemas (alongside the existing license-categories + summary from PR 3A). Tab → nested stack: hub (`index.tsx`) with license-category picker, progress card, paywall/free-limit card, and an exam-history preview → full history screen (`historia.tsx`). `formatDuration` added to `lib/date`. *(Upsell is informational — no mobile checkout/web-origin yet; wire when payments land.)*
  - [x] **PR 6B — Practice engine + Szybka powtórka + Twoje błędy.** Shared `PracticeQuiz` (question card + media, answer select, submit → `PracticeAnswerResult`) with two behaviours — summary (answer all → final review) and feedback (per-answer explanation, `shouldDrop` removes the question). `PracticeScreen` wraps it with the paywall gate (checks `hasTheoryAccess` before fetching, since the endpoints 403 for free users), states, and hub-refresh-on-leave. Routes `teoria/powtorka` (`quick-review/`, summary) + `teoria/bledy` (`mistakes/`, feedback, drop on `resolved`); hub gains disabled-aware entry cards. *(Images render; video noted web-only — no expo-video yet.)*
  - [x] **PR 6C — Kategorie.** Category grid (`teoria/kategorie`, `categories/` with per-user progress + iconColor accent) + per-category quiz (`teoria/kategorie/[categoryId]`, `categories/{id}/questions/`, reuses the 6B `PracticeScreen` in feedback mode, drop on `isCorrect`). Hub gains a "Nauka z kategorii" entry card. Gated by `hasTheoryAccess`.
  - [x] **PR 6D — Egzamin próbny.** Server-authoritative exam session (`exam-sessions/`): `useExamSession` hook tracks the payload, ticks a countdown off the server deadlines (clock-skew corrected via `serverNow`), and force-submits an empty answer when a question/global deadline passes; resyncs on 409 stale-question. Active sessionId persisted in SecureStore (per license category) so an interrupted exam resumes rather than burning another free attempt. Start screen (explicit start — no auto-create), `ExamRunner` (read/answer phases), `ExamResultView` (result + per-question review). Gated by `canCreateExamSession`. Teoria module (hub + history + powtórka + błędy + kategorie + egzamin) now complete.
- [x] **PR 7 — Powiadomienia**: notifications grouped by date, unread count, filter. Shipped as Stack C **C01–C02** (`powiadomienia.tsx` + `features/notifications`), not as a standalone PR 7; this line was left stale in the Phase 2 rewrite.
- [ ] **PR 8 — Profil**: account details + security + preferences + logout (tabbed/sectioned). Not shipped in Phase 1; carried into the active roadmap as Stack C **C03–C06** (still open). Today `profil.tsx` is only the read-only account screen (PR 1A/PR 2) + theme toggle (PR 9B) + staff entry (A07).
- [x] **PR 9A — Dark mode foundation (follows the OS).** Semantic colors now resolve through CSS variables (`global.css` `:root` / `.dark:root`, channels mirroring `src/theme/tokens.json` `colors` / `colorsDark`); `tailwind.config.js` maps each token to `rgb(var(--color-*) / <alpha-value>)` and sets `darkMode: 'class'`. `className` colors swap automatically; the raw hex the RN primitives pass to non-className props (icons, spinners, placeholder, tab bar, status dots) routes through a new `useThemeColors()` hook (light/dark off `useColorScheme`). Native stack headers + card background themed in `(app)/_layout.tsx`; `StatusBar` → `auto`. `colorScheme` defaults to the OS, so dark mode is live without a toggle yet.
- [x] **PR 9B — Dark mode toggle.** A Profil control (Jasny / Ciemny / System) via NativeWind `setColorScheme`, persisted (SecureStore) and applied on launch.
- **Deferred (only on explicit ask):** `szkoly` staff panel, `platnosci`, full `kalendarz`, native social login (needs a backend token-exchange endpoint), push, offline.

---

## 6. Definition of done + verification (per PR)

A PR is ready to open only when, from `apps/mobile`:

```bash
pnpm typecheck                         # tsc --noEmit — clean
pnpm format:check                      # prettier — clean
npx expo-doctor                        # all checks pass
npx expo export --platform android     # bundles with no unresolved modules
```

`expo export` is the integration test `tsc` can't do — it catches Metro/pnpm module
resolution gaps (the css-interop / metro-runtime class of bug). Run it every time.
Where the PR has real runtime surface (a new screen/flow), also drive it via `/verify`
or note a manual Expo Go check. Then `/code-review` the diff and address findings
before opening the PR.

If a new dependency is a NativeWind/Expo peer that pnpm's isolated store hides from
Metro (e.g. `react-native-*` peers), add it as a **direct** dep of `apps/mobile` —
see the build-gotchas in `apps/mobile/CLAUDE.md`.

---

## 7. Kickoff (paste to start a session)

> Read `docs/development/mobile-buildout.md`, `apps/mobile/CLAUDE.md`, and
> `apps/web/CLAUDE.md`. Ponytail full. Pick the next unchecked roadmap item (§5),
> branch `feat/mobile-<slug>` off `main`, build it following §2–§3, keep the diff
> ≤400 changed non-generated lines, run the §6 verification, `/code-review`, tick the roadmap item in the
> same commit, then `gh pr create` and STOP for my review. Don't merge.

---

# Phase 2 — multi-role stacks (A–I)

This is the active roadmap. It supersedes the §5 checklist above (Phase 1 is done).
See the **Scope update** section near the top for the non-negotiables (permission-driven
staff nav, multi-school, Driver Zone excluded, city-first discovery).

## Stacked-PR workflow (amends §4)

- **Branch names:** `claude/mobile-<stack><number>-<short-slug>` — e.g.
  `claude/mobile-a01-test-foundation`, `claude/mobile-b01-practice-engine`.
- **Stacking:** the first PR of a stack branches from `main` (or the stated foundation
  branch); every later PR branches from the immediately preceding branch in that stack,
  and its GitHub PR **base** is that preceding branch, so each diff shows only its own
  change. Feature stacks B–H branch from the final stable A-stack branch unless a more
  specific parent is named.
- **Never rebase or force-push a stack.** If an earlier PR needs a fix after children
  exist, add a forward fix PR — do not rewrite history.
- **400 changed non-generated lines per PR/code review** is the hard ceiling
  (excl. lockfiles/configured generated paths); target 250–350.
  Split by API layer, shared engine, screen, mutation, tests.
- **Never merge; target about 20 PRs per night run and finish the active task.**
  Every complete task gets a fresh coordinator process. Determine the exact slice
  total and reserve room for the full task before its first PR. Do not start a stack
  that cannot fit, and never voluntarily stop after an intermediate slice such as
  `1/3`. A user stop, safety failure, or genuine blocker is an explicit exception.
  The user merges later.
- **No AI authorship trailer:** never add `Co-Authored-By` or equivalent attribution
  to a commit or PR.
- **PR titles** are concise English Conventional-Commit style; **PR descriptions are in
  Polish** using the template in the overnight prompt (`## Cel`, `## Zakres zmian`,
  `## Odpowiednik w panelu webowym`, `## API i uprawnienia`, `## Adaptacja do mobile`,
  `## Zależności w stosie`, `## Testy` table, `## Ryzyka i ograniczenia`,
  `## Decyzje do przeglądu`, `## Rozmiar diffu`). Never hide failed/skipped checks.
- **Verification** per §6, plus `pnpm --dir apps/mobile test` once the test script
  exists. Native manual verification is **NOT AVAILABLE** (no emulator/sim/device) — never
  claim it. Backend/web changes run their Nx checks (full backend suite for auth,
  permissions, payments, migrations, school ops, shared contracts).

## Demo accounts for mobile multi-role testing

`seed_demo_data` provides useful multi-role accounts, but it is **not yet a safe
real-only/demo boundary**: the current orchestration can attach synthetic workflow
data to profiles representing real schools. Canonical tasks `L26-DATA-01` through
`L26-DATA-06` must fix opt-in, provenance and cleanup before the data is treated as
demo-ready. Until then use it only in local development, never as public/production
data. All accounts use
password `StrongPass123!` on `@drively.com` (local dev credentials, not secrets).
Two schools exist: **AUTOWERA** (Warszawa, full data) and **OSK Bulwar**
(secondary). Use these when exercising a mobile flow:

| Scenario | Account |
|---|---|
| Learner only (no school-work entry / no-school state) | `new@drively.com`, `enrolled@drively.com` |
| Instructor (limited permissions) | `instructor@drively.com` |
| Multi-school instructor (school switcher shows 2) | `instructor-two-schools@drively.com` |
| Office worker (mixed view perms + `canManageDocuments`) | `school-office@drively.com` |
| Manager / owner (all permissions) | `manager@drively.com`, `owner@drively.com` |
| Learner **and** full-permission staff | `student@drively.com`, `passed@drively.com` |
| Pending staff join request | `candidate@drively.com`, `passed@drively.com` |

Related demo data (already seeded): vehicles (incl. in-service), enrollments,
~500 lessons over a rolling window, student documents (PKK/medical/etc. with
pending/rejected), exams (scheduled/passed/cancelled), payments (checkout,
refunds, complaints, pending retry), and notifications.

## Roadmap checklist (tick in the shipping PR)

### Stack A — roadmap, testing, multi-role foundation (base chain: main → A00 → A01 → …)
- [x] **A00** — Expand this roadmap for the approved multi-role scope, stacked-PR process, Driver Zone exclusion, city-first discovery, testing policy, overnight continuation.
- [x] **A01** — Mobile unit-test foundation (`jest-expo` config + `test` script + a pure-util smoke test).
- [x] **A02** — RN testing helpers (RNTL + react-test-renderer, `renderWithProviders`, in-memory SecureStore mock, `.mjs` transform, `@/test` barrel, representative render + session tests).
- [x] **A03** — API/test infra (`mockFetch`/`fakeResponse` fetch mocks, `renderHookWithProviders`, `parseFixture` Zod helper, and a representative `apiFetch` suite covering happy/error/401-refresh).
- [x] **A04** — Shared mobile data primitives: `useAuthErrorSignOut(error)` (the sign-out-on-AuthError effect that was copy-pasted in 7 screens) + `fetchValidated(schema, path)` (the `apiFetch().then(parse)` fetcher pattern), both tested and retrofitted. *(Deferred, no real duplication yet: paginated `{count,next,results}` parser — first consumer is C01 notifications; query-key factory — add when invalidation drift actually bites; theory screens still lack auth sign-out — tracked for I05.)*
- [x] **A05** — School memberships + permission contract: `lib/permissions/workPermissions` (35 keys mirrored from backend `permissions.py`, normalizing Zod schema, `hasPermission`/`hasAnyPermission`/`hasAllPermissions`) + `features/memberships/api` (`schoolMembershipSchema` + `fetchMyMemberships` over `GET /schools/memberships/`, active-only). Tested. *(Membership detail schema deferred to D01 where the school-work home renders it.)*
- [x] **A06** — Active-school context: `ActiveSchoolProvider` (mounted in `(app)/_layout`) fetches memberships, persists/restores the selected school in SecureStore, recovers to the first when the persisted one was removed, exposes `useActiveSchool()` with `loading`/`no-school`/`error`/`ready`. Tested (default/persist/recover/no-school/switch).
- [x] **A07** — Role/permission-aware app shell: `lib/permissions/sections` (`canAccessSchoolSection`, backend-aligned) + `features/schoolWork/sections` (permission-gated nav areas) + a school-work entry in Profil (staff-only) → `/szkola` hub listing accessible sections, with a permission-guarded `[section]` placeholder for unbuilt areas. Learner tabs untouched. Permission logic tested.
- [x] **A08** — School switcher + access states: `SchoolSwitcher` (single school → plain header; multiple → tap-to-switch modal picker with active check, persisted). No-school / denied (no accessible sections) / stale-membership recovery were delivered by A06/A07; this completes the switching UX. *(Pending-membership: the backend exposes no current-user "my pending join requests" read endpoint — only a manager-facing list + a create — so a persistent pending indicator is deferred with the join-by-code flow; documented as a decision.)*
- [x] **A09** — Operational UI primitive: `QueryState` (loading → error+retry → content), extracted from the block copy-pasted across ~8 screens and retrofitted into 5 (kursy, profil, kurs overview, egzaminy, jazdy). *(Ponytail: the rest of A09's list — filter sheet, section header, confirmation flow, date/time adapters — has no consumer yet, so per repo rule 11 each ships with the first screen that needs it, not speculatively.)*
- [x] **A10** — Mobile multi-role fixtures/accounts documented. The existing seed
  covers the personas needed by the current mobile tests, but richer volume and a
  safe real-only/synthetic boundary are not complete. Those product-level gaps are
  tracked by canonical `L26-DATA-01` through `L26-DATA-06`; A10 must not be cited as
  evidence that the overall seed is production-safe.

### Stack B — learner theory (base: final A-stack branch)
- [x] **B01** Practice engine data model + tests · [x] **B02** Shared practice UI · [x] **B03** Szybka powtórka · [x] **B04** Twoje błędy · [x] **B05** Category list + progress · [x] **B06** Category quiz · [x] **B07** Mock-exam session API/state · [x] **B08** Mock-exam runner · [x] **B09** Mock-exam result + review.
  > Delivered in Phase 1 PRs 6A–6D. Remaining theory work is catalog
  > versioning/licensing/offline (`L26-THEORY-L01`–`L26-THEORY-L05`) and optional
  > post-pilot SRS (`L26-THEORY-01`), not a second implementation of Stack B.

### Stack C — learner account, notifications, courses, bookings, payments (base: final A-stack branch)
- [x] **C01** Notifications list + unread — `features/notifications` (Zod schema mirroring the backend inbox, unknown-type→`system` fallback, `fetchNotifications`), date grouping (Dziś/Wczoraj/7/30/starsze, device-local), `NotificationCard` (status icon/color + unread marker), and the Powiadomienia tab as a grouped `SectionList` with unread-count badge, pull-to-refresh, and loading/error/empty states. Read-only (mark-read + filters are C02). Tested (grouping, schema fallback, fetch). · [x] **C02** Notification actions + filters — `fetchNotifications(status)` (`status=unread|read` query, `all` omitted), `markNotificationRead(uuid)` + `markAllNotificationsRead()` over the backend `.../{uuid}/read/` and `.../read-all/` endpoints, wired into the Powiadomienia tab: status filter chips (Wszystkie/Nieprzeczytane/Przeczytane), tap-an-unread-card to mark read, and a "mark all read" button — all via React Query mutations that invalidate the notifications query (unread count stays backend-authoritative). Tested (filter query param, both POST endpoints). *(Deferred: optimistic updates — invalidate-then-refetch is snappy enough; type/priority filters — the 25-type picker is a bigger UI with no clear demand yet.)* · [ ] **C03** Profile info · [ ] **C04** Profile photo · [ ] **C05** Account security · [ ] **C06** Preferences + account actions · [ ] **C07** Course formalities overview · [ ] **C08** Learner documents list · [ ] **C09** Document upload/replace · [ ] **C10** Full learner calendar · [ ] **C11** Available lesson slots · [ ] **C12** Book a lesson · [ ] **C13** Lesson proposals · [ ] **C14** Reschedule/cancel · [ ] **C15** Additional lessons + balances · [ ] **C16** Learner services · [ ] **C17** Payments overview · [ ] **C18** Payment operations + complaints · [ ] **C19** Safe checkout handoff.

### Stack D — school-work shell + instructor workflow (base: final A-stack branch)
- [x] **D01** School-work home shell — membership detail contract (the A05 deferral): `schoolMembershipDetailSchema` + `fetchSchoolMembershipDetail(uuid)` mirroring the backend `SchoolMembershipDetailSerializer` (`GET /schools/memberships/{uuid}/` — identity, address, rating, categories, registry verification, join code, permissions), and `SchoolHomeHeader` rendering a lean subset (name, address, "zweryfikowana w rejestrze" badge, rating, category pills). Wired into `szkola/index.tsx` above the section list via `QueryState`, so the profile enriches asynchronously while the permission-derived section nav renders immediately and a detail failure never blocks navigation. Tested (full-profile + populated-location parse, fetch URL). *(Deferred: contact/opening-hours/website/join-code/pass-rate rendering → their own screens; the full schema is validated now so D02/D03/G-stack reuse it.)* · [x] **D02** Employee dashboard contract — `schoolDashboardSchema` + `fetchSchoolDashboard(uuid)` over `GET /schools/memberships/{uuid}/dashboard/`, mapping only the manager KPI summaries (students/staff/vehicles/reviews) and letting Zod strip the rest of the large payload (lesson lists, finances, pricing, availability → their own screens). `DashboardSummary` renders permission-gated `MetricTile` cards, each gated by the SAME section-view permission the backend uses to populate-vs-zero that summary (no misleading "0" for areas the user can't view; a pure instructor sees none — their lesson dashboard is D03). Wired into `szkola/index.tsx` as its own `QueryState` between the header and the section nav, so a dashboard failure blocks neither. Tested (schema strip + fetch URL, permission gating renders the right cards). *(Deferred: latest reviews / announcements lists, finances chart, pricing card, instructor lesson cards → D03/E/F/G.)* · [x] **D03** Instructor dashboard — instructor "self" sections of the same dashboard payload: `schoolDashboardSchema` extended with `myTodayLessons`/`myPendingLessons` (compact projection of the 40-field `DrivingLessonSerializer` — only uuid/date/time/student/category/topic; Zod strips the action-flag fields for D05+). `InstructorDashboard` renders "Twój grafik": today's scheduled lessons as compact rows and past-scheduled lessons awaiting completion (both backend-capped at 6, shown as lists not totals). Home dashboard gate widened from summary-only to `canSeeSummary || canTeachLessons`, so an instructor (who sees no manager cards) still fetches and gets their lessons; both blocks render independently under the one `QueryState`. Tested (compact-lesson strip, today/empty/pending rendering). *(Deferred: `myStudents` count — backend-capped so not a true total, belongs to D15; full lesson cards + actions → D05/D06; `myStudents`/tomorrow/upcoming lists → their screens.)* · [x] **D04** Instructor calendar — week agenda at `szkola/zajecia` (concrete route overriding the `[section]` placeholder for the `zajecia` slug). `calendarApi` (`calendarEventSchema` — compact subset of the unified `SchoolCalendarEventSerializer`; `fetchSchoolCalendarRange(uuid, from, to)` over `.../calendar/range/`), `calendarAgenda` (Monday-based week math + `groupEventsByDay`, pure/tested), and the screen: Mon–Sun agenda with prev/next-week nav, events grouped by day (`formatDayHeader`), each a row with time, title, subtitle, tone-colored bar + statusLabel (tone→token color with neutral fallback). Backend scopes events to the caller's own calendar; deep-link guarded on the lessons section. Tested (week helpers, grouping, event-schema strip, fetch URL). *(Deferred: instructor picker (managers viewing others), bookable-slot management + creation → D14, legend, month view, per-event detail/actions → D05/D06.)* · [ ] **D05** Lesson details · [ ] **D06** Lesson status actions · [ ] **D07** Documentation form · [ ] **D08** Signatures · [ ] **D09** Lessons requiring completion · [ ] **D10** Corrections + audit · [ ] **D11** Weekly schedule · [ ] **D12** Absences/vacations · [ ] **D13** Additional availability · [ ] **D14** Bookable slot management · [ ] **D15** Assigned learners · [ ] **D16** Instructor messaging.

### Stack E — school learner management (base: stable school-work shell, prefer D02)
- [x] **E01** Learner list — `features/students` (`studentSchema` = list-card subset of the large `SchoolStudentListItemSerializer`, coercing the Decimal-string practice values, letting Zod strip instructor/payment/lessons/etc.; `fetchSchoolStudents(uuid)` over `.../students/`) + `StudentCard` (name, `kat. X · course`, practice done/required, next-lesson, enrollment-status badge) + `szkola/kursanci` screen: permission-guarded `FlatList` with pull-to-refresh and states. Concrete route overrides the `[section]` placeholder for the `kursanci` slug. Tested (Decimal-string coercion + strip, fetch URL, card render + status). *(Deferred: search/status/sort filters + load-more, learner detail card + progress/readiness/lessons/payment → E03+.)* · [ ] **E02** Pending/assignment queues · [ ] **E03** Learner course card · [ ] **E04** Progress + readiness · [ ] **E05** Practice-hour balance · [ ] **E06** Plan lesson from card · [ ] **E07** Propose instructor/time · [ ] **E08** Document queue · [ ] **E09** Approve/reject document · [ ] **E10** Exam list · [ ] **E11** Add/edit exam + result · [ ] **E12** Payment snapshot · [ ] **E13** Conversation list · [ ] **E14** Learner chat.

### Stack F — school lessons + operations (base: stable school-work shell)
- [ ] **F01** Lesson lists · [ ] **F02** Lesson details + actions · [ ] **F03** School calendar · [ ] **F04** Lessons requiring documentation · [ ] **F05** Settlements overview · [ ] **F06** Operations dashboard · [ ] **F07** Instructor assignment queue · [ ] **F08** First-lesson queue · [ ] **F09** Pending proposals · [ ] **F10** Operational settlements · [ ] **F11** Fast actions (existing-API only).

### Stack G — staff, vehicles, settings, reviews, finance (base: stable school-work shell)
- Staff: [x] **G01** list — `features/staff` (`staffMemberSchema` mirroring `SchoolStaffMemberSerializer`, `fetchSchoolStaff(uuid)` over `.../staff/`) + `StaffCard` (name→email fallback, position, active/inactive badge) + `szkola/kadra` screen: permission-guarded `FlatList` with pull-to-refresh, pending-join-requests count header, and loading/error/empty states. Concrete route overrides the `[section]` placeholder for the `kadra` slug. Tested (schema normalize + blank names, fetch URL, card name-fallback/status). *(Deferred: search/role/status/access filters + sort + load-more → follow-up; staff profile detail → G02; pending-request handling → G03.)* · [ ] **G02** profile · [ ] **G03** pending requests · [ ] **G04** permission management.
- Vehicles: [x] **G05** fleet list — `features/vehicles` (`vehicleSchema` mirroring `SchoolVehicleSerializer`, `fetchSchoolVehicles(uuid)` over `.../vehicles/` returning a plain array) + `VehicleCard` (brand/model/year, registration, category + transmission label, status badge, inspection/OC validity with expired highlight via pure `isValidityExpired`) + `szkola/pojazdy` screen: permission-guarded `FlatList` with pull-to-refresh and loading/error/empty states. Concrete route overrides the `[section]` placeholder for the `pojazdy` slug. Tested (schema + null validity, fetch URL, expiry helper boundary, card render). *(Deferred: filters, vehicle detail → G06, add/edit → G07, availability/service → G08/G09.)* · [x] **G06** details — tap a fleet-list vehicle to open its detail: `fetchSchoolVehicle(uuid)` (same `SchoolVehicleSerializer`, reuses `vehicleSchema`), `VehicleCard` gains an optional `onPress` (wraps in a `Pressable`), the list moves to folder form (`pojazdy/index.tsx`) with tappable cards, and `pojazdy/[uuid]` renders the shared card plus the fields the list omits (full category name, scheduled/completed lesson counts, service notes). Guarded on the vehicles section. Tested (detail fetch URL, card onPress). *(Deferred: add/edit → G07, availability → G08, service log → G09.)* · [ ] **G07** add/edit · [ ] **G08** availability · [ ] **G09** service.
- Settings/scheduling: [ ] **G10** school data · [ ] **G11** organization · [ ] **G12** hours · [ ] **G13** preferences · [ ] **G14** announcements · [ ] **G15** vacations/closures · [ ] **G16** additional availability · [ ] **G17** my schedule.
- Reviews: [x] **G18** overview — `features/reviews` (`reviewSchema`/`reviewSummarySchema` mirroring `SchoolReviewSerializer`/`SchoolReviewSummarySerializer`, `fetchSchoolReviews(uuid)` over `.../reviews/`) + `StarRating` (5 stars filled to the rounded value, numeric a11y label), `ReviewCard` (author, date·category, stars, comment, non-public status badge), `ReviewsSummary` (average + star row + count, moderation breakdown when any pending/hidden) + `szkola/opinie` screen: permission-guarded `FlatList` with the summary as header, pull-to-refresh and states. Concrete route overrides the `[section]` placeholder for the `opinie` slug. Tested (review/summary schema incl. null avatar + breakdowns, fetch URL, card render + star a11y + status badge). *(Deferred: rating-distribution / category-breakdown charts, filters/sort/load-more, moderation actions → G19.)* · [ ] **G19** requiring handling · [ ] **G20** pass-rate stats (privacy-preserving).
- Finance/offer: [ ] **G21** finance overview · [ ] **G22** payments list · [ ] **G23** platform settlements · [ ] **G24** offer overview · [ ] **G25** pricing/variants · [ ] **G26** services management · [ ] **G27** service orders.

### Stack H — city-first discovery, school search, enrollment (base: final A-stack; after core flows stable)
- [ ] **H01** Discovery audit + IA · [ ] **H02** City-first entry · [ ] **H03** Local results · [ ] **H04** Local filters/sorting · [ ] **H05** School profile · [ ] **H06** Reviews · [ ] **H07** Course/offer detail · [ ] **H08** Enrollment selection · [ ] **H09** Checkout handoff + success · [ ] **H10** Lightweight comparison.

### Stack I — hardening + cross-cutting quality (focused PRs when surface exists)
- [ ] **I01** a11y · [ ] **I02** error/empty/loading consistency · [ ] **I03** query invalidation/cache · [ ] **I04** permission + multi-school isolation · [ ] **I05** auth/session-expiry · [ ] **I06** upload/personal-data security · [ ] **I07** payment/destructive-action security · [ ] **I08** performance · [ ] **I09** seed coverage · [ ] **I10** docs + roadmap reconciliation.
