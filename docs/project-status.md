# Project status

This document tracks the frontend state that is important for manual testing and future cleanup. Update it when a mock is replaced, a WIP page becomes functional, or a new integration gap is discovered.

## Recently fixed manual-test issues

- Native date inputs were replaced with a shared shadcn-based date picker that supports single dates and date ranges, uses the scoped `@daypicker/react` v10 API without relying on optional helper exports, and keeps the popover accessible on mobile and desktop. Date-time form values are rendered as separate `DatePicker` and `TimeInput` controls; ESLint blocks new feature-code usage of native date, time and datetime-local inputs.
- Legacy school-module mock fixtures were removed after the school dashboard and detail modules moved to backend-backed data.
- Dashboard sessions now refresh the short-lived access token through middleware and a one-time API retry path before redirecting to `/logowanie`.
- Public school search pagination now stores `page` and `pageSize` in the URL and sends `limit` and `offset` to the backend.
- Public school search now supports advanced course-decision filters, removable active-filter chips and a full filter reset action.
- Changing `showLearningSection` in profile preferences updates the dashboard sidebar and mobile bottom navigation immediately through `DashboardNavStateProvider`.

## Real backend integrations

The following areas have current backend integrations and should be treated as source-of-truth flows during manual tests:

- authentication, current user loading and refresh-token-backed session continuation for dashboard routes,
- dashboard navigation state,
- home dashboard summary at `/strona-glowna`, based on current user, theory summary and student course data,
- public school search and public school details,
- public course offer details, provider-neutral checkout and enrollment,
- student course list, course details, readiness, course document uploads, exams, course review submission, upcoming lessons, assigned-instructor lesson booking and proposed-lesson confirmation,
- school staff memberships and school dashboard,
- school panel modules for students, paginated lessons, availability with date exceptions, finances, documents with upload and verification, exams, vehicles, staff, announcements, course offers, school settings and read-only review visibility,
- theory dashboard, category practice, quick review, mistakes, trial exam session and attempt history; quick review, mistakes and category practice now share the same practice flow, practice-session view, empty states, quick-review result summary and answer-key marker/selected/correct/wrong visual states as the trial exam,
- profile preferences and security actions,
- platform notification inbox with read-state actions and navigation badge synchronization,
- Strefa kierowcy hub with separate published-content subpages backed by `/api/v1/driver-zone/posts/`, a preference-driven `Droga do prawa jazdy` learner journey, a moderated educational-material submission form, a structured moderated job-offer submission form, job-offer list filters for type, work mode, experience level and salary range, saved educational materials backed by `/api/v1/driver-zone/saved-materials/`, completed educational materials backed by `/api/v1/driver-zone/completed-materials/`, material ratings backed by `/api/v1/driver-zone/posts/{postUuid}/material-rating/`, saved job offers backed by `/api/v1/driver-zone/saved-job-offers/`, reminder and notification-subscription flows, user submission history, reported-content moderation and staff submission moderation backed by `/api/v1/driver-zone/moderation/submissions/`.

## Automated tests

The frontend now has a real `pnpm test` command for deterministic unit tests. The first suite covers path builders, formatter helpers, schema transforms, API error parsing and pure theory-practice flow state with Node's built-in `node:test` runner. See `docs/testing.md` before adding tests that require a browser-like React environment.

## Product backlog documentation

Future product ideas, known backlog bugs and open planning notes now live only under `docs/backlog/`. The backlog is split into the platform roadmap, Warsaw launch, Driver Zone, school operations, landing/discovery, seed/demo-data and quality/refactor documents so implementation patches can update the relevant planning note without mixing planned work into current-state documentation or leaving redirect files outside the backlog folder.

## Known placeholders

There are currently no dashboard routes intentionally left as `WorkInProgress` placeholders, and the old shared placeholder component has been removed. The `/strona-glowna` progress cards still use static values from `src/app/(dashboard)/strona-glowna/lib/constants.ts`; use `docs/demo-scenarios.md` and the source-of-truth pages for seeded theory, course, school and payment checks until the home dashboard is wired to backend summaries. `Strefa kierowcy` has a backend-backed hub, preference-driven learner journey, category subpages, an educational-material submission flow, a structured job-offer submission flow, core job-offer filters, saved educational materials, completed educational materials, educational-material ratings, saved job offers, reminders, notification subscriptions, user submission history and staff moderation queues. Use `docs/driver-zone-manual-testing.md` for the full manual QA pass; further Driver Zone work should focus on deeper course/school/theory/exam integrations rather than replacing placeholders.

## User-flow documentation

