# School reviews

School reviews are managed from the school work panel and are scoped to a staff membership.

Base path:

```text
/api/v1/schools/memberships/{school_uuid}/reviews/
```

## Permissions

- `GET` requires `canViewReviews` or `canManageReviews`.
- `PATCH /reviews/{review_uuid}/` requires `canManageReviews`.

`canViewReviews` is enough to inspect feedback and rating trends. `canManageReviews` is required for moderation actions that change whether a review is public.

## List endpoint

```text
GET /api/v1/schools/memberships/{school_uuid}/reviews/
```

Supported query params:

- `search` / `szukaj` - searches author name and review comment.
- `status` - `public` or `hidden`.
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
      "isPublic": true
    }
  ],
  "totalCount": 1,
  "summary": {
    "averageRating": 4.5,
    "allCount": 12,
    "publicCount": 10,
    "hiddenCount": 2,
    "ratingCounts": [{ "rating": 5, "count": 7 }],
    "categoryCounts": [{ "code": "B", "name": "Samochód osobowy", "count": 9 }]
  }
}
```

`totalCount` is calculated after filters and before pagination. `summary` is calculated for all school reviews so the panel can show stable counters while filters change the list.

## Visibility moderation

```text
PATCH /api/v1/schools/memberships/{school_uuid}/reviews/{review_uuid}/
```

Request body:

```json
{ "isPublic": false }
```

This endpoint only changes the review visibility flag. It does not edit author data, rating, category, date, or comment.

## Frontend behavior

The school work-panel route is:

```text
/szkoly/[uuid]/opinie
```

The page shows summary cards, URL-backed filters and a paginated review list. Staff with `canManageReviews` can publish or hide individual reviews directly from the list. Staff with only `canViewReviews` see the same data in read-only mode.

## Maintenance rules

- Keep moderation actions small and explicit. Visibility changes should not silently edit review content.
- Keep `summary` independent from active list filters unless the UI explicitly asks for filtered analytics.
- Add a migration and update this document before adding official school responses to reviews.
