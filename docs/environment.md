# Environment configuration

Backend configuration is loaded from environment variables. Local development uses a root `.env` file through `docker-compose.yml` and `django-environ`.

Start from the committed example file:

```powershell
cp .env.example .env
```

The `.env` file is ignored by Git and must contain only local or deployment-specific values. Keep `.env.example` safe to commit: use development defaults and placeholders, never real secrets.

## Django

| Variable | Default in settings | Purpose |
| --- | --- | --- |
| `DJANGO_SECRET_KEY` | `unsafe-dev-key-change-me` | Django signing secret. Override it in every non-local environment. |
| `DJANGO_DEBUG` | `False` | Enables Django debug mode. Use `True` only locally. |
| `DJANGO_ALLOWED_HOSTS` | `localhost,127.0.0.1` | Comma-separated host list accepted by Django. |
| `DJANGO_CORS_ALLOWED_ORIGINS` | `http://localhost:3000` | Comma-separated frontend origins allowed by CORS. |

## Database

The backend uses PostgreSQL. Docker Compose passes the same database variables to the `backend` and `db` services.

| Variable | Local value | Purpose |
| --- | --- | --- |
| `POSTGRES_DB` | `drively` | Database name. |
| `POSTGRES_USER` | `drively` | Database user. |
| `POSTGRES_PASSWORD` | `drively` | Database password. Change it outside local development. |
| `POSTGRES_HOST` | `db` | Database hostname from the backend container. |
| `POSTGRES_PORT` | `5432` | Database port. |

## Frontend links and JWT

| Variable | Default in settings | Purpose |
| --- | --- | --- |
| `FRONTEND_APP_URL` | `http://localhost:3000` | Base URL used in e-mail links and frontend redirects. |
| `ACCESS_TOKEN_LIFETIME_MINUTES` | `15` | JWT access token lifetime. |
| `REFRESH_TOKEN_LIFETIME_DAYS` | `7` | JWT refresh token lifetime. |

## OAuth social login

Google and Facebook login use backend-owned OAuth redirect flows. Secrets must stay only in backend environment variables, and production redirect URIs should use HTTPS domains owned by the project. Register the backend callback URLs in the Google Cloud Console and Meta for Developers, for example:

```text
http://localhost:8000/api/v1/auth/oauth/google/callback/
http://localhost:8000/api/v1/auth/oauth/facebook/callback/
```

| Variable | Default in settings | Purpose |
| --- | --- | --- |
| `OAUTH_HTTP_TIMEOUT_SECONDS` | `8` | Timeout for provider token/profile HTTP calls. |
| `OAUTH_STATE_MAX_AGE_SECONDS` | `300` | Lifetime of the signed CSRF state cookie used during provider redirects. |
| `SOCIAL_AUTH_TOKEN_LIFETIME_MINUTES` | `10` | Lifetime of one-time frontend exchange tokens after provider callback. |
| `GOOGLE_OAUTH_CLIENT_ID` | empty | Google OAuth web client ID. |
| `GOOGLE_OAUTH_CLIENT_SECRET` | empty | Google OAuth web client secret. |
| `GOOGLE_OAUTH_REDIRECT_URI` | empty | Optional explicit Google callback URI. When empty, the backend builds it from the current request. |
| `FACEBOOK_OAUTH_CLIENT_ID` | empty | Meta/Facebook app ID. |
| `FACEBOOK_OAUTH_CLIENT_SECRET` | empty | Meta/Facebook app secret. |
| `FACEBOOK_OAUTH_REDIRECT_URI` | empty | Optional explicit Facebook callback URI. When empty, the backend builds it from the current request. |
| `FACEBOOK_GRAPH_API_VERSION` | `v25.0` | Graph API version used for Facebook OAuth and profile requests. |

## E-mail

Local development defaults to Django's console e-mail backend.

| Variable | Default in settings | Purpose |
| --- | --- | --- |
| `DEFAULT_FROM_EMAIL` | `no-reply@drively.local` | Sender address for application e-mails. |
| `EMAIL_BACKEND` | `django.core.mail.backends.console.EmailBackend` | Django e-mail backend. |
| `EMAIL_HOST` | empty | SMTP hostname. |
| `EMAIL_PORT` | `587` | SMTP port. |
| `EMAIL_HOST_USER` | empty | SMTP username. |
| `EMAIL_HOST_PASSWORD` | empty | SMTP password. |
| `EMAIL_USE_TLS` | `True` | Enables STARTTLS. |
| `EMAIL_USE_SSL` | `False` | Enables SMTP over SSL. Do not enable both SSL and TLS. |
| `EMAIL_TIMEOUT` | `10` | SMTP timeout in seconds. |
| `EMAIL_DEBUG_LINKS` | `False` | Adds generated verification/reset links to API responses for local development and tests. Keep it disabled in production. |

## Theory media storage

Theory question imports can store media URLs directly or upload media through Django storage.

| Variable | Default in settings | Purpose |
| --- | --- | --- |
| `THEORY_MEDIA_BASE_URL` | empty | Optional public base URL used when importing media references from the catalog. |
| `THEORY_MEDIA_STORAGE_BACKEND` | `local` | Use `local` for filesystem storage or `s3` for S3-compatible object storage. |
| `THEORY_MEDIA_STORAGE_PREFIX` | `theory/questions` | Storage prefix for imported theory question media. |

When `THEORY_MEDIA_STORAGE_BACKEND=local`, media files are stored under Django `MEDIA_ROOT`.

## S3, Cloudflare R2 and MinIO

Set `THEORY_MEDIA_STORAGE_BACKEND=s3` to use `django-storages` with an S3-compatible backend. This mode requires `AWS_STORAGE_BUCKET_NAME`.

| Variable | Purpose |
| --- | --- |
| `AWS_ACCESS_KEY_ID` | Object storage access key. |
| `AWS_SECRET_ACCESS_KEY` | Object storage secret key. |
| `AWS_STORAGE_BUCKET_NAME` | Bucket name. Required for S3 mode. |
| `AWS_S3_REGION_NAME` | Region name. For Cloudflare R2 this is often `auto`. |
| `AWS_S3_ENDPOINT_URL` | Custom endpoint for R2 or MinIO, for example `http://minio:9000`. |
| `AWS_S3_CUSTOM_DOMAIN` | Public CDN/custom domain used to build media URLs. |
| `AWS_QUERYSTRING_AUTH` | Whether generated URLs should include signed query parameters. Use `False` for public CDN media. |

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

## Environment file rules

- Commit `.env.example` only.
- Do not commit `.env` or deployment-specific files such as `.env.production`.
- Keep local values close to Docker Compose defaults so first run stays predictable.
- Keep production secrets in the deployment platform secret manager, not in Git.
