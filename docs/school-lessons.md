# School lessons

School lesson management is available from the school work panel and uses membership-scoped endpoints.

Base path:

```text
/api/v1/schools/memberships/{school_uuid}/lessons/
```

## List lessons

```text
GET /api/v1/schools/memberships/{school_uuid}/lessons/
```

Supported query params:

- `status` - one or more lesson statuses (`PROPOSED`, `SCHEDULED`, `COMPLETED`, `CANCELLED`, `EXPIRED`, `NO_SHOW`) or lowercase aliases (`proposed`, `scheduled`, `completed`, `cancelled`, `expired`, `no_show`).
- `search` / `szukaj` - searches by student first name, last name or e-mail.
- `category` / `kategoria` - filters by license category code.
- `enrollmentUuid` / `courseUuid` / `course` - filters course lessons to one course enrollment. Student detail views should use this instead of client-side slicing when they need a full lesson list.
- `drivingHourBalanceUuid` / `balanceUuid` / `balance` - filters standalone driving-hour-balance lessons to one purchased balance.
- `term` / `termin` - date shortcut: `today`, `tomorrow`, `next_7_days`.
- `scope` - `upcoming` or `past`.
- `limit` - page size. Invalid values use the default page size and values above 100 are capped at 100.
- `offset` - zero-based offset. Invalid or negative values fall back to zero.

Response shape:

```json
{
  "items": [
    {
      "uuid": "...",
      "status": "scheduled",
      "date": "2026-05-26",
      "startTime": "10:00:00",
      "endTime": "11:30:00",
      "studentName": "Lena Kursantka",
      "studentEmail": "lena@example.com",
      "instructorName": "Adam Instruktor",
      "vehicleName": "Toyota Yaris",
      "category": "B",
      "schoolUuid": "...",
      "schoolName": "OSK Lekcje",
      "sourceType": "course_enrollment",
      "courseEnrollmentUuid": "...",
      "drivingHourBalanceUuid": null,
      "serviceName": "",
      "instructorUuid": "...",
      "vehicleUuid": "...",
      "practiceUnits": 1.5,
      "cancellationReason": "",
      "canComplete": true,
      "canMarkNoShow": true,
      "canReschedule": true,
      "canCancel": true,
      "requiresStudentConfirmation": false,
      "confirmationDeadlineAt": null,
      "canAcceptProposal": false,
      "canDeclineProposal": false
    }
  ],
  "totalCount": 1
}
```

`totalCount` is calculated after filters and before pagination. The frontend should use it to render pagination controls and should not request a large fixed `limit` just to build the current page.

## Scheduling options

```text
GET /api/v1/schools/memberships/{school_uuid}/lessons/options/
```

The options endpoint returns active course enrollments, active driving-hour balances, instructors with lesson teaching permission, and active vehicles. It accepts an optional `category` / `kategoria` query param. When a category is provided, the response is narrowed to enrollments, balances, instructors and vehicles that can be used for that license category. The read model is built in `apps/schools/services/lesson_options.py`, while the API view only resolves the membership and query params.

Frontend scheduling dialogs should still filter options client-side after a student or balance is selected, because one unfiltered options payload is enough for switching between rows without an extra request. The backend filter is available for category-specific screens and future autocomplete flows.

Balances are returned in `drivingHourBalances` and include `availableUnits`, `scheduledUnits`, `usedUnits`, `unitLabel`, student details and service name. Only balances with at least one bookable unit are returned. A bookable unit is a purchased unit that is not already used and not already reserved by a scheduled lesson or an active lesson proposal.

## Available lesson slots

```text
GET /api/v1/schools/memberships/{school_uuid}/lessons/available-slots/
```

This endpoint returns bookable time suggestions for a selected instructor. It is intended for scheduling and rescheduling dialogs, so the frontend can show real slots instead of asking the user to manually compare weekly availability, vacations, extra terms, existing instructor lessons and, when `vehicleUuid` is provided, existing lessons for the selected vehicle, and when `enrollmentUuid` or `drivingHourBalanceUuid` is provided, existing lessons for the selected student.