The main backend-backed user flows are now documented in dedicated domain files. Local presentation and regression accounts are documented in `docs/demo-scenarios.md`:

- authentication, registration, email verification, logout and password reset in `docs/auth-flows.md`,
- profile personal data, account metadata, connections, security, preferences and account actions in `docs/profile.md`,
- school staff lists, staff details and pending join-request review in `docs/school-staff.md`,
- school student lists, student course details and readiness checklist updates in `docs/school-students.md`,
- stable local demo accounts, seeded course lifecycle states, school operations and payment scenarios in `docs/demo-scenarios.md`.

## Cleanup notes

- Stale commented-out route guards and TODO notes that are no longer actionable should be moved to an issue or backlog note instead of staying inline in route handlers or shared schema helpers.
- Server actions should use `src/lib/actions.ts` to share mutation boilerplate: validation, API mutation calls, success checks, path revalidation and standard `FormState` responses. Current migrations cover course offers, vehicles, documents, exams, lessons, announcements, my-course actions, notifications, school-code join requests, pending staff requests, student readiness updates and theory practice answer submissions. Actions that intentionally throw domain errors to imperative client handlers can stay explicit.
- Client forms now share standard `FormState` notification handling through `useFormStateToast`, so repeated local effects for success/error toasts, router refreshes, dialog closing and form resets should not be reintroduced in regular server-action forms.
- Create/edit dialog forms now share the common reset and close-on-success behavior through `useDialogFormReset` and `useCloseDialogOnSuccess`; new dialog forms should compose those small hooks before adding route-specific effects.
- Backend field errors returned from server actions should be applied with `applyFieldErrors`, so form components do not duplicate one `form.setError` block per backend field.
- Profile personal data, account overview and connections no longer keep local `mock-api.ts` modules. These tabs use backend-backed server actions/API calls only. Profile account and personal-data views are split into focused tile and field-group components so the route tabs stay small orchestration components.
- Dashboard navigation no longer keeps local mock navigation states or the deprecated `/api/v1/nav-state` service. Use `src/app/(dashboard)/lib/api.ts` and `dashboardApiPaths.nav` as the source of truth.
- The old global `src/lib/profile` service has been removed because it targeted the deprecated `/api/v1/me/profile` endpoint and had no active consumers.
- School settings now use real backend data through `/api/v1/schools/memberships/{school_uuid}/settings/` and no longer render WIP placeholders.
- School dashboard cards no longer keep local `lib/mock.ts` fixtures. The school overview reads membership details and dashboard summaries from backend-backed server helpers. The membership details payload also powers the staff-facing public-profile summary card with description, image, contact, website, Google Maps location, categories, rating, pass rate and registry verification metadata. The summary card is split into focused profile, contact and availability subcomponents so future profile-field changes stay localized.
- The school dashboard cennik card no longer renders a placeholder. It uses the dashboard `pricing` summary for active offers, active categories, lowest active price, offers accepting enrollments and total configured offers, while the full `/cennik` module remains responsible for detailed offer management.
- The school dashboard now groups reviews and pass-rate under the `Opinie i jakość` area. `/szkoly/[uuid]/opinie` shows the public-review average, all/public/pending/hidden counters and latest review previews, `/szkoly/[uuid]/opinie/do-obslugi` focuses pending reviews, and `/szkoly/[uuid]/opinie/zdawalnosc` shows the practical WORD pass-rate summary calculated from real exam attempts instead of cached school-level values. Public and staff review lists import the shared `ReviewCard`, `ReviewStars` and `RatingDistributionChart` directly; staff-only visibility status is passed through the shared card `statusSlot`.
- School reviews now use real backend data through `/api/v1/schools/memberships/{school_uuid}/reviews/` and no longer render a WIP placeholder. The staff reviews area under `/szkoly/[uuid]/opinie` uses route-backed tabs for reviews, pending review handling and practical WORD pass-rate. Rating filtering is exposed in the main review list through the shared `RatingStarsFilter`, while the advanced filters keep the remaining status, category and sorting controls.
- Course details now include a student review card with the shared five-star input, an active-course booking card that lists prepared bookable slots of the assigned instructor and accept/decline actions for lessons proposed by the school. New reviews are published immediately; schools can review feedback but cannot hide negative opinions.
- Availability editors now support date exceptions for instructor leave, school closures and additional one-off availability. Deleting instructor vacations or extra work slots now opens the same preview-based confirmation flow as creation, so conflicts with future lessons are visible before the destructive action is sent.
- Instructor slot-generation preferences live in `/szkoly/[uuid]/szkola/moj-grafik`, where the instructor can select the default lesson duration used by the reservation-slot generator. The setting is persisted through the calendar instructor-preferences API and revalidates both the my-schedule page and the lesson calendar.
- School instructor calendar lives at `/szkoly/[uuid]/lekcje/kalendarz`: mobile shows a one-day hour timeline with one-day chevrons, while wider screens show a weekly timeline with week chevrons, lessons, proposals, bookable slots, availability and unavailable periods from the backend calendar read model. Date navigation and the legend are embedded in the reusable calendar component: the selected range is centered between icon-only chevrons, the legend sits below the visual grid, and event rectangles open a Drawer details panel instead of trying to fit every field into a narrow card. Empty timeline cells can expose a hover plus action for domain-specific creation flows; in the instructor calendar it opens a dialog for either a bookable slot or a student lesson proposal, closes after a successful submit and stays hidden over blocking items such as lessons, unavailable periods and existing bookable slots. Non-blocking availability is rendered as a background block in the timeline to avoid text collisions with concrete events. `/szkola/kalendarz` is limited to school-wide working hours and future school events.
- Notifications no longer use a local mock file. The page reads platform inbox data from `/api/v1/auth/notifications/`, while the backend contract already exposes delivery-channel metadata for future e-mail, SMS and push support.
- Checkout no longer depends on mock payment terminology. Demo/test payment behavior is represented as optional `paymentScenario`, while normal UI submissions rely on the backend provider abstraction.
- Theory paywall checkout moved from `/teoria` to the dedicated `/platnosci/cennik` page. The pricing page exposes `#teoria` and `#premium` anchors, starts directly with friendly plan sections and keeps the theory dashboard focused on learning content.
- `LogoLink` now reuses the generated favicon asset instead of rendering a separate temporary lucide icon.
- Lesson lists in the school panel are paginated through the shared `{ items, totalCount }` response shape and no longer fetch a fixed batch of 100 rows for the current tab.
- School-panel list filters now share URL setter helpers that reset pagination in one place. Students, staff, documents, exams, lessons and review filters no longer repeat local `{ page: 0 }` patches.
- Shared pagination helpers normalize unsupported `pageSize` values on the frontend and cap backend `limit` values at 100.
- School-panel category filters and category-based forms now use backend-backed license categories instead of static `licenseCategories` fixtures. The frontend no longer keeps fallback license-category fixture data.
- The category selection page uses enabled/disabled cards as the primary eligibility signal; unavailable categories explain blockers through tooltips instead of status badges.
- School module API calls have been consolidated under `lib/api.ts`; duplicated `lib/service.ts` files for announcements, course offers, documents, exams, finances and vehicles have been removed.
- Backend endpoint strings for auth, dashboard navigation, licensing categories, schools, my courses and theory now use domain path builders under `src/server/api-paths/`, backed by `src/server/path.ts`, instead of ad-hoc template literals in route-level API helpers. Frontend application links and revalidation paths for schools, my courses, search and theory should use `src/lib/routes/` builders instead of hand-written `/szkoly/...`, `/moje-kursy/...`, `/wyszukiwarka/...` or `/teoria/...` template literals.
- Read-only API helpers now use `queryRequired()` for required page data, `query()` with explicit `nullableStatuses` for expected missing resources and `query()` with explicit `fallback` values for intentional empty states. Unexpected HTTP, validation and network failures are logged with the endpoint path and rethrown instead of being silently converted to empty data.
- API error-message parsing is centralized in `src/lib/api-errors.ts`. Server actions and route-level mutation helpers should use `parseApiErrorMessage`, `parseApiErrorResponse`, `parseApiFieldErrors` or `parseApiMutationResponse` instead of local response-body parsers.
- The school exams page now keeps create/edit forms in dialogs instead of inline table rows. The page uses shared `page`/`pageSize` pagination, a category select backed by license categories and an explicit sorting select, while mobile screens render exam cards instead of a wide editable table. School staff can create and edit only internal exams from this page; WORD entries remain visible for tracking but are not editable in the school form.

