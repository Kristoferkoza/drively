from .settings import *  # noqa: F403

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": BASE_DIR / "test.sqlite3",  # noqa: F405
    }
}

# The base settings enable transport hardening whenever DEBUG is off (production),
# but the test client speaks plain HTTP — keep SSL redirect/HSTS off under tests.
SECURE_SSL_REDIRECT = False
SECURE_HSTS_SECONDS = 0
