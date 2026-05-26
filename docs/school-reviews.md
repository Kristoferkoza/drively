# School reviews

School reviews live under:

```text
/szkoly/[uuid]/opinie
```

The page is available to staff memberships with the `reviewView` permission group. Users with `canManageReviews` can additionally publish or hide reviews.

## Backend contract

The page reads reviews from:

```text
GET /api/v1/schools/memberships/{school_uuid}/reviews/
```

Supported URL/API filters:

- `szukaj` / `search` - author or comment search.
- `status` - `public` or `hidden`.
- `ocena` / `rating` - exact rating from 1 to 5.
- `kategoria` / `category` - license category code.
- `sortowanie` / `sortBy` - `date-desc`, `date-asc`, `rating-desc`, or `rating-asc`.
- `page` and `pageSize` - frontend pagination state converted to `limit` and `offset`.

The response contains `items`, `totalCount`, and `summary`. The list is filtered and paginated. Summary counters are calculated for all school reviews so cards and filter option counts remain stable while list filters change.

## Moderation

Visibility changes use:

```text
PATCH /api/v1/schools/memberships/{school_uuid}/reviews/{review_uuid}/
```

Request body:

```json
{ "isPublic": false }
```

The frontend exposes this as a small publish/hide button on each review card when `canManageReviews` is true. The server action revalidates the school dashboard and reviews page so dashboard review cards stay in sync.

## Important files

```text
src/app/(dashboard)/szkoly/[uuid]/opinie/page.tsx
src/app/(dashboard)/szkoly/[uuid]/opinie/lib/api.ts
src/app/(dashboard)/szkoly/[uuid]/opinie/lib/actions.ts
src/app/(dashboard)/szkoly/[uuid]/opinie/lib/searchParams.ts
src/app/(dashboard)/szkoly/[uuid]/opinie/components/ReviewsSection.tsx
src/app/(dashboard)/szkoly/[uuid]/opinie/components/ReviewCard.tsx
```

## Maintenance rules

- Keep filters URL-backed so the page can be shared and refreshed without losing state.
- Keep read-only and moderation modes on the same page; hide only mutation controls when the user lacks `canManageReviews`.
- Add a new backend field, frontend schema field and documentation entry before adding official school replies to reviews.
