import sys
from datetime import timedelta
from pathlib import Path

import environ
from django.core.exceptions import ImproperlyConfigured

from apps.common.brand import (
    BRAND_NAME,
    BRAND_SLUG,
    DEMO_EMAIL_DOMAIN,
    EVENTS_LOGGER,
    REQUEST_LOGGER,
)
from config.throttle_scaling import scale_throttle_rates

BASE_DIR = Path(__file__).resolve().parent.parent

env = environ.Env(
    DJANGO_DEBUG=(bool, False),
    DJANGO_NUM_PROXIES=(int, 0),
    DJANGO_THROTTLE_RATE_MULTIPLIER=(int, 1),
    DJANGO_ALLOWED_HOSTS=(list, ["localhost", "127.0.0.1"]),
    DJANGO_CORS_ALLOWED_ORIGINS=(list, ["http://localhost:3001"]),
    ACCESS_TOKEN_LIFETIME_MINUTES=(int, 15),
    REFRESH_TOKEN_LIFETIME_DAYS=(int, 7),
    FRONTEND_APP_URL=(str, "http://localhost:3001"),
    DEFAULT_FROM_EMAIL=(str, f"no-reply@{BRAND_SLUG}.local"),
    RESEND_API_KEY=(str, ""),
    RESEND_WEBHOOK_SECRET=(str, ""),
    NOTIFICATION_EMAIL_FROM=(str, ""),
    NOTIFICATION_EMAIL_BLOCKED_DOMAINS=(list, [DEMO_EMAIL_DOMAIN]),
    EMAIL_DEBUG_LINKS=(bool, False),
    EMAIL_PROVIDER=(str, "smtp"),
    EMAIL_HOST=(str, ""),
    EMAIL_PORT=(int, 587),
    EMAIL_HOST_USER=(str, ""),
    EMAIL_HOST_PASSWORD=(str, ""),
    EMAIL_USE_TLS=(bool, True),
    EMAIL_USE_SSL=(bool, False),
    EMAIL_TIMEOUT=(int, 10),
    # Off by default, like its counterpart in the web: an unset variable must
    # never put a public surface live by accident (SCOPE-03).
    FEATURE_MARKETPLACE=(bool, False),
    # The environment variable names keep the brand spelled out: they are set
    # in deployment configuration this repository does not own, so they change
    # in a rename sweep of their own rather than from `apps.common.brand`.
    DRIVELY_BUILD_ID=(str, ""),
    DJANGO_LOG_LEVEL=(str, "INFO"),
    SCHEDULER_HEARTBEAT_PATH=(str, ""),
    PAYMENTS_PROVIDER=(str, "DEMO"),
    PAYMENTS_DEMO_WEBHOOK_SECRET=(str, ""),
    PAYMENTS_PUBLIC_BASE_URL=(str, ""),
    PRZELEWY24_MERCHANT_ID=(int, 0),
    PRZELEWY24_POS_ID=(int, 0),
    PRZELEWY24_API_KEY=(str, ""),
    PRZELEWY24_CRC=(str, ""),
    PRZELEWY24_SANDBOX=(bool, True),
    PRZELEWY24_HTTP_TIMEOUT_SECONDS=(int, 10),
    OAUTH_HTTP_TIMEOUT_SECONDS=(int, 8),
    OAUTH_STATE_MAX_AGE_SECONDS=(int, 300),
    SOCIAL_AUTH_TOKEN_LIFETIME_MINUTES=(int, 10),
    GOOGLE_OAUTH_CLIENT_ID=(str, ""),
    GOOGLE_OAUTH_CLIENT_SECRET=(str, ""),
    GOOGLE_OAUTH_REDIRECT_URI=(str, ""),
    FACEBOOK_OAUTH_CLIENT_ID=(str, ""),
    FACEBOOK_OAUTH_CLIENT_SECRET=(str, ""),
    FACEBOOK_OAUTH_REDIRECT_URI=(str, ""),
    FACEBOOK_GRAPH_API_VERSION=(str, "v25.0"),
    THEORY_MEDIA_BASE_URL=(str, ""),
    THEORY_MEDIA_STORAGE_BACKEND=(str, "local"),
    THEORY_MEDIA_STORAGE_PREFIX=(str, "theory/questions"),
    THEORY_GUEST_EXAM_COOKIE_NAME=(str, f"{BRAND_SLUG}_guest_exam"),
    AWS_ACCESS_KEY_ID=(str, ""),
    AWS_SECRET_ACCESS_KEY=(str, ""),
    AWS_STORAGE_BUCKET_NAME=(str, ""),
    AWS_S3_REGION_NAME=(str, ""),
    AWS_S3_ENDPOINT_URL=(str, ""),
    AWS_S3_CUSTOM_DOMAIN=(str, ""),
    AWS_QUERYSTRING_AUTH=(bool, False),
    # L26-DZ-06: the key the editorial agent presents when it files a draft.
    # Empty by default, and empty means the intake is closed rather than open to
    # everyone - a blank shared secret must never be a valid one.
    DRIVER_ZONE_EDITORIAL_INGEST_KEY=(str, ""),
    # L26-MOB-A01: the app scheme the verification message can point at.
    MOBILE_APP_SCHEME=(str, BRAND_SLUG),
)

