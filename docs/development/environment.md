# Environment configuration

Backend configuration is loaded from environment variables. Local development uses `apps/backend/.env` through `docker-compose.yml` and `django-environ`. That is the only env file the backend reads (`config/settings.py` loads `BASE_DIR / ".env"`); there is no root `.env`.

Start from the committed example file:

```powershell
cp apps/backend/.env.example apps/backend/.env
```

The `.env` file is ignored by Git and must contain only local or deployment-specific values. Keep `.env.example` safe to commit: use development defaults and placeholders, never real secrets.

## Django

| Variable                           | Default in settings                           | Purpose                                                                                                                                                                                                                                                                                                                         |
| ---------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DJANGO_SECRET_KEY`                | `unsafe-dev-key-change-me`                    | Django signing secret. Override it in every non-local environment.                                                                                                                                                                                                                                                              |
| `DJANGO_DEBUG`                     | `False`                                       | Enables Django debug mode. Use `True` only locally.                                                                                                                                                                                                                                                                             |
| `DJANGO_ALLOWED_HOSTS`             | `localhost,127.0.0.1`                         | Comma-separated host list accepted by Django.                                                                                                                                                                                                                                                                                   |
| `DJANGO_CORS_ALLOWED_ORIGINS`      | `http://localhost:3001`                       | Comma-separated frontend origins allowed by CORS.                                                                                                                                                                                                                                                                               |
| `DJANGO_NUM_PROXIES`               | `0`                                           | How many proxies in front append a trusted address to `X-Forwarded-For`. `0` counts rate limits per socket address and ignores the header, which is the only safe default: with the header trusted by accident, rotating it makes every anonymous limit unreachable. Raise it to the real number of trusted hops, never higher. |
| `DJANGO_CACHE_URL`                 | `filecache:///var/tmp/drively-cache`          | Any django-environ cache URL for the default cache (page fragments, cached reads). Rate-limit counters do not live here unless `DJANGO_THROTTLE_REDIS_URL` is empty.                                                                                                                                                            |
| `DJANGO_THROTTLE_REDIS_URL`        | empty                                         | Redis URL for the `throttle` cache alias, where the rate-limit counters live (`config/settings.py`, `docs/development/rate-limiting.md`). `docker-compose.yml` sets `redis://redis:6379/0`; empty falls back to the default cache and the atomicity guarantee drops to one process.                                             |
| `BACKEND_HOST_PATH`                | `.`                                           | Read by `docker-compose.yml`, not by Django: the checkout the `backend` and `scheduler` containers mount as `/app`. The worktree wrapper (`scripts/claude/backend-worktree-check.ps1`) points it at another checkout so the same compose file tests that tree.                                                                  |
| `DJANGO_THROTTLE_RATE_MULTIPLIER`  | `1`                                           | Multiplies the request count of every throttle rate, periods untouched (`config/throttle_scaling.py`). `docker-compose.yml` sets `100` for the local stack so a browser suite run several times a day never spends a production budget such as `guest_exam_create` 5/day (QA-16). Leave it at `1` everywhere else.              |
| `DJANGO_LOG_LEVEL`                 | `INFO`                                        | Level of the application loggers (`build_logging` in `config/settings.py`).                                                                                                                                                                                                                                                     |
| `DJANGO_SECURE_SSL_REDIRECT`       | `True`, read only with `DJANGO_DEBUG` off     | Redirects plain HTTP to HTTPS. `compose.prod.yml` sets it to `false`; **Production stack** below says when to turn it on.                                                                                                                                                                                                       |
| `DJANGO_SECURE_HSTS_SECONDS`       | `31536000`, read only with `DJANGO_DEBUG` off | `Strict-Transport-Security` max-age, sent with subdomains and preload. A browser keeps that promise for the whole period, so lower it only for a host that is not yet HTTPS everywhere.                                                                                                                                         |
| `DRIVELY_BUILD_ID`                 | empty                                         | Build identifier baked into the image (`compose.prod.yml` passes it as a build argument) and reported by `/healthz`, so two deployments can be told apart; empty says none was baked in.                                                                                                                                        |
| `SCHEDULER_HEARTBEAT_PATH`         | empty                                         | Where the scheduler leaves proof that it completed a pass; empty falls back to the module default. `compose.prod.yml` sets `/tmp/drively-scheduler-heartbeat`.                                                                                                                                                                  |
| `MOBILE_APP_SCHEME`                | the brand slug (`BRAND_SLUG`)                 | Custom URL scheme the Expo app registers, used for the app link sent beside the web link. Empty sends the web link alone, which a deployment without a published app wants.                                                                                                                                                     |
| `DRIVER_ZONE_EDITORIAL_INGEST_KEY` | empty                                         | Shared key the legal-sources automation presents to `POST /driver-zone/editorial/legal-updates/`, so publishing never runs on an account.                                                                                                                                                                                       |

## Database

The backend uses PostgreSQL. Docker Compose passes the same database variables to the `backend` and `db` services.

