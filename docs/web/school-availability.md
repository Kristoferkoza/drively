# School availability

Availability pages manage the real working calendar used when staff schedule driving lessons.

## Routes

Instructor calendar read view:

```text
/szkoly/[uuid]/lekcje/kalendarz
```

School working-hours calendar:

```text
/szkoly/[uuid]/szkola/kalendarz
```

Instructor recurring schedule:

```text
/szkoly/[uuid]/szkola/moj-grafik
```

Instructor vacation and one-off unavailability:

```text
/szkoly/[uuid]/szkola/urlopy
```

Instructor extra one-off work slots:

```text
/szkoly/[uuid]/szkola/dodatkowa-dostepnosc
```

School-wide working hours and school date exceptions:

```text
/szkoly/[uuid]/szkola/godziny-pracy
```

## Calendar view

`/lekcje/kalendarz` is the instructor-facing calendar built on `GET /api/v1/schools/memberships/{schoolUuid}/calendar/range/`. It shows a one-day hour timeline on mobile and a week timeline on larger screens; the previous/next chevrons move by one day on mobile and by one week on wider screens. Instructors see their own lessons, proposals, bookable slots, availability and unavailable periods. Staff with broader lesson/availability permissions can switch to a selected instructor; the view no longer offers a combined all-instructors mode because day planning needs one concrete instructor context. Date navigation and the legend are part of the reusable calendar component: the selected week and day sit between icon-only previous/next chevrons, today and calendar-popover actions stay beside them, and the legend is rendered below the visual grid while preserving query filters such as the selected instructor. Calendar rectangles intentionally show only the time and title; clicking an item opens a Drawer details panel with status, note, instructor, metadata and domain actions. Non-blocking availability is rendered as a quiet background block in the timeline, so concrete lesson and slot cards do not visually collide with its label. Empty hour cells in the instructor calendar reveal a plus action on hover/focus only when they do not overlap a blocking calendar item, opening a dialog prefilled with that date and time. The dialog can create a bookable slot or send a proposed lesson to a selected learner, and it closes after a successful submission.

`/szkola/kalendarz` is limited to school-wide working hours and school unavailability. It intentionally hides instructor lessons, instructor availability and bookable lesson slots. Future school-wide events such as team meetings or integration events should be added to this view, not to the instructor calendar.

## Backend endpoints

Instructor availability is backed by:

```text
GET/PATCH /api/v1/schools/memberships/{school_uuid}/availability/me/
```

School availability is backed by:

```text
GET/PATCH /api/v1/schools/memberships/{school_uuid}/availability/
```

The same endpoint accepts partial updates. The weekly form sends only `weeklyAvailability`, while school-wide date exceptions still use `dateExceptions` replacement semantics. Instructor `Urlopy` and `Dodatkowe terminy` use dedicated `POST/DELETE /availability/me/date-exceptions/` actions for individual rows, so adding or removing one entry no longer replaces the whole exception list. Server actions keep this flow split into payload parsing, API calls and route revalidation helpers, so `availability-actions.ts` stays a small composition module.

## Weekly availability

`AvailabilityWeeklyEditor` edits the recurring weekly schedule and supports multiple slots per day. Each enabled day must have at least one non-overlapping range, so instructors and schools can model breaks, split shifts or evening availability without using one-off exceptions. The read-only weekly preview is rendered below the editor instead of in a side column, so long slot lists do not stretch the page horizontally on wide screens.

## Vacations and extra availability

Instructor date exceptions are split into two business flows instead of one technical exception editor:

- `Urlopy` creates full-day unavailable ranges from a date range `od-do` and stores them as `isAvailable=false` rows with `00:00-23:59` hours.
- `Dodatkowe terminy` creates a single-day extra work slot and stores it as an `isAvailable=true` row with the selected time range.

Both flows keep their shell editors small: form state and submission preparation stay in `VacationLeaveEditor` / `ExtraAvailabilityEditor`, while confirmation and conflict dialogs live in adjacent dialog components and shared counter/error helpers live next to each editor. The flows show a confirmation dialog before saving. The dialogs use the shared project `DatePicker` components instead of native date inputs. Their content is scrollable, so long lesson-conflict or overlap summaries stay usable on smaller screens. The vacation dialog summarizes the date range, calendar day count, how many selected days are part of the instructor's weekly schedule and lesson conflicts returned by backend preview. If conflicts exist, the dialog lists the affected lessons, shows reschedule/cancel actions when the user has lesson-management permissions, links back to upcoming lessons as a fallback and disables final vacation confirmation until preview no longer returns conflicts. The extra work-slot dialog summarizes the date, time range and additional hours, and warns when the selected range overlaps the standard weekly schedule. It does not show lesson-conflict warnings, because adding available time cannot invalidate existing lessons and preview conflicts may come from unrelated already planned unavailability rows. If the chosen day already has a vacation or another unavailable range, the UI blocks the flow before preview and opens a dialog that sends the user to `Urlopy` to remove that unavailable period first. If the chosen range overlaps an existing extra work slot, the UI shows a friendly duplicate-range dialog before calling preview, so users are asked to change hours or remove the older slot instead of seeing a technical validation error. If the overlap with the weekly schedule leaves corrected ranges, the dialog saves only those effective extra fragments after confirmation. A single selected range can therefore create several date exception rows when the standard weekly schedule splits the real extra availability into separate parts.