Query params:

- `instructorUuid` - required user UUID of the instructor.
- `vehicleUuid` - optional vehicle UUID; when present, slots occupied by that active school vehicle are removed.
- `enrollmentUuid` - optional course enrollment UUID; when present, slots occupied by the same student are removed.
- `drivingHourBalanceUuid` - optional driving-hour balance UUID; when present, slots occupied by the same student are removed. It cannot be sent together with `enrollmentUuid`.
- `dateFrom` - first date to scan, defaults to today.
- `dateTo` - last date to scan, defaults to 13 days after `dateFrom`; the maximum range is 31 days.
- `durationMinutes` - lesson duration, defaults to `90`.
- `stepMinutes` - start-time granularity, defaults to `30`.

Response shape:

```json
{
  "instructorUuid": "...",
  "vehicleUuid": "...",
  "enrollmentUuid": "...",
  "drivingHourBalanceUuid": null,
  "dateFrom": "2026-06-22",
  "dateTo": "2026-06-28",
  "durationMinutes": 90,
  "stepMinutes": 30,
  "days": [
    {
      "date": "2026-06-22",
      "weekday": 0,
      "slots": [
        {
          "startsAt": "2026-06-22T11:00:00+02:00",
          "endsAt": "2026-06-22T12:30:00+02:00",
          "startTime": "11:00",
          "endTime": "12:30"
        }
      ]
    }
  ]
}
```

The endpoint intersects school availability with instructor availability and removes scheduled lessons plus active lesson proposals for that instructor. When `vehicleUuid` is provided, it also removes slots occupied by the selected active school vehicle. When `enrollmentUuid` or `drivingHourBalanceUuid` is provided, it removes slots occupied by other scheduled lessons or active proposals of the same student. Final mutation validation still runs during save because form data can change after suggestions are fetched.

Range math is centralized in `apps/schools/services/time_ranges.py`. Lesson-slot generation, student booking suggestions and availability previews should reuse these helpers for minute conversion, range merging, intersections, subtraction and overlap checks instead of keeping local variants in endpoint or service files.

### Bookable slot generation preview

```text
POST /api/v1/schools/memberships/{school_uuid}/calendar/bookable-slots/generate-preview/
```

The backend slot generator is exposed as a preview endpoint and is implemented in `apps/schools/services/bookable_slot_generation.py`. The preview request does not save database rows. It accepts one instructor, a date range of up to 31 days, an optional preferred lesson duration and a `replaceExistingFreeSlots` flag, then returns proposed `60`, `90` and `120` minute bookable slots grouped by day.

Request shape:

```json
{
  "instructorUuid": "...",
  "dateFrom": "2026-07-06",
  "dateTo": "2026-07-31",
  "preferredDurationMinutes": 90,
  "replaceExistingFreeSlots": false
}
```

`instructorUuid` is optional for instructors generating their own calendar. Managers and other staff with access to multiple calendars should pass the instructor explicitly. `preferredDurationMinutes` is optional; when it is omitted, the backend uses the instructor's `preferred_lesson_duration_minutes` setting, which defaults to `90`. The response is preview-only: it returns `days` with proposed slots and `existingSlotUuidsToDelete`, but it does not create or delete any slot rows.

Every returned day also contains `diagnostics`: the effective instructor availability ranges, ranges left after subtracting blockers, blocking ranges with a typed source (`instructor_unavailability`, `scheduled_lesson` or `existing_bookable_slot`), display `sourceLabel`, user-facing `label` and source-specific `description`, replacement ranges for free slots that will be deleted in replace mode and a short message explaining why the day did or did not receive proposals. Lesson blockers describe the student, topic and category, unavailability blockers include the configured note when present, and existing slot blockers explain why they block the generator. Replacement ranges include the slot `uuid`, user-facing `label` and `description`, so the frontend can show which free slots are safe to delete before commit instead of displaying only raw time ranges. Diagnostic warnings are typed objects with a stable `code` and display `message`; supported codes are `no_availability`, `fully_blocked`, `past_day` and `too_short_remaining_range`. The frontend uses this data to explain empty days and visible holes in the generated plan without duplicating backend range math or parsing Polish message text.

