# Rate limiting

What the limits defend, what they cannot defend, and the one measurement that
decides where the next change goes. Rates live in
`apps/backend/config/settings.py`, `DEFAULT_THROTTLE_RATES`, each with its reason
in a comment next to it; this file holds only what does not fit there.

## Four jobs, one implementation

A rate limit is not one safeguard. It is four, and they want different shapes:

| Job | Shape | Where it lives here |
|---|---|---|
| Stop credential stuffing and brute force | very tight, per action **and** per account | `login`, `login_email`, `password_reset*`, `email_verify*`, `oauth` |
| Stop the catalogue being scraped | generous per source address, sized for a whole site | `public_discovery`, `funnel_beacon` |
| Stop a resource being exhausted | per user, per expensive operation | `document_upload`, `*_avatar_*`, `*_cover_*`, `*_logo_*`, `guest_exam_*` |
| Stop a runaway client | per minute, high enough that a person never sees it | `user` |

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
3. **Application.** The only layer that knows *who* is asking and *what for*.

Put in the application only the limits that need that knowledge: a login attempt,
an upload, an invitation, an export. Anything that is pure request counting is
cheaper and more reliable one layer up. `NUM_PROXIES` has to be set correctly for
any of this to work, see the SEC-10 comment beside it, where trusting a
client-written `X-Forwarded-For` turned every anonymous limit into no limit.

## Telling the client, not just refusing it

DRF sets `Retry-After` on every throttled response (`rest_framework/views.py`, the
`exc.wait` branch), so the wait never has to be guessed next to the rate.

The web reads it in two places and both must stay:

- `apps/web/src/server/rate-limit.ts` turns a throttled **read** into a redirect
  to `/limit-zapytan`, which says in Polish how long to wait. It cannot be done in
  the route error boundary: Next strips a Server Component error's message in
  production and leaves only a digest, so by the time anything client-side runs,
  the status is gone.
- `apps/web/src/lib/api-errors.ts` turns a throttled **write** into a Polish
  sentence, because DRF's own text is `"Żądanie zostało zdławione. Expected
  available in 83109 seconds."` - half English, and counted in seconds.

There is a standard for going further:
[`draft-ietf-httpapi-ratelimit-headers`](https://datatracker.ietf.org/doc/html/draft-ietf-httpapi-ratelimit-headers)
defines `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` and
`RateLimit-Policy`, so a client can slow down *before* being refused instead of
discovering the wall by hitting it. Not implemented here; worth it when a public
API gets external consumers.

## Adding a scope

Do it when a measurement says an endpoint is expensive, not when it sounds
expensive. On 2026-08-07 the analytics endpoints were measured before getting
their own budget and did not need one: `analytics/` 88 ms, `training-funnel/`
74 ms, `receivables-aging/` 54 ms, against `students/` 236 ms and `lessons/`
180 ms on the same data. The reports were **faster** than the ordinary lists, so a
separate rate would have been configuration without a reason.

Mechanics, once a measurement justifies it:

1. Add the rate to `DEFAULT_THROTTLE_RATES` with a comment saying what it defends.
2. On the view, set `throttle_classes` (`UserScopedRateThrottle` or
   `SchoolUserScopedRateThrottle` from `apps/common/throttling.py`) and
   `throttle_scope`.
3. Remember that setting `throttle_classes` **replaces** the defaults, so include
   the global class too if the burst ceiling should still apply.
4. Add a test that patches `SimpleRateThrottle.THROTTLE_RATES` down to `1/min`.
   `@override_settings` does not reliably reach it: DRF resolves that class
   attribute at import time. See `tests/schools/test_document_upload_rate_limit.py`
   and `tests/common/test_user_burst_rate_limit.py`.
