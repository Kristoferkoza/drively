# API reference

Developer reference for the Drively API contract and how the Next.js
frontend consumes it. Backend conventions come first, then the frontend
layer that calls them; per-feature endpoint lists live in the code.

## Backend API conventions

### Versioning and discovery

REST endpoints live under `/api/v1/`. The OpenAPI schema is served from
`/api/schema/` and Swagger UI from `/api/docs/`.

### Authentication

JWT access + refresh tokens. Core endpoints under `/api/v1/auth/`:

```text
POST register/        create user + send email verification; a taken address gets the same 201 (enumeration-safe, no distinct "already exists" error); 503 when the mail channel fails
POST token/           log in with email + password
POST token/refresh/   refresh the access token
POST logout/          blacklist a refresh token
```

OAuth (Google, Facebook) uses a signed state cookie; the provider callback
mints a one-time frontend exchange token, and `POST oauth/session/` (or
`oauth/onboarding/complete/`) swaps it for Drively JWTs.

### Learner declarations, deliberately outside readiness

The learner records steps that happen where the product cannot see them:

```text
GET    /api/v1/driver-zone/declarations/                    (IsAuthenticated)
POST   /api/v1/driver-zone/declarations/                    (IsAuthenticated)
DELETE /api/v1/driver-zone/declarations/{uuid}/             (IsAuthenticated)
```

Four kinds, a closed enum: `MEDICAL_BOOKED`, `PKK_APPLIED`, `WORD_BOOKED`,
`DOCUMENT_COLLECTED`.
The optional `note` holds at most 500 characters after trimming; the
serializer refuses a longer one, so the web form is not the only guard.

Two properties are load-bearing and both are tested:

- **A declaration is private to its author.** Nobody at the school sees it, so a
  note can never be mistaken for a document the school holds.
- **It has no relation to a course, an enrolment or a school.** Course readiness
  gates the exam and belongs to the school; a note that could reach that gate
  would be a way to talk into an exam. Filing the same kind twice corrects the
  first entry rather than adding a second.

### The editorial intake key (L26-DZ-06)

One endpoint authenticates with a shared key instead of a session, because its
caller is an automation with no account:

```text
POST /api/v1/driver-zone/editorial/legal-updates/
     header X-Drively-Editorial-Key: <DRIVER_ZONE_EDITORIAL_INGEST_KEY>
```

Three properties are deliberate and each one is a test:

- **The key opens one door.** Filing a draft. It cannot read, edit or publish.
- **The shape has no `status`.** The endpoint always creates a `PENDING` entry,
  so neither a bug in the agent nor a stolen key can put text in front of a
  reader. The only path to `PUBLISHED` stays the moderation queue, which needs
  a signed-in moderator (staff holding
  `driver_zone.manage_driver_zone_moderation`, see `permissions.md`).
- **An unconfigured key closes the intake.** An empty expected value never
  matches, because a blank shared secret comparing equal to a blank header
  would open the door on every deployment that forgot the variable.

Comparison uses `constant_time_compare`. The key never appears in code, tests,
fixtures or logs; tests use `override_settings` with a value of their own.

A moderator can correct a filed draft in place before publishing it:

```text
PATCH /api/v1/driver-zone/moderation/submissions/{uuid}/revise/   (IsDriverZoneModerator)
```

It edits the same fields the agent may file, refuses an empty correction, works
only while the entry is `PENDING` or `CHANGES_REQUESTED`, refuses an entry a
person wrote with `submission_not_revisable` (400), since that one goes back to
its author with a request for changes, and records the change in the status
history with the moderator and the list of fields. The queue
payload carries `isEditorialDraft` so a panel can tell an automated draft from a
person's submission.

### Payload casing

Payloads are camelCase at the API boundary in both directions. Serializers
(or explicit service code) convert camelCase fields to snake_case model
fields and back; never leak snake_case into a response.