| Variable            | Local value | Purpose                                                 |
| ------------------- | ----------- | ------------------------------------------------------- |
| `POSTGRES_DB`       | `drively`   | Database name.                                          |
| `POSTGRES_USER`     | `drively`   | Database user.                                          |
| `POSTGRES_PASSWORD` | `drively`   | Database password. Change it outside local development. |
| `POSTGRES_HOST`     | `db`        | Database hostname from the backend container.           |
| `POSTGRES_PORT`     | `5432`      | Database port.                                          |

## Frontend links and JWT

| Variable                        | Default in settings     | Purpose                                               |
| ------------------------------- | ----------------------- | ----------------------------------------------------- |
| `FRONTEND_APP_URL`              | `http://localhost:3001` | Base URL used in e-mail links and frontend redirects. |
| `ACCESS_TOKEN_LIFETIME_MINUTES` | `15`                    | JWT access token lifetime.                            |
| `REFRESH_TOKEN_LIFETIME_DAYS`   | `7`                     | JWT refresh token lifetime.                           |

## OAuth social login

Google and Facebook login use backend-owned OAuth redirect flows. Secrets must stay only in backend environment variables, and production redirect URIs should use HTTPS domains owned by the project. Register the backend callback URLs in the Google Cloud Console and Meta for Developers, for example:

```text
http://localhost:8000/api/v1/auth/oauth/google/callback/
http://localhost:8000/api/v1/auth/oauth/facebook/callback/
```

| Variable                             | Default in settings | Purpose                                                                                              |
| ------------------------------------ | ------------------- | ---------------------------------------------------------------------------------------------------- |
| `OAUTH_HTTP_TIMEOUT_SECONDS`         | `8`                 | Timeout for provider token/profile HTTP calls.                                                       |
| `OAUTH_STATE_MAX_AGE_SECONDS`        | `300`               | Lifetime of the signed CSRF state cookie used during provider redirects.                             |
| `SOCIAL_AUTH_TOKEN_LIFETIME_MINUTES` | `10`                | Lifetime of one-time frontend exchange tokens after provider callback.                               |
| `GOOGLE_OAUTH_CLIENT_ID`             | empty               | Google OAuth web client ID.                                                                          |
| `GOOGLE_OAUTH_CLIENT_SECRET`         | empty               | Google OAuth web client secret.                                                                      |
| `GOOGLE_OAUTH_REDIRECT_URI`          | empty               | Optional explicit Google callback URI. When empty, the backend builds it from the current request.   |
| `FACEBOOK_OAUTH_CLIENT_ID`           | empty               | Meta/Facebook app ID.                                                                                |
| `FACEBOOK_OAUTH_CLIENT_SECRET`       | empty               | Meta/Facebook app secret.                                                                            |
| `FACEBOOK_OAUTH_REDIRECT_URI`        | empty               | Optional explicit Facebook callback URI. When empty, the backend builds it from the current request. |
| `FACEBOOK_GRAPH_API_VERSION`         | `v25.0`             | Graph API version used for Facebook OAuth and profile requests.                                      |

## E-mail

Local development defaults to Django's console e-mail backend.

| Variable                             | Default in settings                              | Purpose                                                                                                                                                                       |
| ------------------------------------ | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DEFAULT_FROM_EMAIL`                 | `no-reply@drively.local`                         | Sender address for application e-mails.                                                                                                                                       |
| `EMAIL_PROVIDER`                     | `smtp`                                           | Which road a message takes. `email-delivery.md` describes the roads; the settings reject a provider whose key is missing.                                                     |
| `EMAIL_BACKEND`                      | `django.core.mail.backends.console.EmailBackend` | Django e-mail backend.                                                                                                                                                        |
| `EMAIL_HOST`                         | empty                                            | SMTP hostname.                                                                                                                                                                |
| `EMAIL_PORT`                         | `587`                                            | SMTP port.                                                                                                                                                                    |
| `EMAIL_HOST_USER`                    | empty                                            | SMTP username.                                                                                                                                                                |
| `EMAIL_HOST_PASSWORD`                | empty                                            | SMTP password.                                                                                                                                                                |
| `EMAIL_USE_TLS`                      | `True`                                           | Enables STARTTLS.                                                                                                                                                             |
| `EMAIL_USE_SSL`                      | `False`                                          | Enables SMTP over SSL. Do not enable both SSL and TLS.                                                                                                                        |
| `EMAIL_TIMEOUT`                      | `10`                                             | SMTP timeout in seconds.                                                                                                                                                      |
| `EMAIL_DEBUG_LINKS`                  | `False`                                          | Adds generated verification/reset links to API responses for local development and tests. Keep it disabled in production.                                                     |
| `RESEND_API_KEY`                     | empty                                            | Resend key for `EMAIL_PROVIDER=resend`. No key means no sending, and the queue records why (`email-delivery.md`). Required by `compose.prod.yml`.                             |
| `RESEND_WEBHOOK_SECRET`              | empty                                            | Signing secret (`whsec_...`) of Resend's bounce and complaint webhook, verified in `apps/users/providers/resend.py`. Required by `compose.prod.yml`.                          |
| `NOTIFICATION_EMAIL_FROM`            | empty                                            | Sender of notification e-mails, so they can keep a different From address than account mail on the same verified domain. Empty falls back to `DEFAULT_FROM_EMAIL`.            |
| `NOTIFICATION_EMAIL_BLOCKED_DOMAINS` | the demo domain (`DEMO_EMAIL_DOMAIN`)            | Comma-separated domains nothing is sent to. Demo accounts live on a domain nobody reads, and bounces from it would burn the sending reputation before the first real message. |

## Payment operator

Which adapter takes the money is configuration, not an import. Adapters register
themselves in `apps/payments/providers/registry.py`; the checkout asks the
registry for the configured one.

| Variable                       | Default in settings | Purpose                                                                                                                                                                                 |
| ------------------------------ | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PAYMENTS_PROVIDER`            | `DEMO`              | Code of the operator that opens checkouts, `DEMO` or `PRZELEWY24`. `DEMO` decides the outcome locally from the requested scenario and is the only value a development stack should use. |
| `PAYMENTS_DEMO_WEBHOOK_SECRET` | empty               | Shared secret the demo operator signs its webhooks with. Empty means the demo webhook endpoint verifies nothing and refuses everything, which is the safe default.                      |
| `PAYMENTS_PUBLIC_BASE_URL`     | empty               | Public base URL an operator can reach this backend at, used to build the notification address. Empty locally on purpose: an operator told to call `localhost` retries into nothing.     |

