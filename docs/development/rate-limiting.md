# Rate limiting

What the limits defend, what they cannot defend, and the one measurement that
decides where the next change goes. Rates live in
`apps/backend/config/throttle_rates.py`, `THROTTLE_RATES`, each with its reason
in a comment next to it; this file holds only what does not fit there.

## Four jobs, one implementation

A rate limit is not one safeguard. It is four, and they want different shapes:

| Job                                      | Shape                                               | Where it lives here                                                                           |
| ---------------------------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Stop credential stuffing and brute force | very tight, per action **and** per account          | `login`, `login_email`, `password_reset*`, `current_password_check`, `email_verify*`, `oauth` |
| Stop the catalogue being scraped         | generous per source address, sized for a whole site | `public_discovery`, `funnel_beacon`                                                           |
| Stop a resource being exhausted          | per user, per expensive operation                   | `*_avatar_*`, `*_cover_*`, `*_logo_*`, `guest_exam_*`                                         |
| Stop a runaway client                    | per minute, high enough that a person never sees it | `user`                                                                                        |

Mixing the last two up is what produced the defect of 2026-08-07: the global
authenticated rate was `1000/day`, a quota shaped for the second job, applied to
the fourth. A panel view spends 5 to 8 requests, so the budget ran out after
roughly 110 page views and then answered `429` on every route until midnight.

**The rule that follows:** a quota answers "how much may this account consume".
A burst limit answers "how fast". Reads in an authenticated, tenant-scoped panel
need the second question. The first belongs to whatever is expensive, named
endpoint by named endpoint.

## What the throttle actually is

A **fixed window counter**, in `apps/common/throttling.py`. For each key and
each window it holds one integer and increments it in a single step:

```python
used = increment_window(cache, window_cache_key(self.key, now, self.duration), ttl)
return used <= self.num_requests
```

`increment_window` calls `incr`, and only when the window has just opened does it
call `add`, which is `SET NX`. Nothing reads a value in order to write it back,
so two requests cannot overwrite each other's count.

This replaced DRF's own throttles everywhere, including `ScopedRateThrottle` and
the per-e-mail and per-uid classes in `apps/users/throttling.py`. There is no
remaining path through `SimpleRateThrottle.allow_request`.

The per-uid class keys on the account the `uid` decodes to
(`account_pk_from_uid` in `apps/users/emails.py`, the lookup the link
serializers make too), so another spelling of one account's `uid` (`MQ`, `MDE`)
shares its budget. Each endpoint that checks an account link carries it, and
each purpose signs its links with its own generator (the `*_TOKENS` in
`apps/users/emails.py`): the password reset confirm and check and the
invitation accept share `password_reset_confirm_uid`, and the e-mail confirm
counts separately on `email_verify_confirm_uid`. An unreadable `uid` gets no key of
its own, and only the per-address limit holds it. A readable one is counted
whether or not its account exists, so a 429 says nothing about which accounts do.

Every endpoint that mails the e-mail address a request names also counts per
e-mail address (`password_reset_email`, `register_email`, `email_verify_email`),
so a flood of someone else's mailbox stops at the mailbox, not at the source.
An e-mail address is counted whether or not it has an account. Registration
counts only a form that passed validation (the view calls `RegisterEmailRateThrottle`
itself), since a rejected one sends nothing and would only lock the owner out. The key is the
stored form of the address (`UserManager.normalize_email`: lower case, the domain
in the IDNA form mail is delivered to; an address over the 320 characters
validation allows stays as typed), and the account lookup behind each
endpoint matches that stored form exactly: a spelling only PostgreSQL folds into a stored one (the
long s into `s`) finds no account rather than a budget of its own.

Three consequences worth knowing before touching any rate.

**A fixed window is not a sliding one.** Up to `2 * rate` requests can pass
across a window boundary: the tail of one window plus the head of the next. That
is the standard price of an atomic counter, and these are burst ceilings well
above human pace, so a factor of two at the seam buys nothing back for whoever
is being limited.

**Storage is now one integer per key per window**, rather than one timestamp per
request. The old advice to prefer short windows was about that cost and no
longer applies; prefer short windows because a long one is a quota, and a quota
is the wrong shape for a pace limit.

**It stops a burst, and that is measured.** 60 concurrent login attempts against
`login_email` (5/min) on 2026-08-10: 5 reached the view, 55 answered 429, and the
Redis counter read exactly 60. At 200 concurrent, 158 requests reached the
limiter and the counter read 158; the remaining 42 never got that far, because
`runserver` runs out of database connections long before the limiter runs out of
budget. Compare the same measurement before this change: 360 parallel requests,
zero refusals, 26 timestamps recorded.

## The development stack runs at a hundred times the rate

The rates are production's, and a development stack is where the browser suite
runs several times a day. Measured on 2026-09-05: `guest_exam_create` (5/day)
answered 429 to the mock exam spec from the sixth run of the day, and
`school_student_invitation` (10/hour) sent the invitation spec to the
`/limit-zapytan` page after ten runs in an hour. Neither was a finding about the
product (QA-16).