env_file = BASE_DIR / ".env"
if env_file.exists():
    environ.Env.read_env(env_file)


def optional_env_value(value: str) -> str | None:
    return value or None


SECRET_KEY = env("DJANGO_SECRET_KEY", default="unsafe-dev-key-change-me")
DEBUG = env("DJANGO_DEBUG")
ALLOWED_HOSTS = env("DJANGO_ALLOWED_HOSTS")

# A phone testing against this machine sends whatever LAN address it reached it
# on, and that address changes with the network. Pinning each one in
# DJANGO_ALLOWED_HOSTS made a new Wi-Fi mean a config edit and a 400 until
# someone worked out why. Under DEBUG the Host check earns nothing: the same
# server is already handing out tracebacks. It stays exact everywhere else, and
# a production run with DEBUG on is refused below over the secret key anyway.
if DEBUG:
    ALLOWED_HOSTS = ["*"]

_INSECURE_KEY = "unsafe-dev-key-change-me"
if not DEBUG and SECRET_KEY == _INSECURE_KEY:
    raise ImproperlyConfigured(
        "DJANGO_SECRET_KEY must be set in production. "
        "The default key is publicly known and must not be used outside local development."
    )

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "corsheaders",
    "rest_framework",
    "rest_framework_simplejwt.token_blacklist",
    "drf_spectacular",
    "apps.common",
    "apps.users",
    "apps.theory",
    "apps.licensing",
    "apps.payments",
    "apps.schools",
    "apps.driver_zone",
]

THEORY_MEDIA_STORAGE_BACKEND = env("THEORY_MEDIA_STORAGE_BACKEND").lower()
if THEORY_MEDIA_STORAGE_BACKEND == "s3":
    INSTALLED_APPS.append("storages")

MIDDLEWARE = [
    # First, so every later line of logging carries the id (L26-OBS-01).
    "apps.common.observability.CorrelationIdMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    # Last, so the restricted database role is held for the view and nothing else.
    "apps.common.db_scope.RowLevelSecurityMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"

# The database, its user and the named volume behind it keep the old
# spelling through a rename: changing a default here orphans the local volume
# holding the development database.
POSTGRES_DB = env("POSTGRES_DB", default="drively")
POSTGRES_USER = env("POSTGRES_USER", default="drively")
POSTGRES_PASSWORD = env("POSTGRES_PASSWORD", default="drively")
POSTGRES_HOST = env("POSTGRES_HOST", default="db")
POSTGRES_PORT = env("POSTGRES_PORT", default="5432")

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": POSTGRES_DB,
        "USER": POSTGRES_USER,
        "PASSWORD": POSTGRES_PASSWORD,
        "HOST": POSTGRES_HOST,
        "PORT": POSTGRES_PORT,
    }
}

# Rate limits are counted in the cache, so Django's per-process default would
# make a "10 per minute" login limit forty across four workers. A file cache is
# shared between the workers of one host without running a service.
# ponytail: one host, no atomic counters. A second host needs
# DJANGO_CACHE_URL=redis://... before it is added, not after.
CACHES = {
    "default": env.cache_url("DJANGO_CACHE_URL", default=f"filecache:///var/tmp/{BRAND_SLUG}-cache")
}
# A throttle key per address per scope adds up fast, and the default ceiling of
# 300 culls a third at random, forgiving whoever it evicts.
CACHES["default"].setdefault("OPTIONS", {}).setdefault("MAX_ENTRIES", 20_000)