A code with no registered adapter raises `ImproperlyConfigured` at checkout
instead of falling back to `DEMO`. The fallback is the expensive bug: a stack
misconfigured that way looks healthy, marks orders paid and moves no money.

### Przelewy24

| Variable                          | Default in settings | Purpose                                                                                                                                                                                                   |
| --------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PRZELEWY24_MERCHANT_ID`          | `0`                 | Merchant identifier from the operator's panel.                                                                                                                                                            |
| `PRZELEWY24_POS_ID`               | `0`                 | POS identifier, also the HTTP Basic username. Falls back to the merchant id when left at `0`, which is the usual single-POS setup.                                                                        |
| `PRZELEWY24_API_KEY`              | empty               | HTTP Basic password for the REST API.                                                                                                                                                                     |
| `PRZELEWY24_CRC`                  | empty               | Shared key every signature is built from. It never leaves the environment file and never appears in a request body.                                                                                       |
| `PRZELEWY24_SANDBOX`              | `True`              | Which host answers, `sandbox.przelewy24.pl` or `secure.przelewy24.pl`. Refused outside `DEBUG`: the sandbox moves no money, so a production stack pointed at it would report paid orders nobody paid for. |
| `PRZELEWY24_HTTP_TIMEOUT_SECONDS` | `10`                | Timeout for the register and verify calls.                                                                                                                                                                |

Two things about this integration are worth knowing before configuring it.

**A notification is not a receipt.** Przelewy24 posts to `urlStatus` to say a
payment happened, and the signature on that post proves who sent it, not that it
is true. The backend confirms every notification with `PUT /transaction/verify`
before any money is treated as received, and it verifies the amount held in our
own database rather than the one in the message.

**The notification address needs `PAYMENTS_PUBLIC_BASE_URL`.** Without it the
registration is sent with an empty `urlStatus` and the operator has nowhere to
report to, which is why the value is required in any environment that takes real
payments.

## User and school media

Profile avatars, school cover images and school logos use Django `default_storage`. Local development stores them under `MEDIA_ROOT` and serves them through `MEDIA_URL`; production can use the same public storage/CDN setup as other uploaded media. The image upload endpoints return public URLs generated by the configured storage backend.

The backend re-encodes uploaded JPG, PNG and WebP files to WebP with fixed dimensions: avatars and logos are `512x512`, school cover images are `1280x720`. Keep `MEDIA_URL` public and stable because the frontend stores only the returned URL.

## Theory media storage

Theory question imports can store media URLs directly or upload media through Django storage.

| Variable                        | Default in settings       | Purpose                                                                         |
| ------------------------------- | ------------------------- | ------------------------------------------------------------------------------- |
| `THEORY_MEDIA_BASE_URL`         | empty                     | Optional public base URL used when importing media references from the catalog. |
| `THEORY_MEDIA_STORAGE_BACKEND`  | `local`                   | Use `local` for filesystem storage or `s3` for S3-compatible object storage.    |
| `THEORY_MEDIA_STORAGE_PREFIX`   | `theory/questions`        | Storage prefix for imported theory question media.                              |
| `THEORY_GUEST_EXAM_COOKIE_NAME` | `<brand slug>_guest_exam` | Cookie that ties a guest's mock exam to the browser, kept for 90 days.          |

When `THEORY_MEDIA_STORAGE_BACKEND=local`, media files are stored under Django `MEDIA_ROOT`.

## S3, Cloudflare R2 and MinIO

Set `THEORY_MEDIA_STORAGE_BACKEND=s3` to use `django-storages` with an S3-compatible backend. This mode requires `AWS_STORAGE_BUCKET_NAME`.

| Variable                  | Purpose                                                                                          |
| ------------------------- | ------------------------------------------------------------------------------------------------ |
| `AWS_ACCESS_KEY_ID`       | Object storage access key.                                                                       |
| `AWS_SECRET_ACCESS_KEY`   | Object storage secret key.                                                                       |
| `AWS_STORAGE_BUCKET_NAME` | Bucket name. Required for S3 mode.                                                               |
| `AWS_S3_REGION_NAME`      | Region name. For Cloudflare R2 this is often `auto`.                                             |
| `AWS_S3_ENDPOINT_URL`     | Custom endpoint for R2 or MinIO, for example `http://minio:9000`.                                |
| `AWS_S3_CUSTOM_DOMAIN`    | Public CDN/custom domain used to build media URLs.                                               |
| `AWS_QUERYSTRING_AUTH`    | Whether generated URLs should include signed query parameters. Use `False` for public CDN media. |

