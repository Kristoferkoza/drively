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

Successful submissions are returned as `PUBLIC` reviews. The page is then revalidated so the form is replaced with a read-only preview containing the rating, comment and visibility status. Rating submission uses the shared `StarRatingFormField`, so the user clicks one of five stars and all stars to the left are filled automatically.

## School work-panel page

School staff view reviews under:

```text
/szkoly/[uuid]/opinie
```

The page is available to staff memberships with the `reviewView` permission group. It is intentionally read-only: schools cannot publish or hide reviews. Practical WORD pass-rate data is not mixed into this page and lives on a separate route:

```text
/szkoly/[uuid]/zdawalnosc
```

The school dashboard keeps these areas as two separate preview cards:

- `Opinie kursantów` links to `/szkoly/[uuid]/opinie`, uses the dashboard `reviews` summary for all/public/pending/hidden counters, calculates the average from public reviews only and renders latest review previews with the shared `ReviewCard` from `src/components/reviews`.
- `Zdawalność` links to `/szkoly/[uuid]/zdawalnosc` and shows the practical WORD pass-rate percentage calculated from real practical exam attempts.

The staff reviews page shows a rating distribution chart above the filters. The chart uses the stable `summary.ratingCounts` data and includes all school reviews visible to staff, including `PUBLIC`, `PENDING` and `HIDDEN`. The average displayed next to the chart is still calculated from public reviews only. Clicking a chart row sets the `ocena` URL filter and resets pagination.

The staff reviews page also exposes rating filtering in the main view through the shared `RatingStarsFilter`, which reuses the shared star-rating input behavior. Selecting a star rating updates the `ocena` URL parameter and resets pagination to the first page. Selecting the active rating again clears the filter. The advanced filters intentionally do not duplicate the rating select.

## Backend contract

The reviews page reads reviews from:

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

The response contains `items`, `totalCount`, and `summary`. The list is filtered and paginated. Summary counters are calculated for all school reviews so cards and filter option counts remain stable while list filters change. The separate pass-rate page reads practical WORD attempts from `/api/v1/schools/memberships/{school_uuid}/practical-exam-attempts/` and does not reuse review query parameters.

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
src/app/(dashboard)/szkoly/[uuid]/zdawalnosc/page.tsx
src/app/(dashboard)/szkoly/[uuid]/zdawalnosc/lib/api.ts
src/app/(dashboard)/szkoly/[uuid]/zdawalnosc/components/PassRateSummaryCards.tsx
src/app/(dashboard)/szkoly/[uuid]/zdawalnosc/components/PracticalExamAttemptsSection.tsx
src/app/(dashboard)/szkoly/[uuid]/opinie/lib/api.ts
src/app/(dashboard)/szkoly/[uuid]/opinie/lib/searchParams.ts
src/app/(dashboard)/szkoly/[uuid]/opinie/components/ReviewsSection.tsx
src/app/(dashboard)/szkoly/[uuid]/opinie/components/ReviewsRatingChart.tsx
src/components/reviews/ReviewCard.tsx
src/components/reviews/ReviewStars.tsx
src/components/reviews/StarRatingInput.tsx
src/components/form-fields/StarRatingFormField.tsx
src/components/reviews/RatingDistributionChart.tsx
```

## Maintenance rules

- Keep student submission and administrator-only moderation as separate flows.
- Keep review filters URL-backed on `/szkoly/[uuid]/opinie` so the staff page can be shared and refreshed without losing state. Do not reuse review filters on `/szkoly/[uuid]/zdawalnosc`.
- Import the shared `ReviewCard`, `ReviewStars` and star-rating inputs from `src/components/reviews`/`src/components/form-fields` directly. Staff-only visibility status should be rendered with `ReviewStatusBadge` from `src/components/status` and passed through `statusSlot`, without creating route-local status maps. Empty review lists should render the shared `EmptyState` instead of local bordered placeholders. Empty comments should not render a placeholder paragraph in either context.
- Keep public and staff rating charts on the shared `RatingDistributionChart`; route-specific wrappers should only handle URL state and copy. Interactive rating choices should use `StarRatingInput` or `StarRatingFormField` instead of route-local selects or one-off star buttons. The shared input must stay based on the project `Radio`/`RadioGroup` primitives, expose an accessible group label through `aria-label` or `aria-labelledby`, and accept `ref` as a regular prop for React 19 instead of using `forwardRef`.
- Keep the school work-panel review page read-only; do not add school-managed publish/hide controls.
- Add a new backend field, frontend schema field and documentation entry before adding official school replies to reviews.
