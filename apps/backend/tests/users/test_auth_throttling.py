from pathlib import Path

import pytest
from django.conf import settings
from rest_framework.test import APIClient

pytestmark = pytest.mark.django_db

LOGIN_URL = "/api/v1/auth/token/"
PASSWORD_RESET_URL = "/api/v1/auth/password/reset/request/"
BACKEND_ROOT = Path(__file__).resolve().parents[2]


def _login(client, email, password="wrong-password"):
    return client.post(
        LOGIN_URL,
        {"email": email, "password": password},
        format="json",
    )


def test_login_is_rate_limited_per_account(user):
    client = APIClient()

    # login_email allows 5/min; the first five wrong attempts are rejected as
    # invalid credentials, the sixth is throttled.
    for _ in range(5):
        assert _login(client, user.email).status_code == 401

    assert _login(client, user.email).status_code == 429


def test_login_throttle_is_isolated_between_accounts(user):
    client = APIClient()

    for _ in range(5):
        _login(client, user.email)
    assert _login(client, user.email).status_code == 429

    # A different account has its own per-e-mail bucket and is unaffected.
    assert _login(client, "someone-else@example.com").status_code == 401


def test_a_rotated_forwarded_for_does_not_reset_the_login_limit():
    """L26-SEC-10: the address a limit counts is the socket, not a header.

    With NUM_PROXIES unset, DRF identified a client by the whole X-Forwarded-For
    value, which the client writes. Rotating it made every anonymous limit
    unreachable: the audit of 2026-08-01 sent three requests with three invented
    addresses and got three 200s past a bucket that was already empty.

    The e-mail differs on every attempt so the per-account bucket (login_email,
    5/min) cannot answer first - this is about the per-address one (login, 10/min).
    """

    client = APIClient()

    for attempt in range(10):
        response = client.post(
            LOGIN_URL,
            {"email": f"rotating-{attempt}@example.com", "password": "wrong-password"},
            format="json",
            HTTP_X_FORWARDED_FOR=f"198.51.100.{attempt}",
        )
        assert response.status_code == 401, f"attempt {attempt} was not counted"

    eleventh = client.post(
        LOGIN_URL,
        {"email": "rotating-10@example.com", "password": "wrong-password"},
        format="json",
        HTTP_X_FORWARDED_FOR="198.51.100.10",
    )

    assert eleventh.status_code == 429


def test_the_login_counter_is_shared_between_processes():
    """A per-process counter multiplies every limit by the number of workers.

    Four workers turn "10 per minute" into forty, and which worker answers
    decides whether an attempt counts at all. Two processes cannot be spawned
    from inside a test, so what is pinned here is the configuration that decides
    it.

    Read from the files rather than from `settings`, because under the test
    settings the counters are deliberately in memory: a suite that shares a
    counter with the running dev Redis is not hermetic, and it was not, until
    2026-08-10. What has to hold in production is that the alias exists, points
    at Redis, and that every container is told where Redis is.
    """

    settings_py = (BACKEND_ROOT / "config" / "settings.py").read_text(encoding="utf-8")
    compose_yml = (BACKEND_ROOT / "docker-compose.yml").read_text(encoding="utf-8")

    # QA-TESTS-004: bound to the throttle alias's own assignment, not merely
    # present somewhere in the file. `RedisCache` used for a different alias,
    # or `throttle` left on the locmem default, used to satisfy three loose
    # `in settings_py` checks just as well as the real wiring.
    assert 'DJANGO_THROTTLE_REDIS_URL = env("DJANGO_THROTTLE_REDIS_URL"' in settings_py
    throttle_cache_start = settings_py.index('CACHES["throttle"] = (')
    throttle_cache_block = settings_py[
        throttle_cache_start : settings_py.index(")", throttle_cache_start)
    ]
    assert '"BACKEND": "django.core.cache.backends.redis.RedisCache"' in throttle_cache_block
    assert '"LOCATION": DJANGO_THROTTLE_REDIS_URL' in throttle_cache_block

    # Bound to each service's own block, not just counted twice anywhere in
    # the file, so the second occurrence has to actually be the scheduler's.
    backend_block = compose_yml[
        compose_yml.index("\n  backend:") : compose_yml.index("\n  scheduler:")
    ]
    scheduler_block = compose_yml[
        compose_yml.index("\n  scheduler:") : compose_yml.index("\n  redis:")
    ]
    for block in (backend_block, scheduler_block):
        assert "DJANGO_THROTTLE_REDIS_URL: redis://redis:6379/0" in block

    # And the alias has to exist wherever the app runs, test settings included,
    # so nothing silently falls back to a cache with different semantics.
    assert "throttle" in settings.CACHES


def test_password_reset_request_is_rate_limited_per_account():
    client = APIClient()
    email = "victim@example.com"

    # password_reset_email allows 3/hour to prevent e-mail bombing a victim.
    for _ in range(3):
        assert client.post(PASSWORD_RESET_URL, {"email": email}, format="json").status_code == 200

    assert client.post(PASSWORD_RESET_URL, {"email": email}, format="json").status_code == 429
