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

## Mutations

- `POST /api/v1/schools/memberships/{school_uuid}/lessons/` - schedules a lesson.
- `PATCH /api/v1/schools/memberships/{school_uuid}/lessons/{lesson_uuid}/` - reschedules a scheduled lesson by cancelling the original and creating a replacement.
- `POST /api/v1/schools/memberships/{school_uuid}/lessons/{lesson_uuid}/cancel/` - cancels a scheduled lesson.
- `POST /api/v1/schools/memberships/{school_uuid}/lessons/{lesson_uuid}/complete/` - completes a scheduled lesson.

Lesson mutations run scheduling validation for instructor availability, school availability, instructor conflicts, vehicle conflicts and student conflicts.