Examples:

```env
# Local MinIO
THEORY_MEDIA_STORAGE_BACKEND=s3
AWS_STORAGE_BUCKET_NAME=drively-media
AWS_S3_ENDPOINT_URL=http://minio:9000
AWS_QUERYSTRING_AUTH=False
```

```env
# Cloudflare R2
THEORY_MEDIA_STORAGE_BACKEND=s3
AWS_STORAGE_BUCKET_NAME=drively-media
AWS_S3_REGION_NAME=auto
AWS_S3_ENDPOINT_URL=https://<account-id>.r2.cloudflarestorage.com
AWS_S3_CUSTOM_DOMAIN=cdn.example.com
AWS_QUERYSTRING_AUTH=False
```

## Web application (Next.js)

`apps/web` reads its backend endpoints from environment variables
(`apps/web/.env.local` locally; process env overrides both). None of them is
read from the backend `.env`.

| Variable                                         | Used by                                                                            | Purpose                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------------------------------------ | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `INTERNAL_API_URL`                               | server code (`src/server/env.ts`, `src/server/api.ts`, `src/proxy.ts`)             | Base URL the Next.js server uses for backend calls (SSR, server actions, token refresh).                                                                                                                                                                                                                                                                                                                                            |
| `BACKEND_TIMEOUT_MS`                             | server code (`src/server/env.ts`, read by `api`, `backendFetch` and `publicQuery`) | How long the Next.js server waits for a backend request, headers and body, before aborting it; a positive number of milliseconds, `30000` when unset or invalid. An aborted read reaches the route error boundary and an aborted mutation returns the generic form error. Keep it below gunicorn `--timeout 60` so the web answers first. The document download proxy streams through `api`, so a scan slower than this is cut off. |
| `PUBLIC_API_URL`                                 | server code (social login URLs, proxy fallback)                                    | Public backend base URL embedded into browser-facing redirects (OAuth). Social login buttons are disabled when unset.                                                                                                                                                                                                                                                                                                               |
| `NEXT_PUBLIC_API_URL`                            | client bundle (`src/lib/media-url.ts`, `next.config.ts` image `remotePatterns`)    | Public backend base URL used to resolve `/media/...` upload URLs (avatars, school covers) and to allow-list the host for `next/image`.                                                                                                                                                                                                                                                                                              |
| `NEXT_PUBLIC_PUBLIC_API_URL`                     | client bundle                                                                      | Fallback for `NEXT_PUBLIC_API_URL`.                                                                                                                                                                                                                                                                                                                                                                                                 |
| `INTERNAL_WEB_URL`                               | server code (`src/server/env.ts`, the course package route)                        | Where the server reaches its own print pages, with the reader's cookies, when it renders documents to PDF. Unset means `http://localhost:$PORT` (3001 without `PORT`), never the request's origin, because that comes from a `Host` header the caller writes. The image sets `http://127.0.0.1:3000`, so a changed `PORT` needs it changed too.                                                                                     |
| `CHROMIUM_EXECUTABLE_PATH`                       | server code (`src/server/env.ts`, the course package route)                        | The Chromium binary `playwright-core` launches to print those pages. Unset uses the browser Playwright installed, which is what a development machine has; the image sets its system Chromium.                                                                                                                                                                                                                                      |
| `NEXT_PUBLIC_APP_ORIGIN`                         | public pages (`src/lib/site-origin.ts`)                                            | Canonical origin of the public pages, used in canonical tags, the sitemap and JSON-LD. Unset falls back to the brand origin. Compiled in, so a change needs a rebuild.                                                                                                                                                                                                                                                              |
| `NEXT_PUBLIC_THEORY_MEDIA_IMAGE_REMOTE_PATTERNS` | `next.config.ts` image `remotePatterns`                                            | Comma-separated origins theory media images are served from, allow-listed for `next/image` the way `NEXT_PUBLIC_API_URL` is for uploads.                                                                                                                                                                                                                                                                                            |