# Throttle counters live apart from everything else cached, for two reasons: a
# limit is only a limit when the counter increments atomically, which needs
# Redis, and evicting a throttle key forgives whoever it belonged to, so these
# must not compete with page fragments that may disappear. Without the URL the
# alias falls back to the default cache and the guarantee drops to one process.
#
# Configured directly rather than through `env.cache_url`, which would map
# `redis://` onto a package we do not need. Django's own Redis backend keeps
# integers unpickled, so `incr` is a native `INCRBY`.
DJANGO_THROTTLE_REDIS_URL = env("DJANGO_THROTTLE_REDIS_URL", default="")
CACHES["throttle"] = (
    {
        "BACKEND": "django.core.cache.backends.redis.RedisCache",
        "LOCATION": DJANGO_THROTTLE_REDIS_URL,
        "KEY_PREFIX": "throttle",
    }
    if DJANGO_THROTTLE_REDIS_URL
    else CACHES["default"]
)

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {
        "NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",
        "OPTIONS": {"min_length": 10},
    },
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "pl-pl"
TIME_ZONE = "Europe/Warsaw"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
MEDIA_URL = "media/"
MEDIA_ROOT = BASE_DIR / "media"
# Files nobody may read without a permission check, kept outside MEDIA_ROOT so
# that no static handler and no misconfigured web server can serve them by path.
# Student document scans live here: the audit of 2026-08-07 downloaded a named
# student's medical certificate with no Authorization header and no session
# cookie, because the only thing serving files was Django's DEBUG static handler
# and the API handed out the path itself. Reachable now only through
# CourseDocumentAttachmentDownloadView, which resolves the membership first.
PRIVATE_MEDIA_ROOT = BASE_DIR / "private-media"
THEORY_MEDIA_BASE_URL = env("THEORY_MEDIA_BASE_URL")
THEORY_MEDIA_STORAGE_PREFIX = env("THEORY_MEDIA_STORAGE_PREFIX").strip("/")
THEORY_GUEST_EXAM_COOKIE_NAME = env("THEORY_GUEST_EXAM_COOKIE_NAME")
THEORY_GUEST_EXAM_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 90

# L26-DZ-06. The agent that watches the legal sources lives outside the product
# (owner's ruling E2, 2026-08-01), so it authenticates with a shared key rather
# than as a user: it has no account, and giving it one would put a publishing
# account in an automation's hands.
# Set this together with NEXT_PUBLIC_FEATURE_MARKETPLACE in the web. The two
# guard the same product surface from two sides, and only one of them being on
# is the state this flag exists to prevent.
FEATURE_MARKETPLACE = env("FEATURE_MARKETPLACE")

DRIVER_ZONE_EDITORIAL_INGEST_KEY = env("DRIVER_ZONE_EDITORIAL_INGEST_KEY")

# L26-MOB-A01. The custom scheme registered by the Expo app (apps/mobile/app.json).
# Set it empty to send the web link alone, which is what a deployment without a
# published app wants: a dead app link is worse than no line at all.
MOBILE_APP_SCHEME = env("MOBILE_APP_SCHEME")

STORAGES = {
    "default": {
        "BACKEND": "django.core.files.storage.FileSystemStorage",
    },
    "staticfiles": {
        "BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage",
    },
}

if THEORY_MEDIA_STORAGE_BACKEND == "s3":
    if not env("AWS_STORAGE_BUCKET_NAME"):
        raise ImproperlyConfigured(
            "AWS_STORAGE_BUCKET_NAME is required when THEORY_MEDIA_STORAGE_BACKEND=s3."
        )

    STORAGES["default"] = {
        "BACKEND": "storages.backends.s3.S3Storage",
        "OPTIONS": {
            "access_key": optional_env_value(env("AWS_ACCESS_KEY_ID")),
            "secret_key": optional_env_value(env("AWS_SECRET_ACCESS_KEY")),
            "bucket_name": env("AWS_STORAGE_BUCKET_NAME"),
            "region_name": optional_env_value(env("AWS_S3_REGION_NAME")),
            "endpoint_url": optional_env_value(env("AWS_S3_ENDPOINT_URL")),
            "custom_domain": optional_env_value(env("AWS_S3_CUSTOM_DOMAIN")),
            "querystring_auth": env("AWS_QUERYSTRING_AUTH"),
            "default_acl": None,
            "file_overwrite": True,
            "object_parameters": {
                "CacheControl": "public, max-age=31536000, immutable",
            },
        },
    }

