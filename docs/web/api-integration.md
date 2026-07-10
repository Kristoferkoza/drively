# API integration

The frontend communicates with the Django backend through server-side helpers. Browser components should call server actions or route-level server functions instead of directly reaching into backend URLs unless a feature explicitly requires a public client-side request.

## Environment variables

Server helpers read the backend URL from:

```text
INTERNAL_API_URL
```

`PUBLIC_API_URL` is available for cases where browser-visible URLs are needed, but most dashboard data should use `INTERNAL_API_URL` through server code. Browser-visible URLs must be full absolute URLs with protocol, for example `http://localhost:8000`, because they are used directly in links such as social OAuth provider buttons. Uploaded profile and school media can be returned by the backend as `/media/...`; client components resolve those URLs against `NEXT_PUBLIC_API_URL`/`NEXT_PUBLIC_PUBLIC_API_URL` before rendering previews or `next/image` sources.

## Authenticated requests

The shared API client lives in:

```text
src/server/api.ts
```

It adds request headers through `getRequestHeaders`, forwards auth cookies as bearer tokens, appends query params, and serializes JSON bodies for mutation methods. When the access cookie is missing or a backend request returns `401`, the helper attempts a one-time refresh with the HTTP-only refresh cookie and retries the request with the new access token. Server Component reads must not persist refreshed cookies directly; cookie writes stay in middleware, route handlers and server actions, while read helpers retry with the refreshed token only for the current request.

Use it from server-only code together with the domain path builders from `src/server/api-paths/`:

```ts
import { authApiPaths } from '@/server/api-paths/auth';

const response = await api.get(authApiPaths.me.format());
const response = await api.patch(authApiPaths.preferences.format(), body);
```

The helper returns the raw `Response`. Use it directly for mutations, multipart uploads, file downloads and other flows that need access to response status, headers or body parsing. Multipart image actions should use `api.postForm()` and shared API error parsing so throttle responses such as `429` can be shown as user-facing messages.

## Read-only requests

Regular `GET` helpers should use `query()` or `queryRequired()` from `src/server/query.ts` instead of repeating `api.get()`, status checks and `schema.parse()` in route-level API files.

Use `queryRequired()` when the page cannot render without the response. Unexpected HTTP statuses, validation errors and network failures are logged with the endpoint path and then rethrown, so the nearest route error boundary handles the failure.

```ts
return queryRequired(
    schoolsApiPaths.membershipDocuments.format({ schoolUuid }),
    rawSchoolCourseDocumentListResponseSchema,
    { params },
);
```

Use `query()` with `nullableStatuses` when a missing or forbidden resource is an expected state and the caller should render `notFound()`, an access message or another explicit `null` branch.

```ts
return query(
    schoolsApiPaths.membershipStudent.format({ schoolUuid, courseUuid }),
    schema,
    { nullableStatuses: [401, 403, 404] },
);
```

Use `query()` with `fallback` and `fallbackStatuses` only for intentional empty states, such as optional dashboard widgets or lists that should disappear when the user has no access to that module.

```ts
return query(schoolsApiPaths.memberships.format(), schoolMembershipsSchema, {
    fallback: [],
    fallbackStatuses: [401, 403, 404],
});
```

Do not catch Zod validation errors locally to return empty data. A validation error means the frontend/backend contract changed; `query()` logs it with the endpoint path and rethrows it so the failure is visible during development and monitoring.

## Authentication cookies

Auth tokens are stored in HTTP-only cookies:

```text
drively_access
drively_refresh
```

Token handling is centralized in `src/server/auth/` and shared cookie constants live in `src/lib/auth/cookies.ts`. Regular login, social login callback exchange and social onboarding completion all write both cookies, refresh updates the access token, and logout clears them. Social OAuth route handlers never expose backend JWTs to browser JavaScript; they exchange short-lived one-time social tokens server-side and then set the same HTTP-only cookies as the standard login flow. Social onboarding stores its one-time token in an HTTP-only, path-scoped cookie before rendering the completion form, so the token is removed from the visible URL.

