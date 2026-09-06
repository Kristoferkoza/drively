from .settings import *  # noqa: F403

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        # In-memory keeps the fast lane off the WSL bind mount, where a
        # file-based SQLite crawls (an fsync per write over the 9p mount).
        "NAME": ":memory:",
    }
}

# The base settings enable transport hardening whenever DEBUG is off (production),
# but the test client speaks plain HTTP, keep SSL redirect/HSTS off under tests.
SECURE_SSL_REDIRECT = False
SECURE_HSTS_SECONDS = 0

# Caches are per process in both lanes: `tests/conftest.py::pytest_configure`
# sets them, so that the PostgreSQL lane, which runs on the base settings, gets
# the same isolation as this one.
