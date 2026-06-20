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

- `status` - one or more lesson statuses (`SCHEDULED`, `COMPLETED`, `CANCELLED`) or lowercase aliases (`scheduled`, `completed`, `cancelled`).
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
      "canReschedule": true,
      "canCancel": true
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

The options endpoint returns active course enrollments, active driving-hour balances, instructors with lesson teaching permission, and active vehicles. It accepts an optional `category` / `kategoria` query param. When a category is provided, the response is narrowed to enrollments, balances, instructors and vehicles that can be used for that license category.

Frontend scheduling dialogs should still filter options client-side after a student or balance is selected, because one unfiltered options payload is enough for switching between rows without an extra request. The backend filter is available for category-specific screens and future autocomplete flows.

Balances are returned in `drivingHourBalances` and include `availableUnits`, `scheduledUnits`, `usedUnits`, `unitLabel`, student details and service name. Only balances with at least one bookable unit are returned. A bookable unit is a purchased unit that is not already used and not already reserved by a scheduled lesson.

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

The endpoint intersects school availability with instructor availability and removes scheduled lessons for that instructor. When `vehicleUuid` is provided, it also removes slots occupied by the selected active school vehicle. When `enrollmentUuid` or `drivingHourBalanceUuid` is provided, it removes slots occupied by other scheduled lessons of the same student. Final mutation validation still runs during save because form data can change after suggestions are fetched.

## Student course lesson slots and reservation

Assigned learners can reserve lessons from the same availability engine used by
staff scheduling. This is intentionally limited to active course enrollments with
an active assigned instructor; public booking, alternative instructors and
confirmation/hold states remain future workflow steps.

```text
GET /api/v1/schools/my-courses/{course_uuid}/lessons/available-slots/
POST /api/v1/schools/my-courses/{course_uuid}/lessons/
```

The `available-slots` endpoint accepts the same date-window controls as the
staff slot endpoint: `dateFrom`, `dateTo`, `durationMinutes` and `stepMinutes`.
It intersects school availability with assigned-instructor availability, removes
slots blocked by the instructor's lessons or the learner's other scheduled
lessons, and returns only slots that still have an active vehicle for the course
category. Slot payloads include `vehicleUuid` and `vehicleName`, because the
reservation endpoint stores a concrete vehicle at booking time.

The response also returns `durationPracticeUnits` and `bookablePracticeUnits`.
Course lessons now reserve remaining course practice hours at scheduling time,
so a learner cannot book more scheduled practice than `practice_required -
practice_done - already_scheduled`. The same capacity guard is used by staff
scheduling and rescheduling.

Reservation payload:

```json
{
  "startsAt": "2026-06-22T11:00:00+02:00",
  "endsAt": "2026-06-22T12:30:00+02:00",
  "vehicleUuid": "...",
  "startLocation": "Plac manewrowy AUTOWERA"
}
```

The reservation runs inside a transaction and rechecks instructor availability,
school availability, instructor conflicts, vehicle conflicts, student conflicts
and course practice capacity before creating the lesson. A successful booking
creates a scheduled lesson, updates `next_lesson_at`, notifies the learner and
notifies the assigned instructor.

## Mutations

- `POST /api/v1/schools/memberships/{school_uuid}/lessons/` - schedules a lesson from either `enrollmentUuid` or `drivingHourBalanceUuid`.
- `POST /api/v1/schools/my-courses/{course_uuid}/lessons/` - lets the active learner reserve a slot from the assigned instructor availability view.
- `PATCH /api/v1/schools/memberships/{school_uuid}/lessons/{lesson_uuid}/` - reschedules a scheduled lesson by cancelling the original and creating a replacement.
- `POST /api/v1/schools/memberships/{school_uuid}/lessons/{lesson_uuid}/cancel/` - cancels a scheduled lesson.
- `POST /api/v1/schools/memberships/{school_uuid}/lessons/{lesson_uuid}/complete/` - completes a scheduled lesson.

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

The backend derives `practiceUnits` from `startsAt` and `endsAt`, so a 90-minute lesson reserves and later consumes 1.5 hours. The balance is not consumed at scheduling time. Scheduled lessons reserve hours so the school cannot overbook a package. Hours are consumed only when the lesson is completed. Cancelling or rescheduling a scheduled balance lesson releases the reservation because the original lesson is marked `CANCELLED`.

Students can list their balances with:

```text
GET /api/v1/schools/my-driving-hour-balances/
```

`GET /api/v1/schools/my-lessons/upcoming/` includes both course lessons and standalone balance lessons.

## Demo data

`seed_demo_data` gives AUTOWERA 24 local demo lessons across the main course lifecycle personas. The seeded lessons include scheduled, completed and cancelled rows, manual and automatic category B lessons, historical motorcycle category A lessons, refresher lessons after a failed practical WORD attempt and completed lessons for an inactive/passed enrollment. `instructor-two-schools@drively.com` appears on AUTOWERA lessons and also has an active OSK Bulwar membership, which is useful for checking the staff school switcher and instructor-scoped lesson filters.
