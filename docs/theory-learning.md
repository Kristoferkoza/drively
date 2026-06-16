# Theory learning module

The theory module lives under `src/app/(dashboard)/teoria/` and covers four user-facing flows:

Payment-related theory access is implemented through central payment helpers. The dashboard reads `getPaymentAccessSummary()` and `getPaymentProducts()`: free users keep one trial-exam attempt per day, while category practice, quick review, mistake review and additional exam attempts require `theory.full_access` or `premium.full_access` returned by the backend.

- `/teoria` dashboard with progress, quick modes, categories and exam attempt history,
- `/teoria/egzamin-probny` timed trial exam,
- `/teoria/szybka-powtorka` adaptive quick review,
- `/teoria/twoje-bledy` active mistake review,
- `/teoria/kategorie/[categoryId]` category-scoped practice.

## Payment access UI

`TheoryAccessCard` renders the current access state, remaining daily free exam attempt and available theory/premium plans. The card shell stays thin: access header, free limit, theory plans, premium plans and comparison links live in `components/payments/theory-access-card/*`. Browser checkout calls go through `POST /api/payments/checkout-sessions`; the component only uses backend product data and the returned `checkoutUrl`.

`TheoryQuickModesSection` receives the backend access summary and disables paid modes when the user has no active entitlement. `TheoryCategoriesSection` renders a paywall card instead of category links for free users, because the backend also blocks those endpoints.

## Backend-backed flows

The dashboard and practice pages read data from the authenticated Django API through server helpers and server actions:

```text
GET  /api/v1/theory/license-categories/
GET  /api/v1/theory/summary/?license_category=B
GET  /api/v1/theory/categories/?license_category=B
GET  /api/v1/theory/categories/{categoryId}/questions/?license_category=B
POST /api/v1/theory/categories/{categoryId}/questions/{sourceQuestionId}/answer/
GET  /api/v1/theory/quick-review/?license_category=B
POST /api/v1/theory/quick-review/{sourceQuestionId}/answer/
GET  /api/v1/theory/mistakes/?license_category=B
POST /api/v1/theory/mistakes/{sourceQuestionId}/answer/
GET  /api/v1/theory/exam-attempts/?license_category=B
```

The trial exam uses frontend route handlers under `src/app/api/theory/exam-session/`. Those handlers adapt browser requests to the backend exam-session contract and keep the active timed session isolated from generic practice flows. Do not add compatibility aliases for older local route names; the frontend should call the canonical `exam-session` handlers directly.

## Driving license category filter

Theory learning is scoped by the selected driving license category. The selected code is stored in the `licenseCategory` URL query param on frontend routes and is forwarded to Django as `license_category`. The default category is `B`.

The selector is rendered by `TheoryLicenseCategorySelect` and should be shown on every theory page that reads question-bank data. Links between theory routes should preserve the selected category by using `getTheoryHrefWithLicenseCategory()`.

Backend data is normalized: a question can belong to multiple driving license categories, so the frontend should never assume that `Question.category` means the driving license category. In the frontend, `category` on a question still means the learning module category, for example `road-rules` or `vehicle-maintenance`.

## Shared practice session flow

Quick review, mistakes and category practice use a small set of shared building blocks:

- `useTheoryPracticeFlow()` owns the client state machine for untimed modes: current question, selected answer, pending state, backend result, error, restart, next-question handling and final review items. Use `mode: { type: 'feedback' }` when the user should see immediate feedback before moving on, and `mode: { type: 'summary' }` when the mode should behave like a short untimed exam with a final review.
- `TheoryPracticeSessionView` owns the repeated question UI shell: question card, badges slot, answer options, error message, optional feedback panel and action row.
- `TheoryPracticeResultSummary` owns the final summary shell. Keep metrics, review items and action buttons in `components/practice-result-summary/*` instead of growing the shell component.
- `TheoryPracticeEmptyState` owns the repeated empty/error copy for practice modes and delegates the visual layout to the shared `EmptyState` component.

Mode-specific clients should keep only copy, links, metadata badges, submit action wiring and routing locally. Shared answer labels and scope labels live in `lib/question-format.ts`.

When adding a new non-timed practice mode, prefer this structure:

1. fetch the mode-specific question queue on the server page,
2. wire the queue to `useTheoryPracticeFlow()` in the client component,
3. pass the current question and mode-specific labels/actions to `TheoryPracticeSessionView`,
4. use `TheoryPracticeEmptyState` for empty/error cards unless the mode needs a truly custom layout, and keep generic empty-state styling in `src/components/EmptyState.tsx`,
5. use `TheoryPracticeResultSummary` when the mode collects answers and shows a final review.

## Answer UI consistency

Answer options should stay visually consistent across all theory flows:

- render quick review, mistakes and category practice through `TheoryPracticeSessionView`,
- use the shared `AnswerOptionKey` for answer-key pills and TAK/NIE icons,
- keep selected answers on the same primary ring/background pattern as the trial exam,
- keep correct and wrong feedback states on the same green/red border and background pattern,
- keep answer option cards full-width, rounded and keyboard-focusable.

The timed trial exam still uses `ExamAnswerOption` because it needs native radio semantics and strict disabling during timed phases. It imports the same `AnswerOptionKey`, so visual changes to the answer marker should be made once in `components/AnswerOptionKey.tsx`.