- Home dashboard cards now avoid mobile overflow from dynamic backend labels by allowing long progress summaries, lesson badges and quick-action descriptions to wrap. Quick actions switch to three columns from the `md` breakpoint instead of forcing three cards across at `sm`.
- Dense school-panel dialogs should keep a viewport-height cap and internal scrolling; lesson scheduling and announcement editing use `max-h-[90vh] overflow-y-auto` so footer actions remain reachable on mobile and short screens.
- School work-panel tables now use the shared `StaticTable` abstraction with colocated `components/columns.tsx` definitions. Cennik, documents, exams, finances, vehicles, pass-rate attempts, students and staff no longer duplicate table header/body markup in route components.
- Public school search URL filter wiring is split into query-state, location and reset helpers, so `useSchoolSearchFilters` stays focused on composing state for the UI. New filters should use the shared setter helpers to keep the `page: 0` reset consistent.
- Simple optional JSX branches now prefer `condition && (...)` instead of ternaries returning `null`; the convention is documented in the conditional-rendering guide while numeric and two-branch UI cases remain explicit.
- Course document upload now uses multipart FormData through `api.postForm()`. Uploaded files move documents to `PENDING`; school verification still controls final readiness completion.
- Lesson scheduling now filters instructor and vehicle choices by the selected student's license category, displays backend scheduling conflicts under the affected form controls and can send new lessons as proposals that require the learner's confirmation.
- Driver Zone details now include content reporting. Users can report published materials, legal updates and job offers with a reason and optional note; repeated reports from the same user update the existing report, and backend moderation can auto-hide heavily reported posts by moving them back to review. Staff users can review open reports at `/strefa-kierowcy/moderacja/zgloszenia`, restore valid posts or archive problematic ones with a moderator note.
- Theory dashboard and practice modes no longer keep local module/progress mocks. Category cards, counts and progress are loaded from the backend for the selected driving license category.
- Legacy trial-exam browser route aliases under `/api/theory/mock-exam/session` were removed. Client code should use the canonical `/api/theory/exam-session` route handlers only.
- Theory practice modes now share answer label formatting, answer-card presentation, empty states, summary cards, flow state and the `TheoryPracticeSessionView` question layout between quick review, mistakes and category practice. Keep future answer UI, practice-card, empty-state and result-summary changes in the shared theory components instead of duplicating route-specific styles.
- The home dashboard no longer renders static learning progress, legal alerts, streaks, milestones or recent-topic mocks. It reads theory and course summaries from existing backend-backed helpers and keeps CTAs limited to real application routes.