Query parameters follow the same rule: English, camelCase, one name per
filter and no aliases (`tests/test_views_read_query_through_serializers.py`
refuses a query serializer field that is not). The Polish address bar is the
client's: web maps `?trybTeorii=` onto `theoryMode` before the request leaves
(`components/school-search/api-params.ts`), and nothing Polish reaches the API.
A parameter no client sends is removed rather than kept for symmetry.

### Addressing a school

Panel and work routes are written `memberships/<slug:school_uuid>/…`. The
segment accepts **either** `DrivingSchool.slug` (what web routes carry, so the
address bar stays readable) or `DrivingSchool.uuid` (what mobile stores);
`resolve_active_membership` picks the lookup by the shape of the value. The
kwarg keeps the name `school_uuid` in every view that takes it, renaming it buys
nothing and touches every one of them.

Which identifier was used never affects access: resolution filters the caller's
active memberships **first**, so a guessed slug for a school the user does not
belong to is a 404, exactly like a guessed uuid. Nested identifiers (student,
lesson, checkout session) stay uuid, a student slug would put a named person
in the address bar.

### Pagination

Paginated list endpoints return an object, not a bare array:

```json
{ "items": [ ... ], "totalCount": 42 }
```

`totalCount` is counted after filters and before pagination. A list view reads
`limit` and `offset` through `read_query(PagedQuerySerializer, request)`
(`apps/backend/apps/common/query_serializers.py`), which corrects rather than
refuses: a value that is not a number, is negative, or is above the cap becomes
the nearest allowed one, and **the cap of 100 applies silently**, with no field
error and nothing in the response to say the page was trimmed. A caller asking
for 200 therefore gets 100 and no warning, so a screen that needs the whole set
takes an endpoint of its own (`exams/student-options/` is one) rather than a
large `limit`. A list with its own page size overrides `limit` in its query
serializer.

A list that sorts reads `sortBy` as `<key>-desc` or `<key>-asc` and orders the
whole filtered set before cutting the page, so a header click reorders every
page, not the one on screen. An unknown value falls back to the list's default
order instead of failing. A queryset orders in the database with `-pk` as the
tie-break; rows built in Python (payments, workload) go through `sort_rows`
(`apps/backend/apps/common/row_sorting.py`), which keeps empty values last in
both directions. The keys per endpoint:

| Endpoint                                                | `sortBy` keys                                   | Default              |
| ------------------------------------------------------- | ----------------------------------------------- | -------------------- |
| `memberships/<school>/finances/` and `finances/export/` | `amount`, `seller`, `paid-at`, `outstanding`    | newest payment first |
| `memberships/<school>/service-orders/`                  | `purchased`, `amount`                           | `purchased-desc`     |
| `memberships/<school>/staff/workload/`                  | `available`, `scheduled`, `free-hours`, `queue` | `free-hours-desc`    |

`service-orders/` also takes `dateFrom` and `dateTo` (`YYYY-MM-DD`, inclusive)
over the purchase date, the payment date or the creation date of an unpaid order.
The learner's `my-service-orders/` shares those filters but ignores `sortBy`.

### Throttling

Throttled responses (for example media uploads capped per interval) return
a user-facing `detail`, a `Retry-After` header, and a structured
`mediaLimit` object with `available`, `retryAfterSeconds` and `availableAt`
so the frontend can render a precise message.

Rates live in one place, `REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"]`. An
endpoint that can be abused, or that would otherwise starve unrelated
traffic, takes its own scope rather than the shared `anon` bucket:

| Scope                 | Covers                                         | Why it is separate                                                                                                    |
| --------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `anon`                | anonymous endpoints with no scope of their own | the fallback, not a budget anything relies on                                                                         |
| `public_discovery`    | every read in `api/public_search.py`           | one visit costs several reads, and the catalogue must stay readable while other anonymous actions are being used up   |
| `funnel_beacon`       | `POST /schools/public/funnel-events/`          | a beacon fires per step, so it is the chattiest anonymous endpoint; measuring the funnel must not close the catalogue |
| `editorial_ingest`    | `POST /driver-zone/editorial/legal-updates/`   | an automation files these, and a loop must not fill the moderation queue faster than a human empties it               |
| `account_data_export` | `GET /auth/account/export/`                    | one request reads the person's rows in every app, so a held-down button would ask for that whole set again and again  |

