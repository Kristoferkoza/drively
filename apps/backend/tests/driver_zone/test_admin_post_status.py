"""The Django admin cannot publish: a status set there would skip the history, the author's
notification and the moderation permission, and reach legal update subscribers anyway.
"""

import pytest
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Permission
from django.test import Client

from apps.driver_zone.choices import DriverZoneContentFreshnessStatus, DriverZonePostStatus
from apps.driver_zone.models import DriverZonePostStatusHistory
from tests.driver_zone.helpers import create_post, create_user

pytestmark = pytest.mark.django_db


def create_superuser():
    return get_user_model().objects.create_superuser(
        email="admin@drively.com",
        password="StrongPass123!",
    )


def create_post_editor():
    """Staff with the model's default change permission and no moderation grant."""
    user = create_user("edytor@example.com", is_staff=True)
    user.user_permissions.add(
        *Permission.objects.filter(codename__in=["view_driverzonepost", "change_driverzonepost"])
    )
    return user


@pytest.mark.parametrize("create_account", [create_post_editor, create_superuser])
def test_an_admin_save_keeps_the_status_and_the_publication_date(create_account):
    post = create_post(status=DriverZonePostStatus.PENDING, published_at=None)
    client = Client()
    client.force_login(create_account())

    response = client.post(
        f"/admin/driver_zone/driverzonepost/{post.pk}/change/",
        {
            "kind": post.kind,
            "title": "Tytuł poprawiony w panelu",
            "excerpt": post.excerpt,
            "content": post.content,
            "content_freshness_status": DriverZoneContentFreshnessStatus.CURRENT,
            "status": DriverZonePostStatus.PUBLISHED,
            "published_at_0": "2026-10-01",
            "published_at_1": "12:00:00",
            "_save": "Zapisz",
        },
    )

    assert response.status_code == 302, response.content.decode()
    post.refresh_from_db()
    assert post.title == "Tytuł poprawiony w panelu"
    assert post.status == DriverZonePostStatus.PENDING
    assert post.published_at is None
    assert not DriverZonePostStatusHistory.objects.filter(post=post).exists()