Consequences of a missing `NEXT_PUBLIC_API_URL` in development: media URLs
stay relative (`/media/...`), the Next dev server has no route for them, and
every school cover / avatar 404s. On Windows the failed `next/image`
optimization of those 404 responses has crashed the dev server with
`STATUS_HEAP_CORRUPTION` (observed 2026-07-15 on Next 16.2.10), set the
variable before browser QA.

Note for local QA: Next 16 blocks image optimization from private IPs
(SSRF protection), so covers served from `127.0.0.1` return 400 from
`/_next/image` even with the variable set. Enabling
`images.dangerouslyAllowLocalIP` weakens a security control and is a human
decision, do not enable it in an autonomous session.

### Production build requirements

`pnpm nx build web` does **not** require a running backend, but the reason has
changed since it was first written here.

The original note (2026-07-15, Next 16.2.10) said the build never touches the
API because almost every route is dynamic (`ƒ`) and the static ones fetch
nothing. That stopped being true when the public driver-zone guides landed:
`/strefa-kierowcy/formalnosci` and its siblings prerender with `revalidate`
and do call the API. Building the container image on 2026-08-02 with
`INTERNAL_API_URL` pointing at a stopped backend failed the whole build on
`TypeError: fetch failed`.

What holds today is narrower and deliberate: with **no** `INTERNAL_API_URL`
configured, `publicQuery` answers "no data" and those pages prerender the copy
they own. A configured URL that does not answer still fails the build, because
then somebody did point the build at a backend and it was not there. The
container image sets nothing, so it builds without one.

## Frontend feature flags

`apps/web` reads module-visibility feature flags from `NEXT_PUBLIC_*`
variables so the browser bundle can resolve them; see
`src/lib/feature-flags` and `docs/development/architecture.md` for the
mechanism. Every flag defaults to disabled when unset: two modules are off by
the pilot scope (SCOPE-01, `PRODUCT.md` par.13) and Premium
stays deferred per `PRODUCT.md` par.9 (QA-DOCS-003), so each needs an explicit
opt-in rather than an explicit opt-out. Only `true`/`1`/`on` enables a module.

| Variable                          | Default          | Purpose                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| --------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_FEATURE_MARKETPLACE` | disabled (unset) | When on, brings back the public school catalogue (`/szkoly-jazdy`), the in-app search with the offer pages and the course checkout (`/wyszukiwarka`), the funnel beacon (`/api/funnel`) and the school's leads tab (`/szkoly/{szkoła}/operacje/zapytania`), which only the public search fills. Off, those routes answer 404 (`src/proxy.ts`) and leave the sitemap and every menu, and `trackFunnelEvent` sends nothing. Goes together with the backend `FEATURE_MARKETPLACE` below. |
| `NEXT_PUBLIC_FEATURE_DRIVER_ZONE` | disabled (unset) | When on, brings back Strefa kierowcy, public guides and signed-in hub alike (`/strefa-kierowcy`), together with the editorial queue (`/redakcja`). Off, the same 404 treatment as the marketplace.                                                                                                                                                                                                                                                                                    |
| `NEXT_PUBLIC_FEATURE_PREMIUM`     | disabled (unset) | When `true`/`1`/`on`, shows the Drively Premium purchase surfaces (cennik section + the "Zobacz Drively Premium" CTA). Unset or any other value hides them; backend catalog and checkout are unchanged either way.                                                                                                                                                                                                                                                                    |

## Backend feature flags

The backend has one, and it is the other half of a web flag rather than a
separate switch.

| Variable              | Default | Purpose                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| --------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FEATURE_MARKETPLACE` | `False` | When on, the anonymous discovery API answers (`/api/v1/schools/search/`, `/api/v1/schools/public/…` apart from `school-leads/`, the course offer and its `enroll/`) and a purchase can start: `POST /api/v1/payments/checkout-sessions/`, `/api/v1/payments/promotion-codes/preview/` and `/api/v1/payments/promotion-codes/redeem/`. Off, those answer 404 with the code `feature_disabled` before authentication or throttling (`apps/common/feature_flags.py`). What was already bought stays readable: the checkout list and detail, complaints, promotion redemptions and the payment admin panels. |
| `FEATURE_DRIVER_ZONE` | `False` | The backend side of `NEXT_PUBLIC_FEATURE_DRIVER_ZONE`. Today only `seed_demo_data` reads it: off, the demo accounts get no notification whose link leads into `/strefa-kierowcy`, which the web answers with 404.                                                                                                                                                                                                                                                                                                                                                                                        |