FRONTEND_APP_URL = env("FRONTEND_APP_URL")
DEFAULT_FROM_EMAIL = env("DEFAULT_FROM_EMAIL")
# L26-KOM-02: no key means no sending, and the queue records why rather than
# failing. Setup lives in docs/development/email-delivery.md.
RESEND_API_KEY = env("RESEND_API_KEY")
# QA-MAIL-011: the shared secret (`whsec_...`) Resend signs its bounce/complaint
# webhook with. Verified in apps/users/providers/resend.py.
RESEND_WEBHOOK_SECRET = env("RESEND_WEBHOOK_SECRET")
NOTIFICATION_EMAIL_FROM = env("NOTIFICATION_EMAIL_FROM")
# Demo accounts live on a domain nobody reads; sending there would burn the
# sending reputation on bounces before the first real message goes out.
NOTIFICATION_EMAIL_BLOCKED_DOMAINS = env.list("NOTIFICATION_EMAIL_BLOCKED_DOMAINS")
# L26-KOM-06: one road out for every message, chosen here and nowhere else.
# `smtp` reaches whatever EMAIL_BACKEND points at, which is how every provider
# on the shortlist is reachable without a line of code; `resend` uses the REST
# adapter. Values mirror apps/users/services/email_delivery.py.
EMAIL_PROVIDER = env("EMAIL_PROVIDER")
EMAIL_BACKEND = env(
    "EMAIL_BACKEND",
    default="django.core.mail.backends.console.EmailBackend",
)
EMAIL_HOST = env("EMAIL_HOST")
EMAIL_PORT = env("EMAIL_PORT")
EMAIL_HOST_USER = env("EMAIL_HOST_USER")
EMAIL_HOST_PASSWORD = env("EMAIL_HOST_PASSWORD")
EMAIL_USE_TLS = env("EMAIL_USE_TLS")
EMAIL_USE_SSL = env("EMAIL_USE_SSL")
EMAIL_TIMEOUT = env("EMAIL_TIMEOUT")
EMAIL_DEBUG_LINKS = env("EMAIL_DEBUG_LINKS")

_KNOWN_EMAIL_PROVIDERS = ("smtp", "resend")
# Backends that accept every message and deliver none of them. Useful in
# development, indistinguishable from a working channel in production.
_SILENT_EMAIL_BACKENDS = (
    "django.core.mail.backends.console.EmailBackend",
    "django.core.mail.backends.dummy.EmailBackend",
    "django.core.mail.backends.locmem.EmailBackend",
    "django.core.mail.backends.filebased.EmailBackend",
)

if EMAIL_PROVIDER not in _KNOWN_EMAIL_PROVIDERS:
    # A typo used to fall through to a default, which is how a deployment ends
    # up sending nothing while every log line says it is fine.
    raise ImproperlyConfigured(
        f"EMAIL_PROVIDER is {EMAIL_PROVIDER!r}; expected one of {', '.join(_KNOWN_EMAIL_PROVIDERS)}."
    )

