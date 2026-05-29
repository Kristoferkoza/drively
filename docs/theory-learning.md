# Theory learning module

The theory module lives under `src/app/(dashboard)/teoria/` and covers four user-facing flows:

- `/teoria` dashboard with progress, quick modes, categories and exam attempt history,
- `/teoria/egzamin-probny` timed trial exam,
- `/teoria/szybka-powtorka` adaptive quick review,
- `/teoria/twoje-bledy` active mistake review,
- `/teoria/kategorie/[categoryId]` category-scoped practice.

## Backend-backed flows

The dashboard and practice pages read data from the authenticated Django API through server helpers and server actions:

```text
GET  /api/v1/theory/summary/
GET  /api/v1/theory/categories/
GET  /api/v1/theory/categories/{categoryId}/questions/
POST /api/v1/theory/categories/{categoryId}/questions/{sourceQuestionId}/answer/
GET  /api/v1/theory/quick-review/
POST /api/v1/theory/quick-review/{sourceQuestionId}/answer/
GET  /api/v1/theory/mistakes/
POST /api/v1/theory/mistakes/{sourceQuestionId}/answer/
GET  /api/v1/theory/exam-attempts/
```

The trial exam uses frontend route handlers under `src/app/api/theory/exam-session/`. Those handlers adapt browser requests to the backend exam-session contract and keep the active timed session isolated from generic practice flows.

## Shared question flow

Quick review, mistakes and category practice use `useTheoryQuestionFlow()`. The hook owns the common client state machine:

1. track the current question and selected answer,
2. submit the answer through a mode-specific server action,
3. show feedback returned by the backend,
4. remove or requeue the question according to the mode rule,
5. expose restart and next-question actions for the page.

Mode-specific clients should keep only copy, links and the server action wiring locally. Shared answer labels and scope labels live in `lib/question-format.ts`.

## Answer UI consistency

Answer options should stay visually consistent across all theory flows:

- use `TheoryAnswerOptions` for quick review, mistakes and category practice,
- use the shared `AnswerOptionKey` for answer-key pills and TAK/NIE icons,
- keep selected answers on the same primary ring/background pattern as the trial exam,
- keep correct and wrong feedback states on the same green/red border and background pattern,
- keep answer option cards full-width, rounded and keyboard-focusable.

The timed trial exam still uses `ExamAnswerOption` because it needs native radio semantics and strict disabling during timed phases. It imports the same `AnswerOptionKey`, so visual changes to the answer marker should be made once in `components/AnswerOptionKey.tsx`.

## Feedback panels

Practice modes show immediate backend feedback through `TheoryFeedbackPanel`. The answer cards already highlight the selected wrong answer and the correct answer, so the feedback panel should focus on the outcome, the selected/correct labels and the optional explanation returned by the backend.

## Refactor guidelines

- Keep exam-session timing, storage and API-client logic inside `egzamin-probny/` unless it is useful for non-timed practice modes.
- Keep generic theory labels, answer helpers and presentation components in `teoria/lib/` and `teoria/components/`.
- Do not duplicate answer-card styles in route clients; extend `TheoryAnswerOptions` or `AnswerOptionKey` instead.
- Update this document when adding a new theory practice mode or changing the backend answer contract.
