# School lessons

The school lesson pages use the membership-scoped lessons API:

```text
GET /api/v1/schools/memberships/{school_uuid}/lessons/
```

The response follows the shared list shape:

```ts
{
  items: DrivingLesson[];
  totalCount: number;
}
```

`totalCount` is counted by the backend after filters and before pagination. The frontend should render only the current page and pass `limit` and `offset` derived from the URL pagination params.

## Area navigation

The school lessons area uses route-backed tabs:

- `/szkoly/{schoolUuid}/lekcje` - overview with counters and shortcuts to the operational lesson tabs.
- `/szkoly/{schoolUuid}/lekcje/nadchodzace` - filterable upcoming lessons list, including today/tomorrow filters.
- `/szkoly/{schoolUuid}/lekcje/kalendarz` - instructor calendar. Instructors see their own schedule; staff with broader permissions can pick one instructor.
- `/szkoly/{schoolUuid}/lekcje/rozliczenia` - past scheduled lessons that still require completion or no-show settlement. This tab is shown only to instructors and staff who can manage lessons.
- `/szkoly/{schoolUuid}/lekcje/przeszle` - completed, cancelled, no-show and older scheduled lessons history.

The tabs are built from the shared school area navigation config, so the frontend hides inaccessible entries before rendering `TabNav` and guards the restricted settlement tab against direct URL entry. The root `/lekcje` route is a real overview page, not a redirect, so the school dashboard card always opens a contextual area with tabs.

## URL params

The upcoming lessons page fetches license categories from the backend and stores these params in the URL:

- `szukaj` - student search phrase.
- `termin` - `today`, `tomorrow` or `next_7_days`.
- `kategoria` - license category code.
- `page` - zero-based page index handled by the shared pagination helper.
- `pageSize` - one of the supported values from `PAGE_SIZE_OPTIONS`; unsupported manual values fall back to the default page size.

Changing a filter resets `page` to `0`, so the page never remains on an out-of-range offset after narrowing the result set.

The settlement and past lessons pages also use shared pagination params but do not currently expose extra filters. Student-context fetches can additionally pass `enrollmentUuid` to narrow the backend list to one course, and standalone-hour-balance views can pass `drivingHourBalanceUuid`.

## Scheduling options and conflicts

`getSchoolLessonSchedulingOptions()` fetches the scheduling options used by the lesson dialog. The backend can optionally filter options by category, but the current dialog fetches the full payload and `LessonScheduleFields` filters instructors and vehicles client-side after a student is selected. This lets staff switch students without a second request and prevents sending an instructor or vehicle that does not support the selected course category. Defaults and category-derived identifiers live in `lesson-schedule-defaults.ts`, while select filtering and option labels live in `lesson-schedule-options.ts`, so `LessonScheduleDialog` stays focused on open state, form wiring, submit handling and field composition.

The dialog disables submit when the selected category has no matching instructor or no active matching vehicle. Student detail pages reuse the same dialog with options narrowed to the current course enrollment and with the assigned instructor passed as the preferred default. On create, staff can also mark the lesson as `Wyślij jako propozycję terminu`. That sends `requiresStudentConfirmation=true`, changes the submit label to `Wyślij propozycję` and creates a lesson that waits for the learner's decision instead of being immediately scheduled. Backend validation rejects proposals starting within 24 hours, because the learner would no longer have a valid confirmation window.

After selecting a lesson source, instructor, vehicle, date and lesson duration, `LessonAvailableSlotsPicker` calls `getLessonAvailableSlotsAction()`, which reads:

```text
GET /api/v1/schools/memberships/{schoolUuid}/lessons/available-slots/
```

The action sends `instructorUuid`, `dateFrom`, `dateTo`, `durationMinutes`, `stepMinutes`, and optional filters from the current form: `vehicleUuid`, `enrollmentUuid` or `drivingHourBalanceUuid`. The picker fetches a short seven-day window starting from the selected date. It keeps the selected day visible and additionally shows the nearest following days that have free start times. Clicking a suggested slot writes both `lessonDate` and `startTime` back into the form, so staff can quickly move to the next available day without closing the dialog. Manual time entry remains available because the list is a scheduling aid; final validation still happens when the lesson is saved to catch race conditions and other backend-only conflicts.