Both views show already planned entries below the form. Vacation entries and extra availability entries are filtered separately in the UI and use a full-width operational list instead of nested cards. The list header shows a short description and item count, full-day vacation rows display `Cały dzień` instead of technical `00:00-23:59` hours, and each row keeps the delete action next to the affected date range. Adjacent full-day vacation rows with the same note are grouped visually into one date range, and deleting that grouped range sends all row UUIDs to the backend. Delete buttons are domain-specific: extra work slots use `Usuń termin`, a single unavailable day uses `Usuń dzień`, and grouped vacations use `Usuń cały zakres (N dni)`. Before a delete is submitted, the list calls availability preview with the proposed exception list after removal. If removing an extra work slot would make a future lesson fall outside availability, the confirmation dialog lists the affected lessons and blocks the destructive action until the lesson is moved or cancelled. Adding a new entry sends only the new exception row or rows. Extra availability can send multiple rows from one confirmation when backend overlap suggestions contain several disjoint fragments. Preview still uses the full proposed exception list so the backend can calculate lesson conflicts, delete consequences and weekly-schedule overlaps before the user confirms.

## Student booking from instructor availability

The learner course `Jazdy` tab (`/moje-kursy/[courseUuid]/jazdy`) renders a
calendar built on the shared `ScheduleCalendar`, backed by the student calendar
range endpoint:

```text
GET  /api/v1/schools/my-courses/{courseUuid}/calendar/range/
POST /api/v1/schools/my-courses/{courseUuid}/lessons/
```

`StudentCourseCalendar` shows the learner's own course lessons together with
every materialized bookable slot from the assigned instructor, each slot keeping
its real length instead of forcing a single duration. The slot detail Drawer
exposes a reserve action that submits only `bookableSlotUuid`; the backend
resolves the exact start, end and vehicle from the current slot state, so
learners cannot create arbitrary start times inside a broad availability window.
The calendar marks slots that need more practice hours than the course still
allows (`canReserve=false`) instead of hiding them, and shows a capacity banner
when no practice hours remain.

The reusable calendar stays domain-agnostic: `_calendar/student-calendar-adapter.ts`
maps the range read model onto `ScheduleCalendarEvent`, and the bookable-slot
reserve button is injected through the calendar's `renderEventActions`
extension point, so no calendar rendering logic is duplicated in `moje-kursy`.

`CourseLessonBookingCard` remains as the slot-list fallback when the course has
no active assigned instructor (the range endpoint returns `400`, the fetcher
returns `null`, and the page renders the card, which explains the instructor or
availability situation). It still consumes
`GET /api/v1/schools/my-courses/{courseUuid}/lessons/available-slots/` and the
60/90/120 minute `czas` toggle.

Active lesson proposals created by the school also block availability until the
learner accepts, declines or the proposal expires 24 hours before start. Public
booking, slot-management UI and a full cancellation policy remain backlog items.

## School-wide date exceptions

`AvailabilityDateExceptionsEditor` remains the generic one-off date exception form for school-wide working hours in `Godziny pracy`.

- `isAvailable=false` marks an unavailable range, such as school closure,
- `isAvailable=true` marks an additional available range, such as a weekend duty outside the weekly schedule,
- `00:00-23:59` is used for full-day closure.

Date exceptions are submitted as a full replacement list for the selected owner. Removing a row from the form removes that exception on save. Keep future row-level UI changes in `date-exceptions/AvailabilityDateExceptionRow.tsx` instead of growing the editor shell again.

## Conflict handling

The backend rejects availability changes that would invalidate future scheduled lessons. Before confirmation, vacation dialogs call the backend preview endpoint to show lesson conflicts and keep the confirmation button disabled while the preview still contains conflicting scheduled lessons. Extra-availability dialogs call the same preview endpoint only for weekly-schedule overlap suggestions and intentionally ignore lesson-conflict payloads, because those conflicts are relevant for unavailability changes, not for adding additional available time. Delete confirmations also call preview before submitting the `DELETE`, so users see the same conflict list before removing a vacation range or an extra work slot. Final `POST/DELETE` actions remain protected by the backend conflict validation, so concurrent changes cannot bypass the server-side source of truth.

