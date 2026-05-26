# Public school search

Public school search powers the `/wyszukiwarka/szkoly` dashboard page. The frontend calls the backend endpoint through the server-side `getDrivingSchools` helper.

## Backend endpoint

`GET /api/v1/schools/search/` returns only active driving schools that have at least one active course offer accepting enrollments.

Supported query params:

- `kategoria` / `category` - filters schools to active offers for a license category code.
- `nazwa` / `query` / `q` - searches by school name, description, city or street.
- `miasto` / `city` - filters by city.
- `sortowanie` / `sort` - `rating`, `price` or `pass_rate`; defaults to `rating`.
- `limit` - number of rows returned for the current page; defaults to `10`.
- `offset` - zero-based row offset; defaults to `0`.

The response keeps `totalCount` as the number of all matching schools before pagination and returns the current page in `items`. This lets the frontend render stable pagination controls while fetching only the visible rows.

## Frontend contract

The school search page stores pagination in the URL as `page` and `pageSize`. Server-side search params are converted to backend-friendly `limit` and `offset` before calling `/api/v1/schools/search/`.

Changing filters resets `page` to the first page so the user does not stay on an out-of-range page after narrowing the result set.