**Set it together with `NEXT_PUBLIC_FEATURE_MARKETPLACE`.** The two guard the
same product surface from two sides, and only one of them being on is the state
the pair exists to prevent: with the web flag off and the backend flag on, the
pages answer 404 while the API behind them still lists every school's offers to
anyone who reads a network tab, which is the public matchmaking the pilot
dropped for a regulatory reason (SCOPE-01 and SCOPE-03,
`PRODUCT.md` par.13). With the web flag on and the backend flag
off, the catalogue renders empty and blames the network.

The local Compose stack sets it on (`apps/backend/docker-compose.yml`) because
the browser suite has a lane that rebuilds the web with the marketplace on
(`scripts/claude/web-e2e.mjs --marketplace`) and needs a backend that still
answers. Production defaults to off.

The routes the pilot keeps anonymous are not behind it: `/api/v1/schools/public/school-leads/`
feeds the page for schools, which is how the pilot sells.

## Environment file rules

- Commit `.env.example` only.
- Do not commit `.env` or deployment-specific files such as `.env.production`.
- Keep local values close to Docker Compose defaults so first run stays predictable.
- Keep production secrets in the deployment platform secret manager, not in Git.

## Backend container image

One `Dockerfile` serves both lanes, because two would drift (`L26-RUN-01`).

Its default command is the production one: `gunicorn config.wsgi:application`
on port 8000 with three workers. Development does not get a second image, it
overrides `command:` in `docker-compose.yml`, which is what Compose is for.

| Concern                                | Where it is decided                                     |
| -------------------------------------- | ------------------------------------------------------- |
| Worker count, timeouts, access logging | `GUNICORN_CMD_ARGS` in the environment, no rebuild      |
| Secret key, hosts, database, mail      | Environment variables at run time                       |
| Static files                           | Collected into `/app/staticfiles` during the build      |
| Hosting provider                       | Nowhere: the image names none (decision C3, 2026-08-01) |

`collectstatic` runs in the build with `DJANGO_DEBUG=true` set for that single
command. The settings module refuses to import in a non-DEBUG environment until
a real secret key and a real mail backend are configured, and those guards are
worth keeping: they stop a deployment that would silently drop password-reset
messages. A build has no deployment configuration, and feeding it placeholder
secrets to satisfy each guard would be a lie that grows by a line every time a
guard is added. Collecting static files reads neither the key nor the mail
backend.

**The image does not serve `/static/`.** With `DEBUG` off Django refuses to, on
purpose, so that path answers 404 until something in front of it serves
`/app/staticfiles`. The JSON API and the admin's HTML work without it; the
admin's stylesheet does not. Serving that directory belongs to the production
Compose file (`L26-RUN-01`, slice 3/3).

## Web container image

`apps/web/Dockerfile` builds the Next.js server from `output: standalone`
(`L26-RUN-01`). It is built **from the repository root**, not from `apps/web`:

```bash
podman build -f apps/web/Dockerfile -t drively-web .
```

The context has to be the root because a pnpm workspace resolves its lockfile
there, and a build that cannot see `pnpm-lock.yaml` installs whatever is newest
rather than what was tested. The root `.dockerignore` keeps `.env` files,
`node_modules` and build output out of that context.

Three stages. Manifests are installed before sources are copied, so a code
change reuses the install layer. The runtime stage carries neither pnpm nor the
workspace: `output: standalone` traces the files the server actually touches,
and the image ships a server plus its dependencies. It runs as the unprivileged
`nextjs` user.

`outputFileTracingRoot` is set to the workspace root in `next.config.ts`. Left
to guess, Next traces from `apps/web` and the standalone bundle comes out
without the hoisted `node_modules`, which fails at the first request instead of
at build time.

| Variable                                                                                                   | When it is read                                                         |
| ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_PUBLIC_API_URL`                                                        | Build time, as `--build-arg`: they are compiled into the browser bundle |
| `INTERNAL_API_URL`, `PUBLIC_API_URL`, `BACKEND_TIMEOUT_MS`, `INTERNAL_WEB_URL`, `CHROMIUM_EXECUTABLE_PATH` | Run time, as environment variables; the image sets the last two         |
| `PORT`, `HOSTNAME`                                                                                         | Run time; the image defaults to `3000` on `0.0.0.0`                     |

The build arguments default to empty on purpose. An image built without them
serves media from relative paths, which is wrong but visible; an image built
with somebody's staging host baked in is wrong and invisible.

### The browser in the image

The course package download prints the panel's own pages to PDF, so the runtime
stage installs Alpine's `chromium` and `font-dejavu` and points
`CHROMIUM_EXECUTABLE_PATH` at it. Measured on 2026-09-21: the image is
**1.35 GB**, and the browser layer is **804 MB** of it. Chromium itself is 305 MB;
the rest is what it pulls in, chiefly `llvm22-libs` (182 MB, through `mesa`),
`mesa`, `icu-data-full` and the video codecs. Without that layer the image
would be about 550 MB, most of it the server bundle.

The tracer does not see the `browsers.json` that `playwright-core` loads
through a computed path, so `next.config.ts` includes it for the download route
explicitly. An image that skips it builds and serves pages normally, then fails
the first download.

### What an image built without a backend prerenders

Public pages with `export const revalidate` are rendered during the build, and a
build with no API renders them **with no API data**. `/szkoly-jazdy` is the one
that hurts: it is the city picker, it server-renders `getPublicCities()`, and
with an empty list it renders the words **"Brak szkół w bazie"**. Verified on
2026-08-02: the container answers 200 with `x-nextjs-cache: HIT` and that
sentence, while the same container asks the backend and gets two cities. It
keeps saying it until the first background revalidation, an hour later.

That is a deployment decision rather than an image defect, but it is not a small
one: the marketplace's public entry point tells its first visitors after every
deploy that there are no driving schools. Whoever runs the image can request
that path once after start, which replaces the page on the next request.

**`INTERNAL_API_URL` is a build argument for the cases where an empty page is
not acceptable.** It defaults to empty, so a release build is unchanged. Point it
at a reachable backend and the public pages prerender with content:

```bash
podman build -f apps/web/Dockerfile \
  --build-arg INTERNAL_API_URL=http://host.containers.internal:8000 \
  -t drively-web .