Protected dashboard routes are also guarded by `src/middleware.ts`. If a request reaches a dashboard page or authenticated frontend API route with only `drively_refresh`, middleware refreshes the access token before the server component tree reads cookies, writes the updated cookies to the response, and forwards the refreshed access token to the current request. This prevents users from being redirected to `/logowanie` when the 15-minute access token expires but the 7-day refresh token is still valid.

## Path templates

Use the domain builders in `src/server/api-paths/` for backend endpoints. They are backed by `src/server/path.ts`, so paths with required UUID or slug segments get compile-time checks for missing params and runtime URL encoding.

```ts
import { schoolsApiPaths } from '@/server/api-paths/schools';

const url = schoolsApiPaths.membershipLessons.format({ schoolUuid });
```

Add new repeated endpoints to the closest domain file instead of composing `/api/v1/...` strings inside route-level `lib/api.ts` or `lib/actions.ts`. Social OAuth endpoints live in `src/server/api-paths/auth.ts` next to regular token and profile endpoints. The current domain builders cover auth, dashboard, licensing, my courses, schools and theory endpoints. One-off backend contracts can stay local only when introducing a new domain builder would add more indirection than value.

## Request validation

Feature modules should validate backend responses with Zod schemas close to the route that consumes them. This keeps backend contract changes visible in the feature where they matter.

Recommended pattern:

1. Define schema in `lib/schemas.ts`.
2. Fetch data in `lib/api.ts` or `lib/actions.ts`.
3. Parse response before returning it to the page or component.
4. Keep `null` and fallback states explicit with `nullableStatuses`, `fallback` and `fallbackStatuses`.

## API error parsing

Mutation and form actions should use the shared helpers from `src/lib/api-errors.ts` instead of defining route-local error schemas or custom `response.json()` crawlers.

Use `parseApiErrorMessage(response, fallback)` when the UI only needs one message. The helper understands common backend shapes such as `detail`, `message`, `error`, `errors`, `fields`, `nonFieldErrors`, `non_field_errors`, `conflicts` and top-level field arrays.

Use `parseApiErrorResponse(response, fallback)` when the caller needs the status, all collected messages or the raw backend payload. Use `parseApiFieldErrors(raw, fieldMap)` when backend field names must be mapped explicitly to form field names before calling `applyFieldErrors`.

Route-specific code can still choose a custom message for a known status, for example `401` in the course-enrollment action, but the response-body parsing should stay centralized.

## Search params and pagination

URL state is preferred for filters, sorting, and pagination because it keeps pages shareable and reload-safe. The shared pagination helper validates `pageSize` against `PAGE_SIZE_OPTIONS`; unsupported manual values such as `pageSize=999` resolve to the default page size before `limit` and `offset` are sent to the backend. The public school search page is the current reference implementation: Polish query keys are stored in the URL, then converted to backend-friendly params in the route loader.

## License categories

License categories are fetched through `licensingApiPaths.categories` and the shared `getLicenseCategories()` helper in `src/lib/category/api.ts`. School-panel pages should fetch categories on the server and pass them to client filters or dialogs instead of importing static fixtures. Shared option builders in `src/lib/category/options.ts` keep labels consistent across filters and forms.

## Theory learning

Theory learning pages use server helpers and server actions under `src/app/(dashboard)/teoria/`. The dashboard reads summary, category and exam-attempt data through `theoryApiPaths`. Practice modes read quick-review, mistake-review and category-question endpoints through the same builder, then submit answers to the matching `.../answer/` endpoint. Client components should not call backend URLs directly; keep answer mutations in route-level server actions so revalidation and error handling stay consistent.

## School settings

School settings pages use `schoolsApiPaths.membershipSettings` for `GET/PATCH /api/v1/schools/memberships/{school_uuid}/settings/`. The response is split into `data`, `organization`, and `preferences`, and each settings tab submits only its own section through a server action.

## School reviews