The rate is counted per source address (per user id when signed in), so
under server-side rendering every visitor shares the web server's address
and the number has to fit a whole site's reading rather than one person's.
Two settings decide whether any of this is a limit at all, and both are
environment variables (`docs/development/environment.md`):

- `DJANGO_NUM_PROXIES` is how many proxies append a trusted address to
  `X-Forwarded-For`. The default `0` ignores the header. Leaving it unset
  made DRF identify a client by the header the client writes, so rotating
  it reset every anonymous counter.
- `DJANGO_THROTTLE_REDIS_URL` decides where counters live: the `throttle`
  cache alias, Redis in the compose stack. Empty, the alias falls back to the
  default cache and a limit is only correct within one process, so more than
  one worker needs the Redis URL (`docs/development/rate-limiting.md`).

### Error shape

A refusal leaves the backend in one of three bodies, and a client reads only
these:

- `{"detail": "..."}` for a permission, lookup or throttle refusal;
- `{"<field>": ["..."]}` for a field the serializer rejected, plus the
  `conflicts` and `fields` containers a few lesson writes add. A list of objects
  (`many=True`) answers `{"<field>": {"<index>": {...}}}`: only the failing
  items, keyed by their position, and `codes` has the same shape;
- `{"nonFieldErrors": ["..."]}` for a sentence about the whole request,
  whether `validate()` raised it (`NON_FIELD_ERRORS_KEY`) or a service raised
  `ValidationError("...")` on a view's behalf. The default handler answered
  the second as a bare list; `apps.common.exceptions.api_exception_handler`
  wraps that list and changes nothing else.

Every refusal also carries `codes`, the machine-readable twin of the body in
the same shape: a string beside `detail` (`{"detail": "...", "codes":
"email_not_verified"}`), a list beside `nonFieldErrors`, a field map beside a
field error (`{"availability": ["..."], "codes": {"availability":
["outside_instructor_availability"]}}`). It is `exc.get_codes()`, so every
`ValidationError`, `PermissionDenied` and `NotFound` is raised with
`code="snake_case_english"`; a client branches on the code and shows the
sentence. Web reads it through `collectApiErrorCodes` in `lib/api-errors.ts`,
mobile through `ApiError.codes`.

Raise the sentence, never build the dict: `tests/test_error_shape.py` refuses
the literal key anywhere but the setting, and refuses any refusal raised
without a code: its ratchet, `REFUSALS_WITHOUT_CODE`, is empty, so a new one
fails the test outright.

The sentence is Polish even when DRF or Django words it. DRF's Polish catalogue
leaves some messages in English (a malformed UUID, a boolean, a lone surrogate,
a date past year 9999), so `apps/common/drf_messages.py` sets them at startup,
and `tests/common/test_polish_api_messages.py` fails when a DRF upgrade adds
another. A `Http404` from `get_object_or_404` names the model in English, so the
handler answers it as `NotFound`: `{"detail": "Nie znaleziono.", "codes":
"not_found"}`.

### Provider webhooks

A payment webhook is the only trustworthy word that money moved, a redirect
back from a gateway is not, so the endpoint has to prove three things about
every delivery, and `apps/payments/demo_provider.py` is the shape to copy when
a real provider is added:

1. **The signature covers the body.** `X-Drively-Demo-Signature` is
   `t=<unix>,v1=<hex hmac-sha256>` over `"<t>.<raw body>"`. A header that only
   proves knowledge of a shared secret is a bearer token wearing the word
   signature: it says nothing about what arrived with it.
2. **The timestamp is fresh** (300 s), so a captured request stops working.
3. **The signature is single use** inside that window, so it cannot be replayed
   while still fresh. A genuine provider retry re-signs with a new timestamp and
   is handled idempotently by `eventId`, which is a different property.