Backend scheduling conflicts use a stable field-level shape:

```ts
{
    conflicts: Array<{ field: string; message: string }>;
}
```

`src/app/(dashboard)/szkoly/[uuid]/lekcje/lib/lesson-action-errors.ts` maps those conflicts into `FormState.fieldErrors`, and `LessonScheduleDialog` renders them under the affected controls. The same mapping is also used when the server action rejects malformed `FormData`, so controlled fields such as `DatePicker`, `SingleSelect` and the proposal checkbox get visible inline errors instead of only a generic toast. The supported field keys include source, instructor, vehicle, date, time, duration, topic and location fields.

`useHookFormActionState` merges React Hook Form's validated values back into the submitted `FormData` before calling a server action. This keeps non-native controls reliable and avoids discrepancies where client validation succeeds but the server action receives an incomplete native form payload.

Instructor-created bookable slot ranges use the shared `TimeInput` control for both boundaries and shared `src/lib/time` validation before showing the slot-count summary. Empty cells in the instructor calendar expose create actions every 30 minutes while pre-filling a standard 90-minute range, so staff can start slots or lesson proposals at natural times such as `16:00` and `16:30` without producing odd minute values. The bookable-slot form also defaults its duration selector to the clicked range when it matches 60, 90 or 120 minutes. Before submit, the slot form compares the selected range with the currently visible instructor availability, then shows whether the range fits, is outside availability or collides with an existing blocking calendar entry. Empty-cell dialogs are locked to the instructor currently selected in the calendar filter; changing the instructor requires changing the calendar context first, which keeps availability previews and proposal options consistent with the visible timeline. Lesson proposals opened from the calendar now prefer a student or standalone-hour balance whose category is taught by the selected instructor, and a locked instructor is never silently swapped after the student source changes. If the selected student category is not supported by that instructor, the read-only instructor field explains the mismatch and submit stays disabled until staff pick a compatible source or change the calendar instructor. `TimeInput` submits normalized `HH:mm` values and its arrow/minute controls move by 15 minutes by default. Lesson scheduling schemas also normalize visual whitespace before validation, so both bookable-slot dialogs and lesson-proposal dialogs are protected from display-only values such as `13 : 00`. This keeps the calendar dialog aligned with the rest of the scheduling UI and avoids native time inputs.

