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
      "courseEnrollmentUuid": "...",
      "instructorUuid": "...",
      "vehicleUuid": "...",
      "practiceUnits": 2,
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

The options endpoint returns active course enrollments, instructors with lesson teaching permission, and active vehicles. It accepts an optional `category` / `kategoria` query param. When a category is provided, the response is narrowed to enrollments, instructors and vehicles that can be used for that license category.

Frontend scheduling dialogs should still filter options client-side after a student is selected, because one unfiltered options payload is enough for switching between students without an extra request. The backend filter is available for category-specific screens and future autocomplete flows.

## Mutations

- `POST /api/v1/schools/memberships/{school_uuid}/lessons/` - schedules a lesson.
- `PATCH /api/v1/schools/memberships/{school_uuid}/lessons/{lesson_uuid}/` - reschedules a scheduled lesson by cancelling the original and creating a replacement.
- `POST /api/v1/schools/memberships/{school_uuid}/lessons/{lesson_uuid}/cancel/` - cancels a scheduled lesson.
- `POST /api/v1/schools/memberships/{school_uuid}/lessons/{lesson_uuid}/complete/` - completes a scheduled lesson.

Lesson mutations run scheduling validation for instructor availability, school availability, instructor conflicts, vehicle conflicts and student conflicts. Conflict responses use a stable field-level shape so the frontend can highlight the relevant control:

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

Supported conflict fields currently include `enrollmentUuid`, `instructorUuid` and `vehicleUuid`.


## Demo data

`seed_demo_data` gives AUTOWERA 24 local demo lessons across the main course lifecycle personas. The seeded lessons include scheduled, completed and cancelled rows, manual and automatic category B lessons, historical motorcycle category A lessons, refresher lessons after a failed practical WORD attempt and completed lessons for an inactive/passed enrollment. `instructor-two-schools@drively.com` appears on AUTOWERA lessons and also has an active OSK Bulwar membership, which is useful for checking the staff school switcher and instructor-scoped lesson filters.