if not DEBUG:
    # Account mail (verification, password reset) and notifications share this
    # channel, so a channel that cannot send is a product that cannot register
    # anyone. Refuse to start rather than find out from a user.
    if EMAIL_PROVIDER == "smtp" and EMAIL_BACKEND in _SILENT_EMAIL_BACKENDS:
        raise ImproperlyConfigured(
            f"EMAIL_BACKEND is set to {EMAIL_BACKEND} in a non-DEBUG environment. "
            "Emails will be silently lost. Set EMAIL_BACKEND to a real mail backend, "
            "switch EMAIL_PROVIDER to a provider adapter, or set DJANGO_DEBUG=true "
            "for local development."
        )
    if (
        EMAIL_PROVIDER == "smtp"
        and EMAIL_BACKEND == "django.core.mail.backends.smtp.EmailBackend"
        and not EMAIL_HOST
    ):
        raise ImproperlyConfigured(
            "EMAIL_HOST is empty while EMAIL_PROVIDER=smtp. The configuration looks "
            "complete and sends nothing. Set EMAIL_HOST or pick another provider."
        )
    if EMAIL_PROVIDER == "resend" and not RESEND_API_KEY:
        raise ImproperlyConfigured(
            "RESEND_API_KEY is empty while EMAIL_PROVIDER=resend. Every message would "
            "be recorded as skipped and no account could be verified."
        )
    if EMAIL_PROVIDER == "resend" and not RESEND_WEBHOOK_SECRET:
        # QA-MAIL-011: production on Resend without a configured webhook secret
        # is back to the exact state the card describes, only quietly instead
        # of loudly - "delivered" means nothing and nothing ever hears about a
        # bounce or a complaint.
        raise ImproperlyConfigured(
            "RESEND_WEBHOOK_SECRET is empty while EMAIL_PROVIDER=resend. Bounces and "
            "complaints could never be attributed, and a suppressed address would "
            "never be recorded."
        )

if EMAIL_DEBUG_LINKS and not DEBUG:
    raise ImproperlyConfigured(
        "EMAIL_DEBUG_LINKS must not be enabled outside DEBUG mode, "
        "it exposes one-time account tokens (password reset, email verification) in API responses."
    )

# Which operator takes the money. An unregistered code is refused at checkout
# rather than silently falling back to the demo, because a stack that quietly
# demo-charges real orders looks healthy and collects nothing.
# Baked into the image at build time so /healthz can tell two deployments
# apart. Empty means nobody baked one in, and the endpoint says so rather than
# inventing a value (L26-RUN-02).
DRIVELY_BUILD_ID = env("DRIVELY_BUILD_ID")
# Where the ticker leaves proof that it completed a pass. Empty falls back to
# the module default, which is what every environment except a test uses.
SCHEDULER_HEARTBEAT_PATH = env("SCHEDULER_HEARTBEAT_PATH")

PAYMENTS_PROVIDER = env("PAYMENTS_PROVIDER")
PAYMENTS_DEMO_WEBHOOK_SECRET = env("PAYMENTS_DEMO_WEBHOOK_SECRET")
# The address an operator can actually reach us at. Empty locally on purpose:
# an operator told to call `localhost` retries into nothing, and a blank value
# fails at registration where somebody is watching.
PAYMENTS_PUBLIC_BASE_URL = env("PAYMENTS_PUBLIC_BASE_URL")

PRZELEWY24_MERCHANT_ID = env("PRZELEWY24_MERCHANT_ID")
PRZELEWY24_POS_ID = env("PRZELEWY24_POS_ID")
PRZELEWY24_API_KEY = env("PRZELEWY24_API_KEY")
PRZELEWY24_CRC = env("PRZELEWY24_CRC")
PRZELEWY24_SANDBOX = env("PRZELEWY24_SANDBOX")
PRZELEWY24_HTTP_TIMEOUT_SECONDS = env("PRZELEWY24_HTTP_TIMEOUT_SECONDS")

if PAYMENTS_PROVIDER.strip().upper() == "PRZELEWY24" and PRZELEWY24_SANDBOX and not DEBUG:
    raise ImproperlyConfigured(
        "PAYMENTS_PROVIDER=PRZELEWY24 with PRZELEWY24_SANDBOX enabled outside DEBUG, "
        "the sandbox takes no real money, so a production stack configured this way "
        "would report paid orders nobody paid for."
    )

OAUTH_HTTP_TIMEOUT_SECONDS = env("OAUTH_HTTP_TIMEOUT_SECONDS")
OAUTH_STATE_COOKIE_NAME = f"{BRAND_SLUG}_oauth_state"
OAUTH_STATE_MAX_AGE_SECONDS = env("OAUTH_STATE_MAX_AGE_SECONDS")
SOCIAL_AUTH_TOKEN_LIFETIME_MINUTES = env("SOCIAL_AUTH_TOKEN_LIFETIME_MINUTES")
GOOGLE_OAUTH_CLIENT_ID = env("GOOGLE_OAUTH_CLIENT_ID")
GOOGLE_OAUTH_CLIENT_SECRET = env("GOOGLE_OAUTH_CLIENT_SECRET")
GOOGLE_OAUTH_REDIRECT_URI = env("GOOGLE_OAUTH_REDIRECT_URI")
FACEBOOK_OAUTH_CLIENT_ID = env("FACEBOOK_OAUTH_CLIENT_ID")
FACEBOOK_OAUTH_CLIENT_SECRET = env("FACEBOOK_OAUTH_CLIENT_SECRET")
FACEBOOK_OAUTH_REDIRECT_URI = env("FACEBOOK_OAUTH_REDIRECT_URI")
FACEBOOK_GRAPH_API_VERSION = env("FACEBOOK_GRAPH_API_VERSION").strip().lstrip("v")