Read `request.body` before `request.data`: a signature over a re-serialised
payload signs our own formatting, and Django refuses the body once the stream
has been parsed. Every failure returns the same 403, naming which check
refused only helps whoever is probing.

### Describing an operation in the schema

`/api/schema/` is what tells web and mobile the shape to expect, and both
validate every response against it with Zod. It described almost nothing: of
352 operations, 273 had no response schema and 129 of 158 writes had no request
body, so a changed response reached a client as a parse error rather than as a
review comment (`L26-KON-02`).

A `ModelViewSet` or a generic view gets this for free. An `APIView` does not, so
it has to say what it takes and what it answers:

```py
@extend_schema(request=SomeInputSerializer, responses=SomeOutputSerializer)
def post(self, request): ...
```

`tests/test_api_schema_coverage.py` holds the operations that were undescribed
when the gate arrived, and that list may only get shorter. A new operation
without a schema fails there; an operation that gains one has to be removed from
the list, so the number in it never stops meaning what it says.

The generator's own warnings are gated in the same file: it fails on any
warning outside the "unable to resolve type hint" class, and the count of those
(`TYPE_HINT_WARNINGS`) may only fall. An enum collision, an unresolved
authenticator or a view the generator skipped is a broken schema, not noise.

An optional formatted string (a URL, an e-mail, a pattern with `allow_blank`) is
described as `anyOf` of the formatted string and an empty one. drf-spectacular
0.30 emits `oneOf`, and since `format` only annotates in JSON Schema 2020-12 an
empty value matches both variants and is refused, so the postprocessing hook in
`config/api_schema.py` rewrites that pair; `tests/test_api_schema_blank_strings.py`
holds it.

The gate is a backend test rather than a preflight script for one reason: the
schema is generated by Django, and the backend container is the only place that
has it. `pnpm nx check backend` runs it.

### Adding an endpoint

- Keep views thin: they orchestrate HTTP, serializers, selectors, services.
- Put filtering and read-only query construction in selectors.
- Put cross-model mutations and notification side effects in services.
- Check permissions through helpers in `apps/schools/permissions.py`, not
  ad hoc reads of membership permission dictionaries.
- Import the concrete classes a module uses; avoid broad API barrel imports.
- A date the client sends is a `BoundedDateField` (`apps/common/date_fields.py`),
  not a bare `DateField`: any year up to 9999 parses, and the arithmetic after it
  (plus eighteen years, plus a day) then answers 500 instead of 400. A date with
  a time is a `BoundedDateTimeField`. Both name a well-formed day that does not
  exist (2027-02-29) as such instead of reporting a wrong format, and
  `tests/schools/test_panel_date_and_phone_rules.py` fails on a school panel
  request field that is neither.
- A phone number a person or the school panel types is checked by
  `phone_validator` (`apps/users/phone.py`), the rule of the stored column.
- A person's name (first, last, or the one a learner inquiry carries) is checked
  by `name_validator` (`apps/users/names.py`),
  which refuses a control or format character (U+202E reverses the list the
  name is shown in) with the code `control_character`. A postal code, of a
  school or a branch, is checked by `postal_code_validator`
  (`apps/common/postal_code.py`): `00-000` or blank.

## Frontend integration

Browser components call server actions or route-level server functions, not
backend URLs directly, unless a feature explicitly needs a public
client-side request.

### Base URLs

Server code reads the backend from `INTERNAL_API_URL`. `PUBLIC_API_URL` and
the `NEXT_PUBLIC_*` variants are for browser-visible absolute URLs (with
protocol), such as OAuth provider buttons and resolving `/media/...` paths
for `next/image` previews.

### The api.ts client

