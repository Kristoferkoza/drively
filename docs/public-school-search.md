# Public school search

The `/wyszukiwarka/szkoly` page is server-rendered and reads filters from URL query params. The UI uses Polish query keys because they are visible to users.

Supported page params:

- `kategoria` - license category code.
- `nazwa` - school search phrase.
- `miasto` - city filter.
- `sortowanie` - `rating`, `price` or `pass_rate`; defaults to `rating`.
- `page` - one-based page number stored by the shared pagination component.
- `pageSize` - number of rows per page stored by the shared pagination component.

The route loader converts `page` and `pageSize` to backend API params:

- `limit = pageSize`
- `offset = pageSize * zeroBasedPage`

Filter changes reset `page` to the first page. Without this reset, narrowing results while being on a later page can produce an empty-looking list even when matching schools exist on earlier pages.

## School details hero image

The school details page renders a full-width hero image from `imageUrl`. Blank or missing image URLs are treated as unavailable and replaced with the shared fallback photo before rendering `next/image`, because passing an empty string to `Image.src` triggers a browser warning and can cause the current page to be requested as an image.

## Public school reviews

School detail pages show only a short public review preview. The full review list is available at:

```text
/wyszukiwarka/szkoly/[uuid]/opinie
```

The page calls `GET /api/v1/schools/public/{school_uuid}/reviews/` and supports:

- `ocena` / `rating` - filters by 1-5 stars,
- `kategoria` / `category` - filters by license category code,
- `szukaj` / `search` - searches by author or review text,
- `sortowanie` / `sortBy` - `date-desc`, `date-asc`, `rating-desc` or `rating-asc`,
- `limit` and `offset` - pagination.

The response includes a stable `summary.ratingCounts` array for the 5-1 star chart. Clicking a chart row sets the matching `ocena` URL filter and resets pagination. The primary review filters stay visible above the list: category is a standard select, while rating uses a five-star control that fills stars up to the selected value and writes the exact `ocena` filter.

Star-only reviews with blank comments are rendered with an explicit "Opinia bez komentarza" placeholder instead of an empty paragraph.

## School detail offer eligibility

The school details course list uses each offer's `requirements.canStartCourse` value from the public school detail API. Categories and course rows that are unavailable for the current student remain visible, but they are disabled and show the same reason text as the category selection step.

The course detail page repeats this guard before checkout by disabling the payment CTA when the course requirements are not met. The backend enrollment endpoint remains the source of truth and returns a user-facing error if an unavailable course is submitted directly.
