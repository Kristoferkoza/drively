"""L26-RUN-02: what an orchestrator may ask, and what it must never be told.

The endpoint is small enough that the interesting tests are all about what it
does *not* do: authenticate, leak, or drop into the tenant role.
"""

from unittest.mock import patch

import pytest
from django.db import DatabaseError
from django.test import Client, override_settings

from apps.common import health

pytestmark = pytest.mark.django_db

URL = "/healthz"


def test_an_anonymous_caller_gets_200_and_a_database_answer():
    response = Client().get(URL)

    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["database"] == "ok"


@override_settings(DRIVELY_BUILD_ID="2026-08-04-abc1234")
def test_the_build_identifier_is_reported_when_one_was_baked_in():
    assert Client().get(URL).json()["build"] == "2026-08-04-abc1234"


@override_settings(DRIVELY_BUILD_ID="")
def test_an_absent_build_identifier_is_reported_as_empty_not_invented():
    """A health check that always reports a version cannot tell deployments apart."""
    assert Client().get(URL).json()["build"] == ""


def test_an_unreachable_database_answers_503_rather_than_200():
    with patch.object(health, "_database_is_reachable", return_value=False):
        response = Client().get(URL)

    assert response.status_code == 503
    assert response.json()["database"] == "unreachable"


def test_a_database_error_is_caught_rather_than_raised():
    """A health check that 500s tells a proxy nothing it can act on."""
    with patch("apps.common.health.connection") as connection:
        connection.cursor.side_effect = DatabaseError("down")
        response = Client().get(URL)

    assert response.status_code == 503


def test_the_response_carries_nothing_but_the_three_declared_keys():
    """No PII means no room for it: the shape is closed, not merely clean today."""
    assert set(Client().get(URL).json()) == {"status", "build", "database"}


def test_the_endpoint_does_not_enter_the_restricted_tenant_role():
    """The middleware drops into the tenant role for /api/ only, and this is not that.

    Asserted at the mechanism rather than by asking the database who it thinks
    it is: `SET ROLE` is PostgreSQL-only and this has to hold on the fast lane
    too. Pinned because the property comes from where the path lives, which is
    exactly the kind of thing a later refactor breaks without noticing.
    """

    with patch("apps.common.db_scope.enter_restricted_role") as enter_role:
        assert Client().get(URL).status_code == 200
        assert enter_role.call_count == 0

    # The same spy must see an /api/ path enter it, or the test proves nothing.
    with patch("apps.common.db_scope.enter_restricted_role") as enter_role:
        Client().get("/api/v1/driver-zone/posts/")
        assert enter_role.call_count == 1


def test_the_endpoint_is_not_cached():
    """A cached health check reports the state of a moment nobody asked about."""
    response = Client().get(URL)

    assert "no-cache" in response.headers.get("Cache-Control", "")