Server-only client at `src/server/api.ts`. It builds headers via
`getRequestHeaders`, forwards the auth cookie as a bearer token, appends
query params, and serializes JSON bodies for mutations. On a missing access
cookie or a `401` it does a one-time refresh with the HTTP-only refresh
cookie and retries. `refreshAuthTokens()` takes no argument and always
writes the rotated tokens back: the backend rotates and blacklists the
previous refresh token (`ROTATE_REFRESH_TOKENS`, `BLACKLIST_AFTER_ROTATION`),
so a token that is not written back is a token that has already been
invalidated. Cookies are only settable in server actions and route handlers,
so where they cannot be stored (`canPersistAuthCookies()` is false, as in a
render) it refuses to rotate and returns `null` instead of rotating and losing
the result; the access cookie's shortened TTL (13 minutes against a 15-minute
JWT) is what keeps requests out of that path.

`api.*` returns the raw `Response` - use it for mutations, downloads and
multipart. For `FormData` use `api.postForm()` and let the runtime set the
multipart boundary; never set `Content-Type` manually.

### Reads and validation

For `GET` reads use `query()` / `queryRequired()` / `queryOrForbidden()` from
`src/server/query.ts` instead of repeating `api.get()`, status checks and
`schema.parse()` in route files. Validate every response with a Zod schema defined close to the
route, so backend contract drift surfaces where it matters. What a status means
is decided in one place, `readQueryResponse` (`src/server/read-query-response.ts`):
429, an acceptance owed and 401 first, then `forbiddenStatuses`,
`fallbackStatuses`, `nullableStatuses`, else an `HttpError`. `query.ts` only
performs the redirect the answer names; `tests/server/read-query-response.test.ts`
holds each branch, and `tests/server/retry-after-refresh.test.ts` the single
retry `api.ts` makes after refreshing the tokens.

```ts
// page cannot render without this: log + rethrow to the error boundary
return queryRequired(paths.documents.format({ schoolSlug }), schema, {
  params,
});

// missing/forbidden is an expected null branch (notFound(), access msg)
return query(paths.student.format({ schoolSlug, courseUuid }), schema, {
  nullableStatuses: [403, 404],
});

// intentional empty state (optional widget/list disappears); a 403 or 404
// answers the fallback unless `fallbackStatuses` names other statuses
return query(paths.memberships.format(), schema, {
  fallback: [],
});

// the screen is offered to the user but this resource may be refused:
// render a reason, never an empty state that reads as "no data"
const analytics = await queryOrForbidden(
  paths.analytics.format({ schoolSlug }),
  schema,
  {
    nullableStatuses: [404],
  },
);
// then: {isForbidden(analytics) ? <ForbiddenState /> : ...}
```

Pick `queryOrForbidden()` when a `403` is reachable on a screen the product
already offered the user, because a missing permission is not an empty state
(`DESIGN.md`). Everywhere else `[403, 404]` is still the
default and still dominant. Neither list ever holds `401`: `query()` sends a
`401` to the login form before the lists are read, and
`tests/server/read-refusal-options.test.ts` refuses a list that names it,
because a dead session read as missing data never offers signing in again.

#### A page asks the same question its endpoint asks

`nullableStatuses: [403, 404]` folds "you may not" and "it is not there"
into one `null`, so the page has nothing left to build "nie masz uprawnienia"
from and says "nie znaleziono strony" instead. That is wrong on a screen the
product offered, and it hides itself, because such a page still answers HTTP 200.

Owner's decision, 2026-08-09: the fetch shape stays as it is, and the rule is
carried by the page. **Before narrowing an endpoint's permission, put the same
check on the page that opens it**, the way the four `operacje/*` pages do with
`getSchoolAccessOrForbidden`. A page that gates itself never reaches the
ambiguous branch, and the gate is then visible in the file you are reading
rather than implied by a status code three layers down.

Reach for `queryOrForbidden()` with `nullableStatuses: [404]` when the page
cannot ask the question itself, for instance when the refusal depends on the
object rather than on the membership.

One shape needs no change either way: a route for a single object
(`/kursanci/{kurs}/umowa` and its siblings). There "nie znaleziono" is the
correct answer for an object outside the role's scope, and saying "you may not
see this contract" would confirm that the contract exists.

