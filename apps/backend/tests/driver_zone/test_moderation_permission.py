"""Moderating the Driver Zone takes its own permission: ``is_staff`` granted for payments is not enough."""

import pytest

from apps.driver_zone.choices import DriverZonePostStatus, DriverZoneSubmissionModerationAction
from tests.driver_zone.helpers import (
    authenticated_client,
    create_moderator,
    create_post,
    create_user,
)

pytestmark = pytest.mark.django_db

STATS_URL = "/api/v1/driver-zone/moderation/stats/"
QUEUE_URL = "/api/v1/driver-zone/moderation/submissions/"


def create_pending_post():
    return create_post(
        title="Zmiana przepisów czekająca na publikację",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        author=create_user(email="pending-author@example.com"),
    )


def test_staff_without_the_moderation_permission_is_refused_on_every_view():
    post = create_pending_post()
    client = authenticated_client(create_user(email="payments-only@example.com", is_staff=True))

    responses = [
        client.get(STATS_URL),
        client.get(QUEUE_URL),
        client.post(
            f"{QUEUE_URL}{post.uuid}/resolve/",
            {"action": DriverZoneSubmissionModerationAction.PUBLISH},
            format="json",
        ),
        client.patch(
            f"{QUEUE_URL}{post.uuid}/revise/", {"title": "Poprawiony tytuł"}, format="json"
        ),
    ]

    assert [response.status_code for response in responses] == [403, 403, 403, 403]
    post.refresh_from_db()
    assert post.status == DriverZonePostStatus.PENDING
    assert post.title == "Zmiana przepisów czekająca na publikację"


def test_staff_with_the_moderation_permission_reads_the_queue():
    client = authenticated_client(create_moderator(email="editor@example.com"))

    assert client.get(STATS_URL).status_code == 200
    assert client.get(QUEUE_URL).status_code == 200


def test_a_superuser_moderates_without_an_explicit_grant():
    root = create_user(email="root@example.com", is_staff=True, is_superuser=True)

    assert authenticated_client(root).get(QUEUE_URL).status_code == 200


def test_the_permission_without_staff_status_is_refused():
    user = create_user(email="not-staff@example.com")
    moderator = create_moderator(email="demoted@example.com")
    user.user_permissions.set(moderator.user_permissions.all())

    assert authenticated_client(user).get(QUEUE_URL).status_code == 403