## Theory learning category scope

The theory module now scopes dashboard counts, quick review, mistake review, category practice and trial exam sessions by the selected driving license category. The frontend uses the `licenseCategory` query param and the backend receives it as `license_category`.

- Driver Zone staff moderation now has a separate pending-submission queue at `/strefa-kierowcy/moderacja/oczekujace`. Staff can publish submitted materials/job offers or reject them with a normalized rejection reason and moderator note, while reported-content moderation remains at `/strefa-kierowcy/moderacja/zgloszenia`.

## Kalendarze szkoły i instruktorów

The reusable visual calendar lives in `src/components/schedule-calendar`. It contains the generic day/week renderer, embedded date navigation, bottom legend rendering, timeline math, event styling, shared date helpers, visual event roles and typed extension points for feature-specific actions. The implementation uses English JSDoc because the component is expected to become a cross-product primitive and should be understandable without reading any school-domain code first. School and lesson pages now pass normalized calendar events into this global component instead of keeping timeline rendering inside the school feature folder.

Zakładka `Szkoła -> Kalendarz` pokazuje wyłącznie godziny pracy szkoły i ogólnoszkolne niedostępności; w przyszłości trafią tam wspólne wydarzenia, np. spotkania zespołu. Kalendarz instruktora został przeniesiony do `Lekcje -> Kalendarz`, gdzie instruktor widzi własny dzień/tydzień, a osoba zarządzająca może wybrać konkretnego instruktora. Widok instruktora korzysta z read modelu `calendar/range`, pokazuje lekcje, propozycje, sloty rezerwacyjne, grafik instruktora, dostępność oraz urlopy bez nakładania godzin pracy szkoły na ten widok. Generator używa jednego `DatePicker` w trybie zakresu, pozwala dzielić wskazany zakres dni na sloty 60/90/120 minut, pozwala dodawać, duplikować i kopiować drafty na kolejny dzień, automatycznie przelicza godzinę końca po zmianie startu albo długości draftu, usuwa wolne sloty zastępowane przez generator i pokazuje podsumowania z poprawną polską odmianą liczby slotów. Drafty są grupowane chronologicznie po dniach, a status bezpośrednio nad przyciskiem zapisu pokazuje czerwone błędy, żółte ostrzeżenia o lukach między slotami albo zielone potwierdzenie, że plan jest gotowy do zapisu. Jeśli zapis wygenerowanego draftu zostanie odrzucony po zmianie grafiku, lekcji albo slotów, frontend pokazuje inline komunikat i sugeruje ponowne odświeżenie podglądu.