Do not catch Zod errors locally to return empty data. A validation error
means the backend contract changed; `query()` logs it with the endpoint
path and rethrows so the break is visible in dev and monitoring.

### Auth cookies and the proxy

Tokens live in HTTP-only cookies `drively_access` and `drively_refresh`
(constants in `src/lib/auth/cookies.ts`, handling in `src/server/auth/`).
Login, social-login exchange and social onboarding write both cookies;
refresh updates the access token; logout clears them. Social OAuth exchanges
short-lived one-time tokens server-side and sets the same HTTP-only cookies,
so JWTs never reach browser JS.

`src/proxy.ts` guards dashboard routes (Next.js 16 renamed the middleware
entry point; the exported function is `proxy`). If a request arrives with only
`drively_refresh`, the proxy refreshes the access token before the server
component tree reads cookies, writes the new cookies to the response, and
forwards the refreshed token. This keeps users off `/logowanie` when the
15-minute access token expires but the 7-day refresh token is still valid.
The list of guarded routes is the `config.matcher` at the end of that file.
The proxy also rewrites (`NextResponse.rewrite`, not a redirect) every route
of a switched-off module, `driverZone` or `marketplace` through
`isRouteDisabled`, to `/404`, so the address keeps answering 404 with the
site's not-found page.

### Path builders

Backend paths come from the domain builders in `src/server/api-paths/`,
backed by `routePath()` from `src/lib/routes/path.ts`, which gives
compile-time checks for missing UUID/slug params and runtime URL encoding.
The builder lives under `src/lib/` rather than `src/server/` because client
components import it too.

```ts
const url = schoolsApiPaths.membershipLessons.format({ schoolSlug });
```

School panel paths take `{schoolSlug}`. `{schoolUuid}` survives only on the
public routes under `/api/v1/schools/public/{schoolUuid}/`; nested resource
identifiers such as `courseUuid` stay UUIDs everywhere.

Add repeated endpoints to the closest domain file; do not hand-compose
`/api/v1/...` strings in a route's `lib/api.ts` or `lib/actions.ts`. A
one-off contract can stay local until a second caller appears.

### Mutations, errors and revalidation

Keep mutations in server actions. After a successful write, revalidate the
affected routes (and shared client state such as nav badges) in the same
action, so reads stay consistent instead of scattering fetches into client
components.

Parse errors with `src/lib/api-errors.ts` instead of route-local schemas:

- `parseApiErrorMessage(response, fallback)` when the UI needs one message.
  It reads `detail`, `message`, `fields`, `nonFieldErrors` and `conflicts`
  in that order (`ERROR_BODY_KEYS`, the first present wins, the order mobile
  shares) and then top-level field arrays, the shapes listed under
  **Error shape** above.
- `parseApiErrorResponse(response, fallback)` for the status, all messages
  or the raw payload.
- `parseApiFieldErrors(raw, fieldMap)` to map backend field names to form
  fields before `applyFieldErrors`. It reads the top-level field keys of a
  validation body (everything but `detail`, `codes` and `nonFieldErrors`) and
  the `fields` and `conflicts` containers; pass the body as it arrived, not
  wrapped in another object.

A route may still pick a custom message for a known status, but response-body
parsing stays centralized.

The mobile app reads a refusal the same way in `apps/mobile/src/lib/api/errorBody.ts`:
the same keys in the same order, `codes` never shown, all sentences joined, and a
429 turned into the same Polish sentence with the wait from `Retry-After`.
`scripts/claude/validate-api-error-parity.mjs` fails when the two drift.

### URL state for filters and pagination

Prefer URL state for filters, sorting and pagination so pages stay shareable
and reload-safe. The shared pagination helper validates `pageSize` against
`PAGE_SIZE_OPTIONS` and falls back to the default for unsupported values
before `limit`/`offset` reach the backend. Public school search is the
reference implementation: it stores Polish query keys in the URL and
converts them to backend params in the route loader.