The preview algorithm uses instructor availability as the source of truth. School opening hours are not intersected with generated slots because the practical lesson is organized around the instructor's work plan, while the vehicle is assigned only when a learner reserves a concrete slot for a concrete category. The generator subtracts instructor vacations and unavailable exceptions, scheduled lessons, active proposals and, unless replacement mode is enabled, existing active bookable slots. It then splits the remaining ranges into allowed slot lengths. It prioritizes the instructor's preferred duration, but it avoids dead time by falling back to another allowed duration when the preferred duration would leave an unusable gap. For example, a two-hour range with a `90` minute preference becomes one `120` minute slot, while a four-hour range can become `90 + 90 + 60`.

When `replaceExistingFreeSlots` is false, active existing bookable slots are
treated as blocking ranges. When it is true, free future existing slots can be
listed in `existingSlotUuidsToDelete`, but slots that overlap an already
scheduled lesson are treated as occupied and are not marked for removal. During
commit those free slots are deleted instead of hidden, so regenerated weeks do
not leave inactive bookable-slot noise in the calendar. A learner reservation
still hides the consumed bookable slot automatically, but inactive bookable slots
are excluded from the calendar read model and future generator runs. Vehicles are
intentionally ignored at slot-generation time because the vehicle is reserved
only when a learner books a concrete lesson for a concrete category.

### Instructor slot generation preferences

```text
GET /api/v1/schools/memberships/{school_uuid}/calendar/instructor-preferences/
PATCH /api/v1/schools/memberships/{school_uuid}/calendar/instructor-preferences/
```

Each teaching staff membership stores `preferred_lesson_duration_minutes`, limited to `60`, `90` or `120` minutes and defaulting to `90`. The calendar range response exposes it for every returned instructor as `preferredLessonDurationMinutes`, so the frontend can initialize the generator with the instructor's own preference.

An instructor can read and update their own preference without sending `instructorUuid`. Staff with availability or staff-management permissions can read and update another instructor by passing `instructorUuid`.

PATCH request shape:

```json
{
  "instructorUuid": "...",
  "preferredLessonDurationMinutes": 90
}
```

Response shape:

```json
{
  "instructorUuid": "...",
  "preferredLessonDurationMinutes": 90
}
```

### Bookable slot generation commit

```text
POST /api/v1/schools/memberships/{school_uuid}/calendar/bookable-slots/generate-commit/
```

The commit endpoint saves the edited preview result in one transaction. It accepts the instructor, a list of generated slot rows and an optional `existingSlotUuidsToDelete` list returned by preview when the user chose to replace existing free slots. It revalidates every submitted slot against current instructor availability, scheduled lessons, active lesson proposals and active bookable slots before writing anything.

Request shape:

```json
{
  "instructorUuid": "...",
  "existingSlotUuidsToDelete": ["..."],
  "slots": [
    {
      "date": "2026-07-06",
      "startTime": "08:00",
      "endTime": "09:30",
      "durationMinutes": 90
    }
  ],
  "note": "Opcjonalna notatka dla slotów"
}
```

The endpoint allows only `60`, `90` and `120` minute slots. Submitted slots cannot overlap each other. Existing slots listed in `existingSlotUuidsToDelete` are deleted only when they are still active, still future and still free. If any slot has already been occupied by a lesson, the whole transaction is rejected and the occupied slot remains active. Manual slot creation and generator commit both serialize writes on the selected instructor membership before checking active bookable slots, so overlapping slots for one instructor cannot be saved by racing requests. This keeps the future frontend editor safe even when calendar state changes between preview and commit.