# Every record carries the correlation id of its request, so a log is
# searchable by one user's click rather than by timestamp. Plain text to stdout,
# because that is a container's log and no collector has been chosen; the format
# is machine-splittable, so one can arrive without this file changing.
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "filters": {
        "correlation_id": {
            "()": "apps.common.observability.CorrelationIdFilter",
        },
        "request_path": {
            "()": "apps.common.observability.RequestPathFilter",
        },
    },
    "formatters": {
        # One line of JSON per record (L26-OBS-02). A log a machine can read is
        # the difference between grepping a support report and finding it.
        "structured": {
            "()": "apps.common.observability.JsonFormatter",
        },
    },
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
            "filters": ["correlation_id"],
            "formatter": "structured",
        },
    },
    "root": {
        "handlers": ["console"],
        "level": env("DJANGO_LOG_LEVEL"),
    },
    "loggers": {
        # Django's request logger already reports 4xx and 5xx; it needed a format,
        # an id and the route in place of the typed path, which can carry a PESEL.
        # Left at WARNING so a 404 does not drown the events that matter.
        "django.request": {
            "handlers": ["console"],
            "filters": ["request_path"],
            "level": "WARNING",
            "propagate": False,
        },
        # One line per request: method, matched route, status, duration and the
        # correlation id. The route is the URL pattern, never the path, so the
        # line cannot carry what the caller typed.
        REQUEST_LOGGER: {
            "handlers": ["console"],
            "level": "INFO",
            "propagate": False,
        },
        # The domain events this row is about: checkout and provider webhooks.
        EVENTS_LOGGER: {
            "handlers": ["console"],
            "level": "INFO",
            "propagate": False,
        },
    },
}

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
AUTH_USER_MODEL = "users.User"

CORS_ALLOWED_ORIGINS = env("DJANGO_CORS_ALLOWED_ORIGINS")
CORS_ALLOW_CREDENTIALS = True

# --- Security hardening -----------------------------------------------------
# Defence-in-depth headers that are safe in every environment.
SESSION_COOKIE_HTTPONLY = True
SECURE_CONTENT_TYPE_NOSNIFF = True

