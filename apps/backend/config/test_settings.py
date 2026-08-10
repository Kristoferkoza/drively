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

# Caches in memory, per process, both aliases.
#
# The throttle counters have their own alias so they can live in Redis, and
# `docker-compose.yml` sets `DJANGO_THROTTLE_REDIS_URL` for every container,
# including the one that runs pytest. Left alone, the suite counted into the
# running dev Redis: the conftest fixture clears the default cache and knew
# nothing about the other alias, so a `1/12h` upload limit arrived at the first
# test already spent. A test that shares state with a live service is not a
# test.
CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
        "LOCATION": "drively-tests",
    },
}
CACHES["throttle"] = CACHES["default"]
