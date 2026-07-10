# School reviews

School reviews support two flows:

- students can create one review for their own course from the student course area,
- school staff can list and filter reviews from the school work panel and inspect real practical WORD exam pass-rate statistics.

Student-created reviews are published immediately. Schools cannot publish or hide reviews; hiding is reserved for a future administrator-only moderation/reporting flow.

## Data model

`SchoolReview` is scoped to a `DrivingSchool` and may be linked to both:

- `author` - the authenticated user who created the review,
- `enrollment` - the `CourseEnrollment` being reviewed.

`enrollment` is a one-to-one relation, so a course can receive only one student review. Legacy seeded/admin reviews can keep `author` and `enrollment` empty.

Review visibility uses the `status` field:

- `PUBLIC` - visible in public school details and used in public rating summaries,
- `HIDDEN` - hidden from public pages after administrator moderation,
- `PENDING` - reserved for a future administrator review queue.

## Public review endpoint

Base path:

```text
/api/v1/schools/public/{school_uuid}/reviews/
```

`GET` is public and returns only `PUBLIC` reviews for an active school. Supported query params: `rating` / `ocena`, `category` / `kategoria`, `search` / `szukaj`, `sortBy` / `sortowanie`, `limit` and `offset`. The response includes `summary.ratingCounts` for the public rating chart and `summary.categoryCounts` for category filters.

## Student endpoint

Base path:

```text
/api/v1/schools/my-courses/{course_uuid}/review/
```

### Create review

```text
POST /api/v1/schools/my-courses/{course_uuid}/review/
```

Request body:

```json
{
  "rating": 5,
  "comment": "Świetny instruktor i dobra organizacja."
}
```

Rules:

- the request must be authenticated,
- the course must belong to the current user,
- the course can be reviewed after the first completed/practiced lesson or after the course is inactive/completed,
- one enrollment can have only one review,
- the created review receives `status: "PUBLIC"`.

Response shape matches the staff review serializer:

```json
{
  "uuid": "...",
  "authorName": "Anna Kursantka",
  "authorAvatarUrl": null,
  "category": "B",
  "categoryName": "Samochód osobowy",
  "rating": 5,
  "date": "2026-05-28",
  "comment": "Świetny instruktor i dobra organizacja.",
  "status": "PUBLIC",
  "statusLabel": "Publiczna"
}
```

The `GET /api/v1/schools/my-courses/` and `GET /api/v1/schools/my-courses/{course_uuid}/` payloads include the current course review as `review` or `null`.

## Staff endpoints

Staff review and pass-rate endpoints are scoped by a school membership:

```text
/api/v1/schools/memberships/{school_uuid}/reviews/
```

The school dashboard endpoint also returns a lightweight `reviews` object for the overview card. It uses real `SchoolReview` rows instead of cached `DrivingSchool.rating` / `review_count` values, exposes all/public/pending/hidden counters, calculates `averageRating` from public reviews only, returns real `passRate` from practical WORD exam results and serializes the latest reviews with the same object shape as the staff list endpoint.

## Permissions

`GET` requires `canViewReviews` or an equivalent manager preset containing that permission. School work-panel users can inspect feedback, rating trends and practical WORD pass-rate summaries, but they cannot change review visibility or enter WORD practical exam results.

## List endpoint

```text
GET /api/v1/schools/memberships/{school_uuid}/reviews/
```

Supported query params:

- `search` / `szukaj` - searches author name and review comment.
- `status` - `public`, `hidden`, or `pending`.
- `rating` / `ocena` - exact rating from 1 to 5.
- `category` / `kategoria` - license category code.
- `sortBy` / `sortowanie` - `date-desc`, `date-asc`, `rating-desc`, or `rating-asc`.
- `limit` - number of rows returned for the current page; defaults to `10`.
- `offset` - zero-based row offset; defaults to `0`.

The response contains the filtered page and an unfiltered summary for the whole school:

```json
{
  "items": [
    {
      "uuid": "...",
      "authorName": "Anna Kursantka",
      "authorAvatarUrl": null,
      "category": "B",
      "categoryName": "Samochód osobowy",
      "rating": 5,
      "date": "2026-03-01",
      "comment": "Bardzo dobra szkoła jazdy.",
      "status": "PUBLIC",
      "statusLabel": "Publiczna"
    }
  ],
  "totalCount": 1,
  "summary": {
    "averageRating": 4.5,
    "allCount": 12,
    "publicCount": 10,
    "hiddenCount": 1,
    "pendingCount": 1,
    "ratingCounts": [{ "rating": 5, "count": 7 }],
    "categoryCounts": [{ "code": "B", "name": "Samochód osobowy", "count": 9 }]
  }
}
```

`totalCount` is calculated after filters and before pagination. `summary` is calculated for all school reviews so the panel can show stable counters while filters change the list.

## Practical WORD pass rate

The public school search and public school detail payloads expose `passRate` as a computed statistic, not as the legacy cached `DrivingSchool.pass_rate` field. The calculation uses only `CourseExam` rows with:

- `kind = STATE`,
- `type = PRACTICAL`,
- `status` equal to `PASSED` or `FAILED`.

Scheduled and cancelled terms are listed in the staff panel but are excluded from the percentage denominator. Schools with no finished practical WORD attempts return `0`.

The staff quality endpoint is:

```text
GET /api/v1/schools/memberships/{school_uuid}/practical-exam-attempts/
```

It returns the latest practical WORD attempts plus a summary containing `passRate`, total attempts, counted attempts, passed, failed, scheduled and cancelled counters. This endpoint is read-only. Until an examiner WORD panel exists, `PASSED` / `FAILED` for practical WORD exams can be set only from Django admin. Students may create or update their own scheduled practical WORD terms; school membership endpoints keep WORD attempts read-only.

## Visibility moderation

The school membership API is read-only for reviews. There is intentionally no school endpoint for publishing or hiding reviews, because school-managed visibility would allow negative reviews to be suppressed. Hidden reviews are kept in the data model for a future administrator-only moderation/reporting flow.

## Frontend behavior

Student course details show an “Opinia o kursie” card under `/moje-kursy/[uuid]`:

- if the course is not reviewable yet, the card explains when the form becomes available,
- if no review exists and the course is reviewable, the card shows a rating/comment form,
- if a review exists, the card shows the rating, comment and moderation status.

The school work-panel route is:

```text
/szkoly/[uuid]/opinie
```

The page shows pass-rate summary cards, the latest practical WORD attempts, review summary cards, URL-backed filters and a paginated read-only review list. Staff can inspect pending/public/hidden review statuses and WORD attempt history, but cannot change review visibility or practical WORD results from the school work panel.

## Maintenance rules

- Keep student review creation separate from administrator-only moderation.
- Keep `SchoolReview.status` as the source of truth.
- Do not add school-managed publish/hide actions. Visibility moderation belongs to an administrator/reporting flow.
- Keep practical WORD attempts read-only for school membership endpoints until a dedicated WORD integration or examiner panel exists.
- Keep `summary` independent from active list filters unless the UI explicitly asks for filtered analytics.
- Add a migration and update this document before adding official school responses to reviews.