The lesson calendar focuses on the selected instructor: it shows lessons, bookable slots, unavailable blocks and a subtle `secondary` instructor-availability background, while school opening hours stay in `Szkoła -> Kalendarz`. The instructor calendar toolbar includes `Wygeneruj sloty`, which opens a preview-first generator for the currently selected instructor. The instructor can edit their default generator duration in `Szkoła -> Mój grafik`; the dialog uses the shared `DatePicker` in `range` mode and calls `generate-preview` with the selected date range, the selected instructor's preferred duration (`60`, `90` or `120`) and the `replaceExistingFreeSlots` flag, then renders the returned proposals as an editable draft list grouped by day in styled collapsible accordions and sorted chronologically. Staff can add a manual proposal to the draft, duplicate an existing proposal, copy a proposal to the next day, remove proposals or adjust date/time/duration before submitting. When the user changes a draft slot start time or duration, the dialog recalculates the end time automatically, so the edited range stays aligned with the selected 60/90/120-minute duration unless the input is invalid or would cross midnight. The draft summary uses the shared Polish pluralizer, so per-day counters render `slot`, `sloty` and `slotów` correctly. The draft is validated in the browser before `generate-commit`: proposed slots must use a valid date, valid `HH:mm` times, end after start, match the selected duration and not overlap with another proposal for the same date. The final status box sits directly above `Zapisz wygenerowane sloty`: errors are red and block submit, valid drafts with gaps inside visible instructor-availability ranges show a yellow warning, and fully continuous valid drafts show a green ready-to-save message. The final submit still calls `generate-commit` with the edited list and any `existingSlotUuidsToDelete` returned by preview, so backend validation and transactional conflict checks remain the source of truth. The draft and diagnostics accordions share the same rounded day-header styling, subtle open-state background and status-colored borders for errors and warnings. The diagnostics panel starts with summary cards for ready days, days requiring attention, blocking ranges and free slots that will be replaced. Diagnostic day headers include compact badges based on typed warning codes, such as `brak dostępności`, `całość zablokowana`, `przeszły dzień`, `za krótki zakres`, `blokada lekcją`, `blokada niedostępnością`, `blokada istniejącym slotem` and `sloty do zastąpienia`, so staff can understand why a day needs attention without expanding every row. Diagnostic warnings are parsed as typed objects with stable codes (`no_availability`, `fully_blocked`, `past_day`, `too_short_remaining_range`) and display messages, while blocking ranges use stable source codes (`scheduled_lesson`, `instructor_unavailability`, `existing_bookable_slot`) with display labels and source-specific descriptions. In the expanded day details, lesson blockers show the student plus topic/category details, unavailability blockers show the note when present, existing slot blockers explain why they block generation, and replacement ranges show the concrete slot label, UUID-backed identity and explanation that the slot is safe to delete during commit. Frontend logic therefore does not depend on Polish message text. The backend diagnostics panel can be filtered to show only days requiring attention, and the visible list can be narrowed further by a specific attention reason or block type (`brak slotów`, `brak dostępności`, `całość zablokowana`, `przeszły dzień`, `za krótki zakres`, `blokady: lekcje`, `blokady: niedostępności`, `blokady: sloty`) so longer date ranges stay readable. Detailed blocked ranges inside a day are grouped by stable source into `Lekcje`, `Niedostępności` and `Istniejące sloty`, which keeps dense diagnostics readable without mixing different block types in one list. When commit fails because the preview became stale, for example after another lesson, slot or availability change, the dialog keeps the draft open and renders an inline warning with a refresh-preview hint instead of relying only on a toast.

## Frontend contracts

Relevant files:

