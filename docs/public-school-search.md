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