# Transport/cookie hardening only makes sense behind HTTPS, so it is enabled
# outside local development. In production the app runs behind a TLS-terminating
# proxy, so Django must trust the forwarded-proto header to detect HTTPS and
# avoid a redirect loop. SSL redirect stays env-overridable for deployments that
# already redirect at the edge.
if not DEBUG:
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SECURE_SSL_REDIRECT = env("DJANGO_SECURE_SSL_REDIRECT", default=True)
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    SECURE_HSTS_SECONDS = env("DJANGO_SECURE_HSTS_SECONDS", default=31_536_000)
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True
    SECURE_HSTS_PRELOAD = True

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": ("apps.users.authentication.EmailVerifiedJWTAuthentication",),
    # Two answers, both required. The second one is L26-OPER-08: an account
    # owing an acceptance of the current terms reads nothing until it gives
    # one, and that is decided here rather than in a client layout.
    "DEFAULT_PERMISSION_CLASSES": (
        "rest_framework.permissions.IsAuthenticated",
        "apps.users.permissions.HasAcceptedCurrentLegalDocuments",
    ),
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    # One key for a sentence about the whole request, whether `validate()`
    # raised it or a service did; the handler folds the second into the first.
    "NON_FIELD_ERRORS_KEY": "nonFieldErrors",
    "EXCEPTION_HANDLER": "apps.common.exceptions.api_exception_handler",
    # Not DRF's own classes: theirs rewrite a list of timestamps and lose most
    # of a burst. See apps/common/throttling.py and docs/development/rate-limiting.md.
    "DEFAULT_THROTTLE_CLASSES": [
        "apps.common.throttling.AtomicAnonRateThrottle",
        "apps.common.throttling.AtomicUserRateThrottle",
    ],
    # SEC-10: with NUM_PROXIES unset, DRF identifies a client by the whole
    # X-Forwarded-For header, which the client writes. Rotating it turned every
    # anonymous limit into no limit at all - the audit of 2026-08-01 sent three
    # requests with three invented addresses and got three 200s past a bucket
    # that was already empty. The count is the number of proxies that append a
    # trusted address; 0 means "trust nothing but the socket", which is the only
    # safe default for a deployment target nobody has chosen yet.
    #
    # It decides two things at once, and they have to agree: which bucket a rate
    # limit counts into, and which address the sign-in journal records
    # (`apps/users/serializers/common.py`, `get_client_ip`).
    #
    # Pytest always gets 0, the same way the throttle multiplier is pinned
    # below. Two regression tests assert what an untrusted deployment does with
    # an invented header, and a compose value reaching them would turn both
    # green for the wrong reason.
    "NUM_PROXIES": 0 if "pytest" in sys.modules else env("DJANGO_NUM_PROXIES"),
    "DEFAULT_THROTTLE_RATES": {
        "anon": "100/day",
        # A burst ceiling, not a daily quota: what this bucket defends against is
        # a runaway client, which is a question about pace. Credential stuffing
        # and scraping are covered by the per-action scopes below. A panel view
        # spends 5 to 15 requests, so 300/min is roughly 40 page views a minute
        # and out of human reach, while a daily quota ran out before lunch.
        # See docs/development/rate-limiting.md.
        "user": "300/min",
        # Public catalogue reads carry their own budget. The rate is aggregate
        # per source address, and this is the one bucket where every visitor
        # still shares the web server's: these reads are cached for an hour
        # (`publicQuery`, `next: { revalidate }`), and an address on the request
        # would split that cache into one entry per reader. So it has to fit a
        # whole site's reading.
        "public_discovery": "1200/hour",
        # Funnel beacons write, reads do not, and a beacon storm must not be able
        # to close the catalogue - which is exactly what one shared bucket did.
        "funnel_beacon": "600/hour",
        # Shares the SSR problem above, so the per-address bucket is a volume
        # backstop only. What stops one person flooding the inbox is
        # support_report_email, keyed on the reporter's contact address.
        "support_report": "300/hour",
        "support_report_email": "3/hour",
        # L26-DZ-06: drafts filed by the source watcher. Generous for an agent
        # that reports a handful of legal changes a day, tight enough that a
        # loop cannot fill the moderation queue faster than a human empties it.
        "editorial_ingest": "60/hour",
        # SEC-02: per-user document upload cap (abuse / storage-exhaustion guard).
        "document_upload": "60/hour",
        # SEC-02: the same guard for the destructive counterpart (QA-WEB-030) - a
        # compromised or scripted account should not be able to sweep through
        # every attachment of every student faster than a person would notice.
        "document_delete": "60/hour",
        # QA-97: the bulk export builds the whole result in one request and
        # measured at p50 763 ms over a full roster, five times the student list
        # on the same data. Under the global 300/min one account could order
        # about five minutes of server work per minute of clock; the office runs
        # this a few times a day. See docs/development/rate-limiting.md.
        "document_bulk_export": "30/hour",
        # Auth endpoints use dedicated scopes so one of them cannot exhaust the
        # budget of the others, plus per-account (e-mail) limits on the actions
        # that are brute-forced or abused against a specific account.
        "login": "10/min",
        "login_email": "5/min",
        "register": "5/min",
        "token_refresh": "120/min",
        "password_reset": "5/min",
        "password_reset_email": "3/hour",
        "password_reset_confirm": "10/min",
        "password_reset_confirm_uid": "10/min",
        # PANEL-03: every send is a fresh sign-in link into somebody's account,
        # posted to their inbox by a member of staff. The global bucket would
        # let a compromised office account fire hundreds a minute, which is a
        # mail bomb at the learner and a burnt sender reputation for everyone.
        "school_student_invitation": "10/hour",
        "email_verify": "5/min",
        "email_verify_confirm": "10/min",
        "oauth": "30/min",
        # L26-OPER-04: the access request reads across every app, so it is
        # rate limited per account. Two a day covers asking again after losing
        # the first file.
        "account_data_export": "2/day",
        # One change per 12h punished the ordinary mistake this limit is not
        # aimed at: picking the wrong file. Five a day still bounds the churn.
        # There is no delete scope on purpose: removing an avatar creates no
        # file and costs no moderation, and the upload limit already bounds the
        # delete-then-upload cycle.
        "profile_avatar_upload": "5/24h",
        "school_cover_upload": "1/12h",
        "school_cover_delete": "3/12h",
        "school_logo_upload": "1/12h",
        "school_logo_delete": "3/12h",
        # SUPPLY-01: anonymous B2B interest form. Generous enough that a school
        # retrying after a typo never hits it, tight enough that the funnel
        # cannot be flooded from one address.
        "school_lead_create": "10/hour",
        # MKT-01: anonymous learner inquiry. Higher than the B2B form because
        # one person legitimately writes to several schools in one sitting -
        # that is the comparison the marketplace exists for.
        "student_lead_create": "20/hour",
        "guest_exam_create": "5/day",
        "guest_exam_answer": "160/hour",
        "guest_exam_read": "240/hour",
        "guest_exam_claim": "20/day",
        # QA-STORE-005: reporting a review or a chat message. Shared across every
        # report surface (one account, one budget), generous enough that nobody
        # legitimately reporting a handful of items in a session ever sees it,
        # tight enough that an account cannot flood the moderator's queue.
        "content_report": "20/hour",
    },
}

