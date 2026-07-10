# Mobile buildout — a design-system-aligned, PR-by-PR playbook

This document is **an executable prompt**. Feed it to Claude Code (or point at it:
"Follow `docs/development/mobile-buildout.md` and ship the next PR"). It drives the
mobile app (`apps/mobile`) to grow **one small PR at a time**, mirroring the web
panel's design system, sharing code where it's genuinely shareable, and stopping
for human approval before every merge.

Read first, every session: this file, `apps/mobile/CLAUDE.md`, `apps/web/CLAUDE.md`,
root `CLAUDE.md`. Ponytail mode is always on (lazy = the smallest thing that works).

---

## 0. How each session works

1. Look at §5 (Roadmap). The checklist is the source of truth for what's done. Cross-check with `git branch -a` / merged PRs.
2. Pick the **next unchecked item**. If it's bigger than ~500 changed lines, split it (data-layer PR, then UI PR) and do the first half.
3. Create a branch, build the slice, verify (§6), open a PR ≤500 lines (§4), then **stop** — the user reviews and merges. Do not merge yourself.
4. Tick the roadmap item in this file **in the same PR** (so progress persists across sessions/compaction).
5. `/compact` between PRs to keep token use down.

Use agents for grunt work (file inventories, boilerplate, repetitive transcription) — prefer **haiku** for mechanical tasks, **sonnet** for judgement, reserve the top model for tricky integration. Use the skills: `ponytail` always, `/code-review` before opening a PR, `/verify` when the PR has runtime surface, `/simplify` if a diff feels heavy.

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
- **PR ≤ 500 changed lines** (additions + deletions, excluding lockfile/generated). If a screen is bigger, split: PR A = data layer (schema, `api.ts`, query hook), PR B = UI. State the split in the PR body.
- **Merge only after the user approves.** Open the PR with `gh pr create`, then STOP. Never merge, never `--admin`, never push to `main`.
- **Conventional Commits.** Every commit ends with the trailer:
  `Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>`
- **Verify before opening the PR** (§6). Paste the verification results into the PR body.
- **PR body template**:
  ```
  ## What
  <one paragraph: which screen/slice, which web route it mirrors>
  ## Design-system fidelity
  <tokens/typography/components reused; any deliberate deviation>
  ## Shared code
  <anything extracted to libs/shared, or "none">
  ## Verification
  - tsc --noEmit: ✓
  - prettier --check: ✓
  - expo-doctor: N/N ✓
  - expo export (android): ✓ bundled
  - /verify or manual device note: <...>
  ## Lines changed: <n> (excl. lockfile)
  ```
- **`/compact` between PRs.** Use cheaper agents for mechanical work.

---

## 5. Roadmap (ordered; this checklist is the state)

Tick items **in the PR that ships them**. Split any item that would exceed 500 lines.