## Important files

- `src/app/(dashboard)/szkoly/[uuid]/lekcje/kalendarz/page.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/kalendarz/page.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/_calendar/components/*`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/moj-grafik/page.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/urlopy/page.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/urlopy/components/VacationLeaveEditor.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/urlopy/components/VacationLeaveConfirmationDialog.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/urlopy/components/vacationLeaveEditorHelpers.ts`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/dodatkowa-dostepnosc/page.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/dodatkowa-dostepnosc/components/ExtraAvailabilityEditor.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/dodatkowa-dostepnosc/components/ExtraAvailabilityDialogs.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/dodatkowa-dostepnosc/components/extraAvailabilityEditorHelpers.ts`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/godziny-pracy/page.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/moj-grafik/components/AvailabilityWeeklyEditor.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/moj-grafik/components/AvailabilityDateExceptionsEditor.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/moj-grafik/components/date-exceptions/*`
- `src/app/(dashboard)/szkoly/[uuid]/lib/availability-actions.ts` - action exports for instructor and school availability.
- `src/app/(dashboard)/szkoly/[uuid]/lib/availability-payload.ts` - `FormData` parsing, Zod validation and backend payload mapping.
- `src/app/(dashboard)/szkoly/[uuid]/lib/availability-action-factory.ts` - shared PATCH action factory.
- `src/app/(dashboard)/szkoly/[uuid]/lib/availability-revalidation.ts` - route revalidation paths.
- `src/app/(dashboard)/moje-kursy/[uuid]/jazdy/page.tsx` - learner calendar view with the booking card fallback.
- `src/app/(dashboard)/moje-kursy/_calendar/StudentCourseCalendar.tsx` - learner calendar built on the shared `ScheduleCalendar`.
- `src/app/(dashboard)/moje-kursy/_calendar/student-calendar-adapter.ts` - maps the range read model onto generic calendar events.
- `src/app/(dashboard)/moje-kursy/_calendar/student-calendar-schemas.ts` - Zod validation for the student calendar range response.
- `src/app/(dashboard)/moje-kursy/_calendar/StudentSlotReserveAction.tsx` - in-Drawer reserve action submitting `bookableSlotUuid`.
- `src/app/(dashboard)/moje-kursy/components/CourseLessonBookingCard.tsx` - student course slot reservation card (no-instructor fallback).
- `src/app/(dashboard)/moje-kursy/lib/actions.ts` - `reserveMyCourseLessonAction` mutation for student reservations.
- `src/app/(dashboard)/szkoly/[uuid]/lib/availability-schemas.ts` - validates enabled days, per-day slots and overlapping ranges.

## Kalendarz i sloty rezerwacyjne

The reusable visual calendar lives in `src/components/schedule-calendar`. It contains the generic day/week renderer, URL-aware date navigation, Drawer event details, bottom legend rendering, timeline math, event styling, shared date helpers, visual event roles and typed extension points for feature-specific actions. The implementation uses English JSDoc because the component is expected to become a cross-product primitive and should be understandable without reading any school-domain code first. School and lesson pages now pass normalized calendar events into this global component instead of keeping timeline rendering inside the school feature folder.

Zakładka `Lekcje -> Kalendarz` pokazuje dzienną siatkę godzinową instruktora na telefonie i tygodniowy widok na większych ekranach. Na telefonie strzałki poprzedni/następny przesuwają widok o jeden dzień, a na szerszych ekranach o tydzień. Widok lekcji nie pokazuje grafiku szkoły; tłem jest wyłącznie subtelna warstwa dostępności wybranego instruktora, bo generowanie i ręczne dodawanie slotów opiera się na jego grafiku. Sloty rezerwacyjne i propozycje lekcji są tworzone z poziomu plusa w pustej kratce kalendarza: dialog otwiera się z uzupełnioną datą oraz godzinami, a po poprawnym zapisie zamyka się i odświeża widok. Plus pojawia się tylko wtedy, gdy dana godzina nie koliduje z blokującym wpisem, więc użytkownik nie dostaje osobnego formularza ponad kalendarzem i nie tworzy duplikatów nad lekcjami, urlopami ani istniejącymi slotami. Aktywny slot można ukryć bezpośrednio z jego karty w kalendarzu; po ukryciu nie będzie już dostępny dla kursantów ani widoczny jako wolny termin w kalendarzu. Zakładka `Szkoła -> Kalendarz` pozostaje widokiem godzin pracy szkoły i przyszłych wydarzeń ogólnoszkolnych.
