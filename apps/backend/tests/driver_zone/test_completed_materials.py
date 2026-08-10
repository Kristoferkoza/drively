import pytest

from apps.driver_zone.choices import (
    DriverZonePostKind,
    DriverZonePostStatus,
)
from apps.driver_zone.models import DriverZoneCompletedEducationalMaterial
from tests.driver_zone.helpers import (
    authenticated_client,
    create_post,
    create_user,
)

pytestmark = pytest.mark.django_db


def test_driver_zone_material_list_marks_completed_posts_for_current_user():
    user = create_user(email="completed-material-list@example.com")
    completed_post = create_post(title="Przerobiony materiał o rondach")
    other_post = create_post(title="Nieprzerobiony materiał o parkowaniu")
    DriverZoneCompletedEducationalMaterial.objects.create(
        user=user,
        post=completed_post,
    )
    client = authenticated_client(user)

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {"kind": DriverZonePostKind.EDUCATIONAL_MATERIAL},
    )

    assert response.status_code == 200
    completed_flags = {item["uuid"]: item["isCompleted"] for item in response.data["items"]}
    assert completed_flags[str(completed_post.uuid)] is True
    assert completed_flags[str(other_post.uuid)] is False


def test_driver_zone_material_detail_marks_completed_post_for_current_user():
    user = create_user(email="completed-material-detail@example.com")
    post = create_post()
    DriverZoneCompletedEducationalMaterial.objects.create(user=user, post=post)
    client = authenticated_client(user)

    response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    assert response.status_code == 200
    assert response.data["isCompleted"] is True


def test_user_can_mark_educational_material_as_completed():
    user = create_user(email="complete-material@example.com")
    post = create_post()
    client = authenticated_client(user)

    response = client.post(f"/api/v1/driver-zone/posts/{post.uuid}/completed-material/")
    duplicate_response = client.post(f"/api/v1/driver-zone/posts/{post.uuid}/completed-material/")

    assert response.status_code == 200
    assert response.data["isCompleted"] is True
    assert duplicate_response.status_code == 200
    assert (
        DriverZoneCompletedEducationalMaterial.objects.filter(
            user=user,
            post=post,
        ).count()
        == 1
    )


def test_user_can_list_completed_educational_materials():
    user = create_user(email="completed-material-page@example.com")
    completed_post = create_post(title="Przerobiony poradnik przed egzaminem")
    pending_post = create_post(
        title="Przerobiony materiał oczekujący na publikację",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
    )
    DriverZoneCompletedEducationalMaterial.objects.create(
        user=user,
        post=completed_post,
    )
    DriverZoneCompletedEducationalMaterial.objects.create(user=user, post=pending_post)
    client = authenticated_client(user)

    response = client.get("/api/v1/driver-zone/completed-materials/")

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(completed_post.uuid)
    assert response.data["items"][0]["isCompleted"] is True


def test_user_can_remove_completed_educational_material():
    user = create_user(email="remove-completed-material@example.com")
    post = create_post()
    DriverZoneCompletedEducationalMaterial.objects.create(user=user, post=post)
    client = authenticated_client(user)

    response = client.delete(f"/api/v1/driver-zone/posts/{post.uuid}/completed-material/")

    assert response.status_code == 204
    assert (
        DriverZoneCompletedEducationalMaterial.objects.filter(
            user=user,
            post=post,
        ).count()
        == 0
    )


def test_user_cannot_mark_non_educational_material_post_as_completed():
    post = create_post(kind=DriverZonePostKind.LEGAL_UPDATE)
    client = authenticated_client()

    response = client.post(f"/api/v1/driver-zone/posts/{post.uuid}/completed-material/")

    assert response.status_code == 404
    assert DriverZoneCompletedEducationalMaterial.objects.count() == 0
