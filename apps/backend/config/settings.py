import sys
from datetime import timedelta
from pathlib import Path

import environ
from django.core.exceptions import ImproperlyConfigured

from apps.common.brand import (
    BRAND_SLUG,
    DEMO_EMAIL_DOMAIN,
)
from config.api_schema import API_SCHEMA_SETTINGS
from config.logging_config import build_logging
from config.rest_framework_config import build_rest_framework
from config.startup_checks import check_email_settings, check_payments_settings
from config.storage_config import build_s3_storage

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
    STORAGES["default"] = build_s3_storage(env)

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

check_email_settings(
    provider=EMAIL_PROVIDER,
    backend=EMAIL_BACKEND,
    host=EMAIL_HOST,
    resend_api_key=RESEND_API_KEY,
    resend_webhook_secret=RESEND_WEBHOOK_SECRET,
    debug_links=EMAIL_DEBUG_LINKS,
    debug=DEBUG,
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

check_payments_settings(
    payments_provider=PAYMENTS_PROVIDER, sandbox=PRZELEWY24_SANDBOX, debug=DEBUG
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

LOGGING = build_logging(env("DJANGO_LOG_LEVEL"))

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

# Pytest pins both, so the rate and proxy tests measure production's values.
REST_FRAMEWORK = build_rest_framework(
    num_proxies=0 if "pytest" in sys.modules else env("DJANGO_NUM_PROXIES"),
    throttle_multiplier=1 if "pytest" in sys.modules else env("DJANGO_THROTTLE_RATE_MULTIPLIER"),
)


SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=env("ACCESS_TOKEN_LIFETIME_MINUTES")),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=env("REFRESH_TOKEN_LIFETIME_DAYS")),
    "ROTATE_REFRESH_TOKENS": True,
    "BLACKLIST_AFTER_ROTATION": True,
    "UPDATE_LAST_LOGIN": True,
}

SPECTACULAR_SETTINGS = API_SCHEMA_SETTINGS