- [x] **PR 1A — Design-token foundation.** Transcribe §2 colors/radius/type into `tailwind.config.js` `theme.extend` (single-sourced in `src/theme/tokens.json`); load Manrope + Archivo (`@expo-google-fonts`); build base primitives in `src/components/ui/`: `Screen` (SafeArea + bg), `Text`/`Heading` (font + weight-locked), `Button` (primary/secondary/outline/ghost/destructive × sizes), `Card`, `Badge` (status-icon defaults). Retrofit the account screen onto them. *(Split from PR 1 to stay ≤500 lines; `Field` + `login.tsx` retrofit are PR 1B — shipped where their consumer lands.)*
- [x] **PR 1B — `Field` primitive + retrofit `login.tsx`.** Build `Field` (label + error, wraps inputs) + a token-styled `Input` (focus-ring border) and retrofit `login.tsx` onto the primitives (`Screen`/`Field`/`Input`/`Button`/`Heading`/`Text`, token colors).
- [x] **PR 2 — App shell.** Bottom Tab navigator (`app/(app)/(tabs)/`) with the primary sections (Home, Kursy, Teoria, Powiadomienia, Profil) as tabs; placeholder screens using `EmptyState`. Move the current account screen under Profil. *(Also added the `EmptyState` primitive.)*
- [x] **PR 3A — Home dashboard: welcome header + theory progress.** `MetricTile` primitive + `src/features/theory/api.ts` (license-categories + summary, Zod-validated) wired into the Home tab: welcome header + theory `MetricTile`s (solved questions, accuracy, mock exams), with loading/error/data states.
- [x] **PR 3B — Home dashboard: driving progress + quick actions.** Added the driving-progress `MetricTile` (primary course derived like web `findPrimaryCourse`, reusing `features/courses/api.ts`) and an always-visible quick-actions section (Teoria/Kursy shortcuts routing to the tabs).
- [x] **PR 4 — Moje kursy (list)**: enrolled courses list (`FlatList`) with per-card status badge, practice-progress bar, and next-lesson banner; loading/error/empty/data states. `src/features/courses/api.ts` holds a **list-only subset** of the course schema (Zod strips the rest). *(libs/shared extraction deferred: the web `myCourseSchema` is 308 lines entangled with exam/lesson/raw-transform machinery — extract the shared shape when the course-detail screen (PR 5) needs the same fields, not a list subset. See §1 trigger.)*
- [x] **PR 5 — Course detail (overview / "Przegląd").** Tap a course card → `app/(app)/kurs/[uuid].tsx` (pushed on the `(app)` stack, native header for back). Read-only overview mirroring the web `[uuid]/page.tsx`: hero (label/school/status/start date), next-lesson card, progress rows (theory/practice/first-aid), instructor (assigned badge + tel:), payment status/amount, school contact (tel:/mailto:). `features/courses/api.ts` gains an **overview-only subset** (`myCourseDetailSchema` + `fetchMyCourse`); Zod strips lessons/exams/chat/proposals. *(libs/shared extraction still deferred — the web `myCourseSchema` is entangled with web-only transforms (`createRawSchema`/`dateTimeSchema`/exam+lesson sub-schemas) and mobile needs a differently-validated subset, so there is no 1:1 shape to dedup. Extract when a shape is genuinely shared identically, per §1.)*
- [x] **PR 5C — Course detail: Egzaminy (exams).** Overview → `app/(app)/kurs/[uuid]/egzaminy.tsx` (the overview moved to `[uuid]/index.tsx`; sub-areas are pushed screens off the `(app)` stack, not a top-tab bar — lazy, avoids a `@react-navigation/material-top-tabs` dependency). Read-only exam list (`FlatList`, four states) mirroring the web exams data: kind/type, status badge, scheduled date, theory-points / practical pass-fail result, result note. `features/courses/api.ts` gains a read-only `courseExamSchema` subset + `fetchCourseExams` (the `{ items, ...counts }` response is unwrapped to `items`).
- [x] **PR 5B — Course detail: Jazdy (read-only agenda).** The "Najbliższa jazda" card on the overview opens `app/(app)/kurs/[uuid]/jazdy.tsx`: an upcoming-lessons agenda (`SectionList` grouped by day, four states) from the existing `calendar/range/` feed. The backend pre-computes each event's `tone`/`statusLabel`/times, so the client just renders (tone → token-color status dot). Single request (`today..+30`, within the endpoint's 31-day cap); lessons only (bookable slots filtered out). `features/courses/api.ts` gains `fetchCourseLessons` — returns `null` when the calendar is unavailable (no assigned instructor → 400/403/404, mirroring the web fallback) so the screen shows a distinct "niedostępny" state. *(Booking mutations — reserve/reschedule/cancel — deferred to a later PR; this is read-only.)*
- [x] **PR 5D — Course detail: Wiadomości (chat).** Overview → `app/(app)/kurs/[uuid]/wiadomosci.tsx`: message thread (inverted `FlatList`, own/staff bubbles) + a composer gated by the payload's `canSend`, wrapped in `KeyboardAvoidingView`. Opening the thread marks it read (best-effort). `features/courses/api.ts` gains `fetchCourseChat` / `sendCourseChatMessage` / `markCourseChatRead` over `my-courses/{uuid}/chat/`; send invalidates the chat query to refetch. Course detail (overview + Egzaminy + Jazdy + Wiadomości) is now complete.
- **PR 6 — Teoria** (the full web module, ported; split to stay ≤500 lines each). The license category scopes every screen (`license_category` query param, carried between mobile screens as a route param). The paywall reads `GET /api/v1/payments/access/` → `theory` (`hasTheoryAccess` gates unlimited practice; `canCreateExamSession` / `freeExamAttemptsRemainingToday` gate the daily mock exam). The Teoria tab owns a nested stack (`(app)/(tabs)/teoria/`) so sub-screens push with a native header and clean `/teoria/...` paths.
  - [x] **PR 6A — Theory foundation + hub + history.** `features/theory/api.ts` gains `fetchTheoryAccess` (payments-access gate, locked fallback), `fetchExamAttempts`, and the access/attempt schemas (alongside the existing license-categories + summary from PR 3A). Tab → nested stack: hub (`index.tsx`) with license-category picker, progress card, paywall/free-limit card, and an exam-history preview → full history screen (`historia.tsx`). `formatDuration` added to `lib/date`. *(Upsell is informational — no mobile checkout/web-origin yet; wire when payments land.)*
  - [x] **PR 6B — Practice engine + Szybka powtórka + Twoje błędy.** Shared `PracticeQuiz` (question card + media, answer select, submit → `PracticeAnswerResult`) with two behaviours — summary (answer all → final review) and feedback (per-answer explanation, `shouldDrop` removes the question). `PracticeScreen` wraps it with the paywall gate (checks `hasTheoryAccess` before fetching, since the endpoints 403 for free users), states, and hub-refresh-on-leave. Routes `teoria/powtorka` (`quick-review/`, summary) + `teoria/bledy` (`mistakes/`, feedback, drop on `resolved`); hub gains disabled-aware entry cards. *(Images render; video noted web-only — no expo-video yet.)*
  - [x] **PR 6C — Kategorie.** Category grid (`teoria/kategorie`, `categories/` with per-user progress + iconColor accent) + per-category quiz (`teoria/kategorie/[categoryId]`, `categories/{id}/questions/`, reuses the 6B `PracticeScreen` in feedback mode, drop on `isCorrect`). Hub gains a "Nauka z kategorii" entry card. Gated by `hasTheoryAccess`.
  - [x] **PR 6D — Egzamin próbny.** Server-authoritative exam session (`exam-sessions/`): `useExamSession` hook tracks the payload, ticks a countdown off the server deadlines (clock-skew corrected via `serverNow`), and force-submits an empty answer when a question/global deadline passes; resyncs on 409 stale-question. Active sessionId persisted in SecureStore (per license category) so an interrupted exam resumes rather than burning another free attempt. Start screen (explicit start — no auto-create), `ExamRunner` (read/answer phases), `ExamResultView` (result + per-question review). Gated by `canCreateExamSession`. Teoria module (hub + history + powtórka + błędy + kategorie + egzamin) now complete.
- [ ] **PR 7 — Powiadomienia**: notifications grouped by date, unread count, filter.
- [ ] **PR 8 — Profil**: account details + security + preferences + logout (tabbed/sectioned).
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
> ≤500 lines, run the §6 verification, `/code-review`, tick the roadmap item in the
> same commit, then `gh pr create` and STOP for my review. Don't merge.