`DJANGO_THROTTLE_RATE_MULTIPLIER` scales the request count of every rate and
leaves every period alone (`config/throttle_scaling.py`), so a scaled stack keeps
the shape of each limit: a burst ceiling stays a burst ceiling, a daily quota
stays daily. `docker-compose.yml` sets `100` for the local `backend` service and
nothing else sets it, which makes the local threshold explicit rather than a
production rate somebody has to remember is wrong here. Tests run at `1`, pinned
in `tests/common/test_throttle_rate_multiplier.py`, because the throttle tests
measure the production limits. A browser spec that wanted to assert a 429 would
have to spend a hundred times the budget first, so none does; that assertion
belongs to pytest.

## Whose address is counted

An address-keyed limit is only worth its name if the address is the caller's.
Every call the web server makes opens its own socket, so until the web forwarded
the caller's address there was one address for the whole site: `login` at 10/min
meant ten attempts for everyone at once, and the sixth guest of the day could not
sit the mock exam.

The web now sends `X-Forwarded-For` on every server-side call, through
`apps/web/src/server/client-address.ts`. Two places attach it and between them
they cover everything: `server/api.ts` for the authenticated layer, which is
every server component, server action and route handler, and
`server/backend-fetch.ts` for the calls that build their own request, which are
sign-in, registration, password reset, e-mail confirmation and the guest exam.
Those last ones are exactly the throttled ones, and eleven call sites each
remembering a header is eleven chances to forget. The document archive is a third
path: its server-side Chromium gets the download request's header as an extra
HTTP header, so the print pages it opens pass the downloader's address on instead
of the one Next would fill in for Chromium's own socket.

`publicQuery` is the deliberate exception. Its reads are cached for an hour, and
a per-reader header would split that cache into one entry per address, which is
why `public_discovery` stays an aggregate budget.

**Whether the backend believes the header is a separate decision**, and it is
`NUM_PROXIES`: how many hops in front of this service are trusted to have
appended an address. It decides two things at once, and they have to agree,
because the sign-in journal reads it too (`get_client_ip` in
`apps/users/services/sessions.py`).

| Deployment                                    | Value                        | What it does with the header                            |
| --------------------------------------------- | ---------------------------- | ------------------------------------------------------- |
| shipped default, and production until PROD-03 | `0`                          | ignores it, counts the socket                           |
| local compose                                 | `1`                          | trusts the last entry, which the web appended           |
| pytest                                        | `0`, pinned in `settings.py` | so the regression tests measure an untrusted deployment |

The local `1` buys a local trust boundary and nothing more. Podman gives every
request from the host the same source address, so the mobile client looks exactly
like the web server, and nothing in front of Next overwrites a header a browser
wrote: Next fills `x-forwarded-for` from the socket only when the header is
absent. A browser that sends its own therefore reaches the bucket key. On a
development machine that is a rotated counter; on a public host it is the hole of
2026-08-01 again, which is why production keeps `0` until a topology exists to
put a header-overwriting proxy in front (PROD-03).

## Where the counters live

`CACHES["throttle"]`, which `docker-compose.yml` points at a Redis service
through `DJANGO_THROTTLE_REDIS_URL`. Redis is what makes `incr` atomic across
processes, and it is shared, so:

- `backend` and `scheduler` count into the same buckets;
- N replicas enforce one limit rather than N of them;
- the counters survive a backend container being recreated, though not a Redis
  one, which is deliberate: nothing there is worth a volume, and losing them
  forgives at most one window.

Without `DJANGO_THROTTLE_REDIS_URL` the alias falls back to the default cache.
The counting logic is identical, so tests exercise the real path, but the
atomicity guarantee drops to "correct within one process". That is the state of
a bare local run, and it is fine there.

The Redis container is deliberately unpublished: nothing outside the compose
network needs it. It runs with no persistence and `allkeys-lru`, because at 128 MB
of small integer counters eviction is unreachable in practice, and if something
ever does reach it, forgiving a few counters beats refusing writes and turning
the limiter into an outage.

Configured with Django's own `django.core.cache.backends.redis.RedisCache` rather
than through `env.cache_url`, which maps `redis://` onto `django_redis`. Django's
backend is the one that stores integers unpickled so `incr` can be a native
`INCRBY`; that detail is the whole fix.

## Where a limit belongs

Cheapest defence first:

1. **Edge** (CDN, WAF). Volume and bots, before the traffic reaches this code.
2. **Reverse proxy.** Shared state, cheap, knows nothing about roles.
3. **Application.** The only layer that knows _who_ is asking and _what for_.

Put in the application only the limits that need that knowledge: a login attempt,
an upload, an invitation, an export. Anything that is pure request counting is
cheaper and more reliable one layer up. `NUM_PROXIES` has to be set correctly for
any of this to work, see the SEC-10 comment beside it, where trusting a
client-written `X-Forwarded-For` turned every anonymous limit into no limit.