## Timed trial exam session state

`useExamSession()` is the public hook consumed by the trial exam client, but its internal responsibilities are split:

- `hooks/exam-session/useExamSessionLifecycle.ts` restores or creates the active session, keeps local loading/error state and synchronizes the active session id in storage,
- `hooks/exam-session/useExamAnswerSubmission.ts` owns selected answer state, submit locking, answer reset after question changes and automatic empty submission when the question or global timer expires,
- `useExamClock()` continues to calculate the current question, phase, countdowns and progress from the session payload.

Keep new trial-exam behavior in those focused helpers instead of adding more state branches directly to `useExamSession()`.

## Feedback panels

Practice modes show immediate backend feedback through `TheoryFeedbackPanel`. The answer cards already highlight the selected wrong answer and the correct answer, so the feedback panel should focus on the outcome, the selected/correct labels and the optional explanation returned by the backend.

## Mode color accents

Quick review uses the secondary/purple accent across the dashboard quick-mode card, the quick-review page header icon and the "Szybka powtórka" badge inside the practice session. Keep those accents aligned when changing the mode branding so the dashboard and the nested route feel like the same feature.

## Question media

Question media is rendered by the shared `TheoryQuestionMedia` component. Use it for the timed trial exam, quick review, mistake review and category practice so every learning mode shows the same visual context for situational questions.

The Django API returns question media as `media.url`; frontend schemas normalize that value to `media.src`. The frontend should treat official media as remote assets and should not store images or videos in the repository.

Images are rendered with `next/image`, so any local backend media origin, CDN or object-storage domain used for question images must be allowed in `next.config.ts`. Configure it with a comma-separated build-time environment variable:

```env
NEXT_PUBLIC_THEORY_MEDIA_IMAGE_REMOTE_PATTERNS=https://cdn.example.com
```

Plain hostnames are also supported and default to HTTPS:

```env
NEXT_PUBLIC_THEORY_MEDIA_IMAGE_REMOTE_PATTERNS=cdn.example.com,media.example.com
```

Videos are rendered through the native `<video>` element, so they do not need `next/image` remote patterns. The official catalog can contain WMV files; those files should be converted to MP4 or WebM before they are used in production.

## Refactor guidelines

- Keep exam-session timing, storage and API-client logic inside `egzamin-probny/` unless it is useful for non-timed practice modes. Active exam session storage is keyed by driving license category so switching from `B` to another category starts/restores a separate session.
- Keep generic theory labels, answer helpers and presentation components in `teoria/lib/` and `teoria/components/`.
- Do not duplicate question-card, answer-card, empty-state, result-summary or feedback layouts in route clients; extend `TheoryPracticeSessionView`, `TheoryPracticeEmptyState`, `TheoryPracticeResultSummary`, `TheoryAnswerOptions` or `AnswerOptionKey` instead. Generic empty-state structure belongs in `EmptyState`, not in a route-local card.
- Category practice should not show a static server-rendered "questions to complete" count, because the queue changes on the client as answers are submitted.
- Mistake review should stay focused on the active question and feedback; avoid additional explanatory cards below the shared practice session.
- Keep the trial exam question card full-width when there is no media; avoid route-local max-width constraints that make the view visually different from other theory flows.
- Update this document when adding a new theory practice mode or changing the backend answer contract.

## Latest UX rules

- The driving-license-category selector is only shown on `/teoria`, inside the dashboard header. Nested theory modes receive the chosen category through the URL, but users should go back to the dashboard to change it so they do not switch question banks mid-session.
- The global learning progress uses correctly solved questions, not merely answered questions. A question stops counting as completed when the user's latest answer for that question is wrong.
- The dashboard exam-history card shows only the 3 latest attempts. Clicking the card opens `/teoria/historia-egzaminow`, which contains the full attempt history for the selected driving license category.
- Quick review behaves like a short untimed exam: the user answers 5 questions one by one and sees the result/review only after the last answer.
- When question media is present on wide screens, the answer/actions column should be vertically centered against the media frame so large videos and images do not make the answers look pinned to the top.
- Learning categories are intentionally more granular than the original MVP split. Keep the frontend category schema in sync with backend `THEORY_CATEGORY_CONFIG` whenever a category id is added or renamed.

## Plany i Premium

Strona `/teoria` pokazuje backendowe podsumowanie dostępu oraz wybór planu subskrypcji z zaznaczaną kartą. Użytkownik wybiera plan kliknięciem w kartę, a zgodę checkoutu i kod promocyjny obsługuje raz w dolnym panelu wybranego produktu, zamiast powtarzać te same pola przy każdej cenie. Selektor planów nie zakłada stałych 4 kolumn: dla dwóch planów Premium centruje dwukolumnowy układ i wspólny panel checkoutu, a pełną czterokolumnową siatkę zostawia dla teorii. Decyzja o dostępie nadal pochodzi z backendowego podsumowania płatności, nie z samego UI. Osobne, pełniejsze porównanie planu darmowego, subskrypcji teorii i Drively Premium pozostaje docelowym kierunkiem dla osobnej strony `/teoria/plany`.