# The rates above are production's, and a local stack running the browser suite
# spends the tight ones by lunch. The multiplier scales only the counts, so every
# scope keeps its window, and `docker-compose.yml` is the only thing that sets
# it. Pytest always gets 1, because the throttle tests measure the real rates.
REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"] = scale_throttle_rates(
    REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"],
    1 if "pytest" in sys.modules else env("DJANGO_THROTTLE_RATE_MULTIPLIER"),
)

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=env("ACCESS_TOKEN_LIFETIME_MINUTES")),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=env("REFRESH_TOKEN_LIFETIME_DAYS")),
    "ROTATE_REFRESH_TOKENS": True,
    "BLACKLIST_AFTER_ROTATION": True,
    "UPDATE_LAST_LOGIN": True,
}

SPECTACULAR_SETTINGS = {
    "TITLE": f"{BRAND_NAME} API",
    "DESCRIPTION": f"Backend API for {BRAND_NAME}.",
    "VERSION": "0.1.0",
    # A choice set used under the same field name by two serializers gets a
    # hash suffix (`Status964Enum`) unless it is named here.
    "ENUM_NAME_OVERRIDES": {
        "CourseDocumentStatusEnum": "apps.schools.models.choices.CourseDocumentStatus.choices",
        "CourseDocumentTypeEnum": "apps.schools.models.choices.CourseDocumentType.choices",
        "CourseEnrollmentStatusEnum": "apps.schools.models.choices.CourseEnrollmentStatus.choices",
        "CourseExamStatusEnum": "apps.schools.models.choices.CourseExamStatus.choices",
        "CourseTheoryModeEnum": "apps.schools.models.choices.CourseTheoryMode.choices",
        "DriverZonePostKindEnum": "apps.driver_zone.choices.DriverZonePostKind.choices",
        "InstructorAssignmentProposalReasonEnum": (
            "apps.schools.models.choices.InstructorAssignmentProposalReason.choices"
        ),
        "PaymentComplaintStatusEnum": "apps.payments.choices.PaymentComplaintStatus.choices",
        "PaymentPayoutStatusEnum": "apps.payments.choices.PaymentPayoutStatus.choices",
        "PaymentPromotionRedemptionStatusEnum": (
            "apps.payments.choices.PaymentPromotionRedemptionStatus.choices"
        ),
        "PaymentSellerAccountStatusEnum": "apps.payments.choices.PaymentSellerAccountStatus.choices",
        # Shared by the staff join request and the lesson entry amendment,
        # which decide the same three ways.
        "PendingDecisionStatusEnum": "apps.schools.models.choices.SchoolStaffJoinRequestStatus.choices",
    },
}