Student course details can create public course reviews with `myCoursesApiPaths.review`. The course payload includes `review` so the UI can hide the form after a student submits feedback.

School reviews use `schoolsApiPaths.membershipReviews` and validate responses with the local reviews Zod schemas. The school work-panel page is read-only; visibility moderation is reserved for a future administrator-only flow.

## Payments

Course checkout uses `schoolsApiPaths.courseOfferEnrollment`. The UI does not expose provider controls. Course selection state that must survive moving from the course page to `/platnosc` is stored in `sessionStorage` by `course-checkout-draft.ts`; do not add instructor, variant or addon selections to checkout query params. Catalog add-ons selected on the course page are sent as `selectedServiceAddons`; the old course-offer add-on contract has been removed. The server action accepts optional `paymentScenario` only for demo/test callers and otherwise lets the backend provider abstraction choose the default successful flow.

## Notifications

The notifications inbox uses `authApiPaths.notifications` and validates responses with local Zod schemas. Read-state mutations go through server actions that call `authApiPaths.notificationRead` or `authApiPaths.notificationsReadAll`, then revalidate `/powiadomienia` and update `DashboardNavStateProvider` so navigation badges stay current.

## School lessons

School lesson lists use `schoolsApiPaths.membershipLessons` and validate the shared `{ items, totalCount }` response with `drivingLessonListResponseSchema`. Upcoming and past lesson pages derive `limit` and `offset` from the shared pagination loader instead of requesting a large fixed list.

## Multipart uploads

Course document upload uses `api.postForm()` so the browser/Node runtime can set the multipart boundary automatically. Do not send a manual `Content-Type` header for `FormData` requests.

## School services

Public school details expose standalone services in `standaloneServices`, and public course-offer details expose course add-ons in `serviceAddons`. Public service cards should use the public payload fields `price` and `discountRules`; the authenticated panel keeps context-specific `courseAddonPrice`, `standalonePrice`, `courseAddonDiscountRules` and `standaloneDiscountRules`.

Standalone service checkout goes through the shared frontend payment route handlers with `sourceType=school_service`, `sourceUuid` and `quantity`. Keep this flow in `PaymentCheckoutButton` instead of creating a service-specific browser request directly to the backend.

School service management uses the authenticated school membership endpoints under `schoolsApiPaths.membershipServices`, `membershipService` and `membershipServiceDeactivate`. The route-local module `src/app/(dashboard)/szkoly/[uuid]/finanse/oferta/uslugi/lib/` validates the list and mutation responses with Zod and keeps the server actions responsible for revalidating the dashboard, cennik, services page and public search.

The service catalog is the only supported source of course add-ons. Course-offer payloads no longer expose old inline add-ons, and checkout payloads send course add-ons through the broader `/finanse/oferta/uslugi` catalog and `selectedServiceAddons`.

## Driving hour balances

Learner balances are fetched through `myCoursesApiPaths.drivingHourBalances`, which maps to `/api/v1/schools/my-driving-hour-balances/`. The shared `DrivingHourBalance` schema lives in `src/lib/school-services/driving-hour-balances.ts` and is exported explicitly from `src/lib/school-services/index.ts`.

School lesson scheduling options include `drivingHourBalances` for staff-side planning. The frontend form uses a single source selector and converts the selected source to either `enrollmentUuid` or `drivingHourBalanceUuid` in `lesson-action-payload.ts`.

School service order management uses `schoolsApiPaths.membershipServiceOrders` and `membershipServiceOrder`. The panel page `/szkoly/[uuid]/finanse/oferta/zamowienia` reads paid standalone `SchoolServiceOrder` records, keeps payment `status` separate from operational `fulfillmentStatus`, and updates only fulfillment fields through the PATCH endpoint.

Learner service orders use `myCoursesApiPaths.serviceOrders` and `serviceOrder`, mapped to `/api/v1/schools/my-service-orders/`. The learner page `/moje-kursy/uslugi` validates its own payload without customer e-mail/name fields and uses URL filters only for list search and status filters, not for checkout draft state.