```

The accessibility gate (`pnpm nx a11y web`, `L26-DOST-01`) needs exactly this: a
scan cannot check a table that has no rows, and an empty state passes for reasons
that say nothing about the populated page.

## Production stack

`compose.prod.yml` at the repository root runs the backend, its scheduler, the
web server and a database (`L26-RUN-01`):

```bash
podman compose -f compose.prod.yml build
podman compose -f compose.prod.yml up -d
```

What makes it the production stack is what it does not do. No host directory is
mounted over the code, so what runs is what was built. Postgres publishes no
port, so the only way in is a service on the same network. Neither application
service overrides its image command, so the backend runs gunicorn and the web
runs the traced standalone server. It names no hosting provider (decision C3).

The development stack stays at `apps/backend/docker-compose.yml`. The two use
different project names and can run side by side.

Uploaded files (school logos, avatars, covers, theory media when the S3 backend
is off) live on `media_data`, one named volume shared by `backend` and
`scheduler`. Both containers have to mount the same volume, not merely the same
path, or each would work inside its own writable layer (`QA-OPS-001`).

Course document scans are not stored at all, so there is no private volume any
more. A stack upgraded from an older revision can drop the leftover
`private_media_data` volume once nothing mounts it.
Rebuilding the images does not touch either volume.

### Published ports and HTTPS

| Variable               | Default | Purpose                                   |
| ---------------------- | ------- | ----------------------------------------- |
| `BACKEND_PUBLISH_PORT` | `8000`  | Host port the backend is published on.    |
| `WEB_PUBLISH_PORT`     | `3000`  | Host port the web server is published on. |

`DJANGO_SECURE_SSL_REDIRECT` is `false` here, because the file does not know
what sits in front of it. Set it to `true` once the stack runs behind a proxy
that terminates TLS and sends `X-Forwarded-Proto`, together with
`DJANGO_NUM_PROXIES` as the comment in the file says, or every request
redirects to itself. A deployment that redirects to HTTPS at its edge can leave
it off. HSTS (`DJANGO_SECURE_HSTS_SECONDS`) is sent outside debug either way.

### Variables it refuses to start without

Compose marks these required rather than defaulting them, and says which one is
missing: `DJANGO_SECRET_KEY`, `DJANGO_ALLOWED_HOSTS`,
`DJANGO_CORS_ALLOWED_ORIGINS`, `FRONTEND_APP_URL`, `POSTGRES_PASSWORD`,
`RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET` and `PUBLIC_API_URL`. A stack that
boots with a publicly known signing key is worse than one that refuses to boot.

`RESEND_API_KEY` is on that list because the settings reject `EMAIL_PROVIDER=resend`
with no key: account verification and password reset share that channel, so a
channel that cannot send is a product that cannot register anyone. It used to be
defaulted to empty here, which made this file unable to start at all.
`RESEND_WEBHOOK_SECRET` is there for the same reason: the settings refuse the
Resend provider without it, because no bounce or complaint could be attributed
and a suppressed address would never be recorded (`config/startup_checks.py`).

`scripts/claude/validate-env-docs.mjs` holds this list to the `:?` entries of
`compose.prod.yml`, and fails when a variable read by `config/settings.py`,
`compose.prod.yml` or the web app has no table row in this file.

`PUBLIC_API_URL` is also a **build** argument for the web image, because
`NEXT_PUBLIC_*` values are compiled into the browser bundle. Changing it needs a
rebuild, not a restart.

### First run against an empty database

```bash
podman compose -f compose.prod.yml exec backend python manage.py migrate
podman compose -f compose.prod.yml exec backend python manage.py import_sample_theory_questions
podman compose -f compose.prod.yml exec backend python manage.py seed_demo_data
```

The import is a step, not a footnote. `seed_demo_data` builds demo exam attempts
from the questions in the database, so with none it has nothing to build them
from and **refuses to start**, naming the two commands that fill it. It used to write schools and offers first and fail
afterwards, which left a database that looked seeded and had no account to log
in as.

The repository ships 64 questions of its own, enough for two full mock exams. The
official XLSX is not included, because it is the ministry's content; a copy you
download yourself goes in with `import_theory_questions`. See
[`theory-question-import.md`](theory-question-import.md) for where it comes from,
how question media is synced, and why the WMV videos have to be converted before
a browser can play them.

### Two things this file deliberately does not solve

**Django admin styling.** The backend image collects static files but serves
none: with `DEBUG` off Django refuses to, so `/static/...` answers 404. Serving
`/app/staticfiles` belongs to whatever proxy the hosting brings, and the project
was never deployed (`docs/ograniczenia.md`). Nothing in the product depends on it, the
JSON API, the admin's HTML and every user-facing page work without it.

**The first hour after a fresh build.** Public pages with `revalidate`
prerender during the build, and the image is built without an API, so
`/szkoly-jazdy` starts out saying "Brak szkół w bazie" and keeps saying it for
the whole window.

Requesting the path does **not** shorten that, which was worth measuring rather
than assuming: eight requests over sixteen seconds all answered
`x-nextjs-cache: HIT` with the same empty page, because `stale-while-revalidate`
only refreshes once `revalidate` has expired. Fixing it needs one of three
things, and all three are decisions this file cannot make: build with a
reachable backend (`INTERNAL_API_URL` is a build argument for exactly that,
see above), shorten `revalidate` on that page, or add a route that calls
`revalidatePath` after a deploy.

### Health checks and startup order

`GET /healthz` (`L26-RUN-02`) answers `200` with the build identifier and the
result of `SELECT 1`, or `503` when the database cannot be reached. It takes no
authentication, carries no personal data, and lives outside `/api/` on purpose:
`RowLevelSecurityMiddleware` enters the restricted tenant role only for that
prefix, and a health check must not.

```json
{ "status": "ok", "build": "2026-08-04-abc1234", "database": "ok" }
```

`build` is `DRIVELY_BUILD_ID`, baked in as a **build** argument rather than a
runtime one: the answer has to describe the image, and an image that can be told
a different version at start is an image that can lie about itself. Empty means
nobody baked one in, and the endpoint reports it as empty rather than inventing
a value.

The backend healthcheck calls that endpoint, so the web service waits for a
backend that can actually answer rather than one that has merely opened a
socket. The scheduler has its own: the ticker marks a file after each completed
pass, and two intervals of silence (600 s at the default 300 s tick) turn the
container unhealthy. That guards the quiet failure - process alive, container
green, loop stopped - which otherwise shows up first as a checkout that never
expires. Measured on the running stack: an aged mark flips the container in
**93 seconds**.

### Logs and the correlation id

Every log record carries `correlation_id` (`L26-OBS-01`). It comes from the
caller's `X-Request-Id` when there is one and is generated when there is not,
and it goes back on the response, so a user reporting a failure can quote a
name that appears in the log.

```text
2026-08-04 01:43:51,536 WARNING drively.events correlation_id=dowod-obs-01 provider_event.signature_rejected provider=DEMO
```

The web forwards the same id on its server-side calls, so a click and the
backend work behind it share one name.

**Domain events are log lines, not a metrics client.** `drively.events` carries
countable names, `checkout.created`, `provider_event.processed`,
`provider_event.verified`, `provider_event.unconfirmed`,
`provider_event.signature_rejected`, because choosing a metrics backend is part
of the hosting decision that is still open (C3), and a stable event name is
countable by every pipeline that exists, including `grep`.

**No personal data, enforced rather than requested.** `log_event` refuses a
field named after a person (`email`, `phone`, `name`, `address`, `message`,
`token`…) and refuses any value that is not an identifier, a count, a status or
a flag. A dict is where PII hides, so a dict is not a value a log line may carry.

Alert routing on a real environment is slice 2/2 of that row and waits for the
hosting decision.

## Kiedy lokalne środowisko przestaje odpowiadać po merge'u

Backend deweloperski serwuje kod z katalogu roboczego przez wolumen, więc
zmergowana migracja działa na nim dopiero po jej uruchomieniu. Do tego czasu
**każde** żądanie dotykające zmienionej tabeli kończy się 500, także publiczne:
wyszukiwarka szkół i lista wpisów Strefy kierowcy dołączają tabelę użytkownika,
więc padają razem z logowaniem.

Objaw myli, bo wygląda jak awaria aplikacji, a jest brakiem jednej komendy.
Diagnoza zajmuje sekundę:

```bash
podman exec drively-backend-backend-1 python manage.py showmigrations users
```

Migracja z `[ ]` zamiast `[X]` jest odpowiedzią. Uruchomienie jej wymaga zgody
człowieka i jest niedostępne w sesji bez niego, więc sesja autonomiczna po takim
merge'u **nie zrobi już żadnego QA w przeglądarce**, ani na trasach za
logowaniem, ani na publicznych.
