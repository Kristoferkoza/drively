import pytest
from rest_framework.test import APIClient

pytestmark = pytest.mark.django_db

LOGIN_URL = "/api/v1/auth/token/"
PASSWORD_RESET_URL = "/api/v1/auth/password/reset/request/"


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


def test_password_reset_request_is_rate_limited_per_account():
    client = APIClient()
    email = "victim@example.com"

    # password_reset_email allows 3/hour to prevent e-mail bombing a victim.
    for _ in range(3):
        assert client.post(PASSWORD_RESET_URL, {"email": email}, format="json").status_code == 200

    assert client.post(PASSWORD_RESET_URL, {"email": email}, format="json").status_code == 429
