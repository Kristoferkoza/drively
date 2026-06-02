# School reviews

School reviews are visible in two frontend areas:

- the student course details page, where a course participant can submit feedback,
- the school work panel, where staff can list and filter reviews.

## Student course details

The student form lives under:

```text
/moje-kursy/[uuid]
```

The page renders an “Opinia o kursie” card. The form is available only when:

- the course does not already have a review,
- the course has practical progress or is completed/inactive.

The form submits to:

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

Successful submissions are returned as `PUBLIC` reviews. The page is then revalidated so the form is replaced with a read-only preview containing the rating, comment and visibility status.

## School work-panel page

School staff view reviews under:

```text
/szkoly/[uuid]/opinie
```

The page is available to staff memberships with the `reviewView` permission group. It is intentionally read-only: schools cannot publish or hide reviews.

The school dashboard also includes an “Opinie kursantów” preview card. It uses the dashboard `reviews` summary for all/public/pending/hidden counters, calculates the average from public reviews only and renders latest review previews with the same shared review card presentation as the full staff reviews page.

The full staff reviews page shows a rating distribution chart above the filters. The chart uses the stable `summary.ratingCounts` data and includes all school reviews visible to staff, including `PUBLIC`, `PENDING` and `HIDDEN`. The average displayed next to the chart is still calculated from public reviews only. Clicking a chart row sets the `ocena` URL filter and resets pagination.

## Backend contract

The staff page reads reviews from:

```text
GET /api/v1/schools/memberships/{school_uuid}/reviews/
```

Supported URL/API filters:

- `szukaj` / `search` - author or comment search,
- `status` - `public`, `hidden`, or `pending`,
- `ocena` / `rating` - exact rating from 1 to 5,
- `kategoria` / `category` - license category code,
- `sortowanie` / `sortBy` - `date-desc`, `date-asc`, `rating-desc`, or `rating-asc`,
- `page` and `pageSize` - frontend pagination state converted to `limit` and `offset`.

The response contains `items`, `totalCount`, and `summary`. The list is filtered and paginated. Summary counters are calculated for all school reviews so cards and filter option counts remain stable while list filters change.

Review objects expose the visibility status:

```json
{
    "status": "PUBLIC",
    "statusLabel": "Publiczna"
}
```

## Visibility moderation

The school work panel does not expose visibility mutations. `HIDDEN` remains available in the schema for a future administrator-only moderation/reporting flow, for example when a review is reported and confirmed as abusive.

## Important files

```text
src/app/(dashboard)/moje-kursy/components/CourseReviewCard.tsx
src/app/(dashboard)/moje-kursy/lib/actions.ts
src/app/(dashboard)/moje-kursy/lib/api.ts
src/app/(dashboard)/moje-kursy/lib/schemas.ts
src/app/(dashboard)/szkoly/[uuid]/opinie/page.tsx
src/app/(dashboard)/szkoly/[uuid]/opinie/lib/api.ts
src/app/(dashboard)/szkoly/[uuid]/opinie/lib/searchParams.ts
src/app/(dashboard)/szkoly/[uuid]/opinie/components/ReviewsSection.tsx
src/app/(dashboard)/szkoly/[uuid]/opinie/components/ReviewsRatingChart.tsx
src/app/(dashboard)/szkoly/[uuid]/opinie/components/ReviewCard.tsx
src/app/(dashboard)/wyszukiwarka/szkoly/[uuid]/components/ReviewCard.tsx
src/components/reviews/ReviewCard.tsx
src/components/reviews/ReviewStars.tsx
src/components/reviews/RatingDistributionChart.tsx
```

## Maintenance rules

- Keep student submission and administrator-only moderation as separate flows.
- Keep filters URL-backed so the staff page can be shared and refreshed without losing state.
- Keep public and staff review rows on the shared `ReviewCard` and `ReviewStars`; route-specific wrappers should only provide schema-specific props such as staff visibility status. Empty comments should not render a placeholder paragraph in either context.
- Keep public and staff rating charts on the shared `RatingDistributionChart`; route-specific wrappers should only handle URL state and copy.
- Keep the school work-panel review page read-only; do not add school-managed publish/hide controls.
- Add a new backend field, frontend schema field and documentation entry before adding official school replies to reviews.