- `src/lib/lesson/schemas.ts` - `drivingLessonListResponseSchema`, `rawDrivingLessonSchema`, scheduling options and related types.
- `src/lib/lesson/available-slots.ts` - date-window, message and visible-day helpers for free lesson slot suggestions.
- `src/app/(dashboard)/szkoly/[uuid]/lib/api.ts` - `getSchoolLessons`, `getSchoolLessonSchedulingOptions` and `getSchoolLessonAvailableSlots` fetchers.
- `src/app/(dashboard)/szkoly/[uuid]/lekcje/page.tsx` - lesson area overview with counters fetched from the membership lessons API.
- `src/app/(dashboard)/szkoly/[uuid]/lekcje/components/LessonsOverview.tsx` - overview summary cards and shortcuts to route-backed lesson tabs.
- `src/app/(dashboard)/szkoly/[uuid]/lekcje/lib/actions.ts` - stable server-action entrypoint re-exporting lesson mutations and reading available lesson slots for the client dialog.
- `src/app/(dashboard)/szkoly/[uuid]/lekcje/lib/lesson-actions.ts` - action composition in the `parse -> call API -> revalidate` shape.
- `src/app/(dashboard)/szkoly/[uuid]/lekcje/lib/lesson-action-payload.ts` - `FormData` parsing and backend payload mapping.
- `src/app/(dashboard)/szkoly/[uuid]/lekcje/lib/lesson-action-errors.ts` - backend conflict and field-error mapping.
- `src/app/(dashboard)/szkoly/[uuid]/_shared/lib/schoolAreaNavigation.ts` - route-backed lesson tab config and access rules.
- `src/app/(dashboard)/szkoly/[uuid]/lekcje/lib/searchParams.ts` - URL pagination/filter loader.
- `src/app/(dashboard)/szkoly/[uuid]/lekcje/nadchodzace/components/UpcomingLessons.tsx` - shared list renderer for upcoming and past lessons.
- `src/app/(dashboard)/szkoly/[uuid]/lekcje/nadchodzace/components/LessonScheduleDialog.tsx` - category-aware dialog shell for lesson scheduling.
- `src/app/(dashboard)/szkoly/[uuid]/lekcje/nadchodzace/components/LessonScheduleFields.tsx` - field composition, selected-student resource synchronization and the optional proposal checkbox for new lessons.
- `src/app/(dashboard)/szkoly/[uuid]/lekcje/nadchodzace/components/LessonAvailableSlotsPicker.tsx` - client-side free-slot suggestions that update the manual start-time field.
- `src/app/(dashboard)/szkoly/[uuid]/_calendar/components/BookableSlotsForm.tsx` - instructor-side bookable slot creation form used from empty calendar cells.
- `src/app/(dashboard)/szkoly/[uuid]/_calendar/components/BookableSlotGenerationDialog.tsx` - small preview-first generator dialog shell for date-range instructor bookable slots.
- `src/app/(dashboard)/szkoly/[uuid]/_calendar/components/bookable-slot-generation-dialog/useBookableSlotGenerationDialog.ts` - state, actions and draft mutation logic for the generator dialog.
- `src/app/(dashboard)/szkoly/[uuid]/_calendar/components/bookable-slot-generation-dialog/BookableSlotGenerationSettingsForm.tsx` - preview settings form with range picker, duration and replace-mode controls.
- `src/app/(dashboard)/szkoly/[uuid]/_calendar/components/bookable-slot-generation-dialog/BookableSlotGenerationDraftReview.tsx` - generated draft review form, note field and submit area.
- `src/app/(dashboard)/szkoly/[uuid]/_calendar/components/bookable-slot-generation-dialog/BookableSlotGenerationDayAccordion.tsx` - shared styled day accordion wrapper, headers and status pills used by generator draft and diagnostics panels.
- `src/app/(dashboard)/szkoly/[uuid]/_calendar/components/bookable-slot-generation-dialog/BookableSlotDraftAccordion.tsx` - editable generated slot rows rendered inside the shared day accordion.
- `src/app/(dashboard)/szkoly/[uuid]/_calendar/components/bookable-slot-generation-dialog/BookableSlotGenerationStatusMessages.tsx` - red/yellow/green save status boxes for generator drafts.
- `src/app/(dashboard)/szkoly/[uuid]/_calendar/components/bookable-slot-generation-dialog/BookableSlotGenerationDiagnosticsPanel.tsx` - backend-backed per-day preview diagnostics showing instructor availability, remaining ranges and blockers used by the generator.
- `src/app/(dashboard)/szkoly/[uuid]/_calendar/components/bookable-slot-generation-dialog/bookable-slot-generation-dialog-utils.ts` - generator-dialog payload, summary and Polish counter formatting helpers.
- `src/app/(dashboard)/szkoly/[uuid]/_calendar/lib/bookable-slot-generation.ts` - generated-slot response schemas and editable draft helpers.
- `src/app/(dashboard)/szkoly/[uuid]/_calendar/components/bookable-slot-availability.ts` - client-side availability/collision preview for the bookable slot dialog.
- `src/app/(dashboard)/szkoly/[uuid]/_calendar/components/calendar-instructor-context.ts` - instructor-context helpers that lock empty-cell slot and proposal forms to the currently selected calendar instructor.
- `src/app/(dashboard)/szkoly/[uuid]/lekcje/nadchodzace/components/lesson-schedule-defaults.ts` - default values derived from the edited lesson and scheduling options.
- `src/app/(dashboard)/szkoly/[uuid]/lekcje/nadchodzace/components/lesson-schedule-options.ts` - option filtering and select-label mapping.
- `src/app/(dashboard)/moje-kursy/components/CourseLessonBookingCard.tsx` - student-side slot list and reservation forms.
- `src/app/(dashboard)/moje-kursy/components/CourseLessonProposalResponseForm.tsx` - accept/decline forms for proposed lessons shown on the next-lesson card.
- `src/app/(dashboard)/moje-kursy/lib/api.ts` - `getMyCourseAvailableLessonSlots`, `reserveMyCourseLesson` and `respondToMyCourseLessonProposal` helpers.