One limit lives in the web, because its traffic never reaches the backend: the
geocoding proxy `apps/web/src/app/api/geokodowanie/route.ts` calls Nominatim
directly, and Nominatim's policy (one request a second for the whole application)
ends in a block of the server's address. `apps/web/src/lib/geocoding/throttle.ts`
refuses a second request from the same user within a second, and anything past
30 a minute for the instance, with `429` and `Retry-After`. The counters are in
the web process's memory, so each instance counts on its own.

## Telling the client, not just refusing it

DRF sets `Retry-After` on every throttled response (`rest_framework/views.py`, the
`exc.wait` branch), so the wait never has to be guessed next to the rate.

The web reads it in two places and both must stay:

- `apps/web/src/server/rate-limit.ts` turns a throttled **read** into a redirect
  to `/limit-zapytan`, which says in Polish how long to wait and links back to the
  interrupted page (`wroc`, taken from `x-pathname`); without one it sends a
  guest to the public home and a session to the panel. It cannot be done in
  the route error boundary: Next strips a Server Component error's message in
  production and leaves only a digest, so by the time anything client-side runs,
  the status is gone.
- `apps/web/src/lib/api-errors.ts` turns a throttled **write** into a Polish
  sentence, because DRF's own text is `"Żądanie zostało zdławione. Expected
available in 83109 seconds."` - half English, and counted in seconds.

There is a standard for going further:
[`draft-ietf-httpapi-ratelimit-headers`](https://datatracker.ietf.org/doc/html/draft-ietf-httpapi-ratelimit-headers)
defines `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` and
`RateLimit-Policy`, so a client can slow down _before_ being refused instead of
discovering the wall by hitting it. Not implemented here; worth it when a public
API gets external consumers.

## Adding a scope

Do it when a measurement says an endpoint is expensive, not when it sounds
expensive. On 2026-08-07 the analytics endpoints were measured before getting
their own budget and did not need one: `analytics/` 88 ms, `training-funnel/`
74 ms, `receivables-aging/` 54 ms, against `students/` 236 ms and `lessons/`
180 ms on the same data. The reports were **faster** than the ordinary lists, so a
separate rate would have been configuration without a reason.

### The exports and print payloads, measured 2026-09-16

The four endpoints that build a whole result in one request, 25 samples each
against `seed_demo_data` (107 courses, 2 of them closed), with the two ordinary
lists measured in the same run so the comparison is not across two machines:

| Endpoint                                  | p50        | p95        | Response |
| ----------------------------------------- | ---------- | ---------- | -------- |
| `students/` (yardstick)                   | 148 ms     | 202 ms     | 10 kB    |
| `lessons/` (yardstick)                    | 164 ms     | 202 ms     | 13 kB    |
| `finances/export/`                        | 109 ms     | 149 ms     | 12 kB    |
| `lessons/<uuid>/documentation/export/`    | 123 ms     | 179 ms     | 2 kB     |
| `authority-reports/participants/`         | 70 ms      | 82 ms      | 13 kB    |
| `authority-reports/annual/?year=2026`     | 61 ms      | 73 ms      | 0.5 kB   |
| `documents/bulk-export/?onlyClosed=false` | **763 ms** | **970 ms** | 56 kB    |

Three of the four are **faster** than the lists they sit next to, so they keep
the global ceiling and nothing else, for the same reason the analytics endpoints
did in August. The CSV of a whole ledger costs less than a page of students
because it selects narrow rows and never paginates; the authority reports
aggregate, so a year of courses collapses into half a kilobyte.

**The bulk document export is the exception and now carries
`document_bulk_export` (30/hour).** At roughly a second per call, the global
300/min would let one account order about five minutes of server work per minute
of clock, and the office runs this a few times a day, not a few hundred.

**The download behind it carries `document_bulk_download` (12/hour).** It
answers the same selection with its documents, capped at 10 courses
(`MAX_COURSES_PER_DOWNLOAD`), and the web prints every one of them in headless
Chromium, about 45 s a request. Its own bucket means an office that spent the
download budget can still preview, and the other way round; twelve an hour still
hands over a hundred courses.

**A warning worth more than the numbers.** Measured with its defaults, that same
export looked like 111 ms. Its default is `onlyClosed=true` and the seeded school
has two closed courses out of 107, so the first pass measured 2 rows and would
have concluded that no budget was needed. The honest figure came from asking for
what the endpoint is actually for. **Measure the heaviest case an ordinary user
can ask for, not the default query**, and check the response size: a fast
endpoint returning half a kilobyte on a full year of data is aggregating, while a
fast one returning almost nothing is probably answering about nothing.

Mechanics, once a measurement justifies it:

1. Add the rate to `DEFAULT_THROTTLE_RATES` with a comment saying what it defends.
2. On the view, set `throttle_classes` (`UserScopedRateThrottle` or
   `SchoolUserScopedRateThrottle` from `apps/common/throttling.py`) and
   `throttle_scope`.
3. Remember that setting `throttle_classes` **replaces** the defaults, so include
   the global class too if the burst ceiling should still apply.
4. Add a test that patches `SimpleRateThrottle.THROTTLE_RATES` down to `1/min`.
   `@override_settings` does not reliably reach it: DRF resolves that class
   attribute at import time. See `tests/common/test_user_burst_rate_limit.py`.