## Student course lesson slots and reservation

Assigned learners can reserve lessons from the same availability engine used by
staff scheduling. This is intentionally limited to active course enrollments with
an active assigned instructor; public booking and alternative instructors remain
future workflow steps.

```text
GET /api/v1/schools/my-courses/{course_uuid}/lessons/available-slots/
POST /api/v1/schools/my-courses/{course_uuid}/lessons/
```

The `available-slots` endpoint accepts `dateFrom`, `dateTo` and
`durationMinutes`. The learner-facing slot response is built in
`apps/schools/services/student_lesson_portal.py`; the API view only validates
query params and serializes the read model. It does not split a broad instructor
availability window into arbitrary start times for learners. Instead, learner
booking is based on
materialized `InstructorBookableLessonSlot` rows prepared by the instructor or
school. A returned slot must have the requested duration, still fit the current
instructor availability after vacations and extra availability, avoid active
scheduled lessons/proposals for the instructor and learner, and have an active
vehicle for the course category. Slot payloads include
`bookableSlotUuid`, `vehicleUuid` and `vehicleName`; the reservation endpoint
accepts the slot UUID and resolves the exact time and vehicle again inside the
final transaction.

The response also returns `durationPracticeUnits` and `bookablePracticeUnits`.
Course lessons now reserve remaining course practice hours at scheduling time,
so a learner cannot book more scheduled or proposed practice than
`practice_required - practice_done - already_scheduled_or_proposed`. The same
capacity guard is used by staff scheduling and rescheduling.

Reservation payload:

```json
{
  "bookableSlotUuid": "...",
  "startLocation": "Plac manewrowy AUTOWERA"
}
```

The reservation runs inside `apps/schools/services/student_lesson_booking.py`.
The API view only validates the request payload, delegates the final mutation to
that service and serializes the created lesson. The service opens the
transaction, locks the active enrollment, assigned instructor, chosen bookable
slot and candidate vehicle rows, then rechecks school availability, instructor
availability, instructor conflicts, vehicle conflicts, student conflicts and
course practice capacity before creating the lesson. A successful booking
creates a scheduled lesson, hides the consumed `InstructorBookableLessonSlot`,
updates `next_lesson_at`, notifies the learner and notifies the assigned
instructor. Hiding the consumed slot removes it from future learner suggestions,
keeps the staff calendar from showing the same time as still free and leaves the
scheduled lesson as the authoritative occupied range for generator preview and
commit validation. If the instructor hides the slot, the slot is already in the
past or another lesson takes the same time, the learner receives a normal
booking error instead of reserving a different automatic start time.

### Student course calendar range

```text
GET /api/v1/schools/my-courses/{course_uuid}/calendar/range/
```

This is the learner-facing calendar read model for one active course. It returns
the learner's own course lessons and every materialized bookable slot prepared by
the assigned instructor as normalized calendar events, using the same event shape
as the staff calendar range. The read model is built in
`apps/schools/services/student_calendar.py`; the API view only validates query
params and serializes the response.

Query params:

- `dateFrom` - first date to scan, defaults to today.
- `dateTo` - last date to scan, defaults to 13 days after `dateFrom`; the maximum
  range is 31 days.

The range scans the learner's lessons in statuses `SCHEDULED`, `PROPOSED`,
`COMPLETED` and `NO_SHOW` (cancelled and expired lessons released their slot and
are hidden). Bookable slots are resolved with the same availability, instructor
and learner conflict and active-vehicle rules as the booking list through the
shared `resolve_student_bookable_slot_context` /
`iter_student_bookable_slots_for_date` helpers in
`apps/schools/services/lesson_slots.py`, but without filtering to a single
duration, so the calendar shows every prepared slot with its own length.

Response shape:

```json
{
  "courseUuid": "...",
  "instructorUuid": "...",
  "instructorName": "Adam Instruktor",
  "category": "B",
  "dateFrom": "2026-07-01",
  "dateTo": "2026-07-14",
  "timezone": "Europe/Warsaw",
  "bookablePracticeUnits": 25.0,
  "events": [
    {
      "type": "bookable_slot",
      "uuid": "...",
      "date": "2026-07-01",
      "startsAt": "2026-07-01T10:00:00+02:00",
      "endsAt": "2026-07-01T11:30:00+02:00",
      "startTime": "10:00",
      "endTime": "11:30",
      "title": "Wolny termin",
      "tone": "success",
      "isBlocking": false,
      "bookableSlotUuid": "...",
      "vehicleUuid": "...",
      "vehicleName": "Toyota Yaris",
      "durationMinutes": 90,
      "canReserve": true
    }
  ],
  "legend": [
    { "type": "lesson", "label": "Twoje jazdy" },
    { "type": "bookable_slot", "label": "Wolne terminy do rezerwacji" }
  ]
}
```

Each bookable-slot event carries `bookableSlotUuid`, `vehicleUuid`, `vehicleName`,
`durationMinutes` and `canReserve`. `canReserve` is `false` when the slot duration
needs more practice hours than `bookablePracticeUnits` still allows; the slot then
uses a muted tone and an `over_capacity` status. Reservation still runs through the
existing `POST /api/v1/schools/my-courses/{course_uuid}/lessons/` endpoint with the
`bookableSlotUuid`, so the calendar never lets the learner submit an arbitrary
time range and the final transaction revalidates availability, conflicts and
capacity. The endpoint returns `400` when the course has no active assigned
instructor, which lets the frontend fall back to the slot-list booking card.

## Lesson proposals and confirmation

Staff can create a lesson as a proposal by sending
`requiresStudentConfirmation: true` to the school lesson creation endpoint:

```json
{
  "enrollmentUuid": "...",
  "instructorUuid": "...",
  "vehicleUuid": "...",
  "category": "B",
  "startsAt": "2026-06-22T11:00:00+02:00",
  "endsAt": "2026-06-22T12:30:00+02:00",
  "requiresStudentConfirmation": true
}
```

The lesson is stored with status `PROPOSED`. It blocks the instructor, student,
vehicle and remaining practice units, but it does not update `next_lesson_at`
until the learner accepts it. A proposed lesson must start later than 24 hours
from the creation or rescheduling request, because the learner needs a real
confirmation window. The learner responds through:

```text
PATCH /api/v1/schools/my-courses/{course_uuid}/lessons/{lesson_uuid}/response/
```

with `{ "accepted": true }` or `{ "accepted": false }`. The response mutation
is handled by `apps/schools/services/student_lesson_portal.py`, so the API view
only validates the learner payload and serializes the updated lesson. Accepted
proposals move to `SCHEDULED`, update `next_lesson_at` and notify both sides.
Declined proposals move to `CANCELLED` and release the slot. Unconfirmed
proposals expire 24 hours before lesson start and move to `EXPIRED`; the same
cleanup runs opportunistically on course and lesson endpoints and can be
triggered explicitly with:

```text
python manage.py expire_lesson_proposals
```

## Mutations

- `POST /api/v1/schools/memberships/{school_uuid}/lessons/` - schedules a lesson from either `enrollmentUuid` or `drivingHourBalanceUuid`; `requiresStudentConfirmation=true` creates an active proposal instead of an immediately scheduled lesson.
- `POST /api/v1/schools/my-courses/{course_uuid}/lessons/` - lets the active learner reserve a concrete `InstructorBookableLessonSlot` prepared by the assigned instructor or school.
- `PATCH /api/v1/schools/my-courses/{course_uuid}/lessons/{lesson_uuid}/response/` - lets the learner accept or decline a proposed lesson.
- `PATCH /api/v1/schools/memberships/{school_uuid}/lessons/{lesson_uuid}/` - reschedules a scheduled lesson or active proposal by cancelling the original and creating a replacement with the same status.
- `POST /api/v1/schools/memberships/{school_uuid}/lessons/{lesson_uuid}/cancel/` - cancels a scheduled lesson or active proposal.
- `POST /api/v1/schools/memberships/{school_uuid}/lessons/{lesson_uuid}/complete/` - completes a scheduled lesson. Lessons marked as no-show stay non-completable and return the dedicated validation message `Nieobecności nie można oznaczyć jako zakończonej.` instead of the generic scheduled-only message.