The list renderer receives `totalCount` separately from grouped page items so pagination remains correct even when the current page is grouped by date.

## Course lessons and standalone hour balances

The scheduling dialog now treats the lesson source as a single UI choice named `lessonSourceKey`. The value is mapped in the server action to exactly one backend field:

- `enrollmentUuid` for lessons booked from an active course enrollment,
- `drivingHourBalanceUuid` for lessons booked from a standalone driving-hour balance.

The backend still receives explicit source fields, but the UI avoids rendering two competing student selectors. Field errors for `enrollmentUuid` and `drivingHourBalanceUuid` are both displayed under the source selector.

`LessonSchedulingOptions` includes `drivingHourBalances` next to `students`, `instructors` and `vehicles`. The source selector merges active course enrollments and bookable balances. When editing an existing lesson, the current source is preserved as an option even if the balance has no extra units available beyond the already scheduled lesson.

Lessons returned by the API expose `sourceType`, optional `courseEnrollmentUuid`, optional `drivingHourBalanceUuid` and optional `serviceName`. Upcoming lesson rows show a `Saldo godzin` badge for standalone balance lessons, while course lessons keep the existing visual treatment.

## Student course booking

The reusable visual calendar lives in `src/components/schedule-calendar`. It contains the generic day/week renderer, timeline math, event styling, legend rendering, shared date helpers, visual event roles and typed extension points for feature-specific actions. The implementation uses English JSDoc because the component is expected to become a cross-product primitive and should be understandable without reading any school-domain code first. School and lesson pages now pass normalized calendar events into this global component instead of keeping timeline rendering inside the school feature folder.

Student course details reuse the instructor availability engine through
student-scoped endpoints:

```text
GET /api/v1/schools/my-courses/{courseUuid}/lessons/available-slots/
POST /api/v1/schools/my-courses/{courseUuid}/lessons/
```

`CourseLessonBookingCard` renders only for active courses. It shows prepared
bookable slots of the actually assigned instructor, lets the learner filter them
by 60, 90 or 120 minute duration via the `czas` query param and submits only the
selected `bookableSlotUuid` to `reserveMyCourseLessonAction`. The backend
resolves the exact time range and vehicle from the current slot state, then
revalidates school/instructor availability, student/instructor/vehicle conflicts
and remaining course practice hours before creating a scheduled lesson.

`CourseNextLessonCard` also handles lessons with
`requiresStudentConfirmation=true`. It shows the proposal deadline, renders the
`Do potwierdzenia` status badge and exposes `Potwierdź termin` /
`Odrzuć propozycję` actions when the backend marks the current user as allowed
to respond. The action calls:

```text
PATCH /api/v1/schools/my-courses/{courseUuid}/lessons/{lessonUuid}/response/
```

Accepted proposals become scheduled lessons and rejected proposals are removed
from the learner's active plan. Active proposals still reserve the same
instructor, student, vehicle and practice capacity as scheduled lessons, so
free-slot suggestions and practice-balance summaries do not overbook a pending
decision.

## Lesson topic and start location

`LessonScheduleDialog` captures the lesson topic, optional `startLocation` and optional `startLocationNote`. The shared `DrivingLesson` schema exposes these values as `topic`, `topicLabel`, `startLocation` and `startLocationNote`.

Upcoming and past lesson rows show the start location when it is present, and the student course details tab shows the same location and access note in the recent lessons card. The student-facing next-lesson card also shows the start location so the learner does not need to infer it from the school address.
