# School lessons

The school lesson pages use the membership-scoped lessons API:

```text
GET /api/v1/schools/memberships/{school_uuid}/lessons/
```

The response follows the shared list shape:

```ts
{
  items: DrivingLesson[];
  totalCount: number;
}
```

`totalCount` is counted by the backend after filters and before pagination. The frontend should render only the current page and pass `limit` and `offset` derived from the URL pagination params.

## URL params

The upcoming lessons page fetches license categories from the backend and stores these params in the URL:

- `szukaj` - student search phrase.
- `termin` - `today`, `tomorrow` or `next_7_days`.
- `kategoria` - license category code.
- `page` - zero-based page index handled by the shared pagination helper.
- `pageSize` - one of the supported values from `PAGE_SIZE_OPTIONS`; unsupported manual values fall back to the default page size.

Changing a filter resets `page` to `0`, so the page never remains on an out-of-range offset after narrowing the result set.

The past lessons page also uses shared pagination params but does not currently expose extra filters.

## Frontend contracts

Relevant files:

- `src/lib/lesson/schemas.ts` - `drivingLessonListResponseSchema` and related types.
- `src/app/(dashboard)/szkoly/[uuid]/lib/api.ts` - `getSchoolLessons` fetcher.
- `src/app/(dashboard)/szkoly/[uuid]/lekcje/lib/searchParams.ts` - URL pagination/filter loader.
- `src/app/(dashboard)/szkoly/[uuid]/lekcje/nadchodzace/components/UpcomingLessons.tsx` - shared list renderer for upcoming and past lessons.

The list renderer receives `totalCount` separately from grouped page items so pagination remains correct even when the current page is grouped by date.
