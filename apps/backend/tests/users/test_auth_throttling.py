from pathlib import Path

import pytest
from django.conf import settings
from rest_framework.test import APIClient

from tests.helpers.api import authenticated_client
from tests.helpers.throttling import throttle_rate
from tests.helpers.users import create_user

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
    """The address a limit counts is the socket, not a header the client writes. The e-mail changes
    on every attempt, so the per-account bucket never answers before the per-address one.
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
    """A per-process counter multiplies every limit by the workers. Read from the files, since the
    test settings keep counters in memory: in production the alias must point at Redis and
    every container must know where Redis is.
    """

    settings_py = (BACKEND_ROOT / "config" / "settings.py").read_text(encoding="utf-8")
    compose_yml = (BACKEND_ROOT / "docker-compose.yml").read_text(encoding="utf-8")

    # Bound to the throttle alias's own assignment,
    # so Redis configured for a different alias does not pass.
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


PASSWORD_RESET_CONFIRM_URL = "/api/v1/auth/password/reset/confirm/"
PASSWORD_RESET_CHECK_URL = "/api/v1/auth/password/reset/check/"
INVITATION_CHECK_URL = "/api/v1/auth/invitation/check/"


@pytest.mark.parametrize(
    ("url", "body", "expected"),
    [
        (LOGIN_URL, [], 400),
        # DRF's CharField reads a number as its digits, so this is an unknown account.
        (LOGIN_URL, {"email": 123, "password": "wrong-password"}, 401),
        (LOGIN_URL, {"email": ["a@example.com"], "password": "wrong-password"}, 400),
        (PASSWORD_RESET_URL, [], 400),
        (PASSWORD_RESET_URL, {"email": True}, 400),
        (PASSWORD_RESET_CONFIRM_URL, [], 400),
        (
            PASSWORD_RESET_CONFIRM_URL,
            {"uid": 123, "token": "x", "newPassword": "NewStrongPass123!"},
            400,
        ),
        (
            PASSWORD_RESET_CONFIRM_URL,
            {"uid": {"a": 1}, "token": "x", "newPassword": "NewStrongPass123!"},
            400,
        ),
        (PASSWORD_RESET_CHECK_URL, [], 400),
        (PASSWORD_RESET_CHECK_URL, {"uid": {"a": 1}, "token": "x"}, 400),
        (INVITATION_CHECK_URL, {"uid": 123, "token": "x"}, 400),
    ],
    ids=[
        "login-list",
        "login-number",
        "login-list-field",
        "reset-list",
        "reset-bool",
        "confirm-list",
        "confirm-number",
        "confirm-object",
        "check-list",
        "check-object",
        "invitation-check-number",
    ],
)
def test_a_malformed_body_gets_a_client_error_not_a_throttle_crash(url, body, expected):
    """The per-account throttles key on the body before the serializer has validated it."""

    response = APIClient().post(url, body, format="json")

    assert response.status_code == expected


PASSWORD_CHANGE_URL = "/api/v1/auth/password/change/"
ACCOUNT_URL = "/api/v1/auth/account/"
WRONG_PASSWORD_CHANGE = {
    "currentPassword": "WrongPass123!",
    "newPassword": "NewStrongPass123!",
    "confirmPassword": "NewStrongPass123!",
}
WRONG_ACCOUNT_DELETION = {"confirmation": "USUŃ KONTO", "currentPassword": "WrongPass123!"}


@throttle_rate("current_password_check", "2/hour")
def test_guessing_the_current_password_is_limited_per_account_across_both_paths():
    client = authenticated_client(
        create_user(email="zgadywany@example.com", password="StrongPass123!")
    )

    assert client.post(PASSWORD_CHANGE_URL, WRONG_PASSWORD_CHANGE, format="json").status_code == 400
    assert client.delete(ACCOUNT_URL, WRONG_ACCOUNT_DELETION, format="json").status_code == 400
    # A failed guess counts, and changing the password and deleting the account share one budget.
    assert client.post(PASSWORD_CHANGE_URL, WRONG_PASSWORD_CHANGE, format="json").status_code == 429
    assert client.delete(ACCOUNT_URL, WRONG_ACCOUNT_DELETION, format="json").status_code == 429

    # Reading the account is not a guess, and another account has its own budget.
    assert client.get(ACCOUNT_URL).status_code == 200
    other = authenticated_client(create_user(email="inny@example.com", password="StrongPass123!"))
    assert other.post(PASSWORD_CHANGE_URL, WRONG_PASSWORD_CHANGE, format="json").status_code == 400