Staff lesson mutations are delegated from `apps/schools/api/lessons.py` to `apps/schools/services/lesson_mutations.py`. The API layer validates serializers, resolves the membership and serializes the response, while the service owns the transaction, row locks, status changes, `next_lesson_at` updates and lesson notifications. Keep new staff-side create, reschedule, cancel, complete and no-show behavior in that service instead of growing the API view file.

Lesson mutations run scheduling validation for instructor availability, school availability, instructor conflicts, vehicle conflicts, student conflicts, course practice capacity and driving-hour balance capacity. Conflict responses use a stable field-level shape so the frontend can highlight the relevant control:

```json
{
  "conflicts": [
    {
      "field": "instructorUuid",
      "message": "Instruktor ma już zaplanowaną lekcję w tym terminie."
    },
    {
      "field": "vehicleUuid",
      "message": "Pojazd jest już zajęty w tym terminie."
    }
  ]
}
```

Supported conflict fields currently include `enrollmentUuid`, `drivingHourBalanceUuid`, `instructorUuid` and `vehicleUuid`.

## Lessons without a course

Standalone refresher lessons should not create fake `CourseEnrollment` records. If a user buys a service with `fulfillment_type=DRIVING_HOUR_BALANCE`, the successful checkout creates `DrivingHourBalance`. A school can then schedule a lesson with:

```json
{
  "drivingHourBalanceUuid": "...",
  "instructorUuid": "...",
  "vehicleUuid": "...",
  "category": "B",
  "startsAt": "2026-06-20T10:00:00+02:00",
  "endsAt": "2026-06-20T11:30:00+02:00"
}
```

The backend derives `practiceUnits` from `startsAt` and `endsAt`, so a 90-minute lesson reserves and later consumes 1.5 hours. The balance is not consumed at scheduling time. Scheduled lessons and active proposals reserve hours so the school cannot overbook a package. Hours are consumed only when the lesson is completed. Cancelling or rescheduling a scheduled balance lesson releases the reservation because the original lesson is marked `CANCELLED`.

Students can list their balances with:

```text
GET /api/v1/schools/my-driving-hour-balances/
```

`GET /api/v1/schools/my-lessons/upcoming/` includes both course lessons and standalone balance lessons.

## Demo data

`seed_demo_data` gives AUTOWERA 27 local demo lessons across the main course lifecycle personas. The seeded lessons include scheduled, proposed, completed, cancelled and no-show rows, manual and automatic category B lessons, historical motorcycle category A lessons, refresher lessons after a failed practical WORD attempt and completed lessons for an inactive/passed enrollment. `student@drively.com` has an active lesson proposal that can be accepted or declined from the learner course page and a materialized instructor bookable slot eight days after seeding for checking self-service booking. The seed also prepares a three-day slot-generator showcase starting 12 days after seeding: Adam has two free 90-minute slots in a morning range outside regular school hours, Marta has three 60-minute slots, and Łukasz has two 120-minute slots. These rows make it easy to check range generation, instructor-only availability and replacement mode without manually creating test data first. `instructor-two-schools@drively.com` appears on AUTOWERA lessons and also has an active OSK Bulwar membership, which is useful for checking the staff school switcher and instructor-scoped lesson filters. Lesson starts are pinned to natural calendar times with minutes `00` or `30`, rather than inheriting the minute from the current seed execution time.
