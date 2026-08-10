import pytest

from apps.driver_zone.choices import (
    DriverZonePostKind,
    DriverZonePostStatus,
)
from apps.driver_zone.models import DriverZoneSavedEducationalMaterial
from tests.driver_zone.helpers import (
    authenticated_client,
    create_post,
    create_user,
)

pytestmark = pytest.mark.django_db


def test_driver_zone_material_list_marks_saved_posts_for_current_user():
    user = create_user(email="saved-material-list@example.com")
    saved_post = create_post(title="Zapisany materiał o rondach")
    other_post = create_post(title="Niezapisany materiał o parkowaniu")
    DriverZoneSavedEducationalMaterial.objects.create(user=user, post=saved_post)
    client = authenticated_client(user)

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {"kind": DriverZonePostKind.EDUCATIONAL_MATERIAL},
    )

    assert response.status_code == 200
    saved_flags = {item["uuid"]: item["isSaved"] for item in response.data["items"]}
    assert saved_flags[str(saved_post.uuid)] is True
    assert saved_flags[str(other_post.uuid)] is False


def test_driver_zone_material_detail_marks_saved_post_for_current_user():
    user = create_user(email="saved-material-detail@example.com")
    post = create_post()
    DriverZoneSavedEducationalMaterial.objects.create(user=user, post=post)
    client = authenticated_client(user)

    response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    assert response.status_code == 200
    assert response.data["isSaved"] is True


def test_user_can_save_educational_material_for_later():
    user = create_user(email="save-material@example.com")
    post = create_post()
    client = authenticated_client(user)

    response = client.post(f"/api/v1/driver-zone/posts/{post.uuid}/saved-material/")
    duplicate_response = client.post(f"/api/v1/driver-zone/posts/{post.uuid}/saved-material/")

    assert response.status_code == 200
    assert response.data["isSaved"] is True
    assert duplicate_response.status_code == 200
    assert (
        DriverZoneSavedEducationalMaterial.objects.filter(
            user=user,
            post=post,
        ).count()
        == 1
    )


def test_user_can_list_saved_educational_materials():
    user = create_user(email="saved-material-page@example.com")
    saved_post = create_post(title="Zapisany poradnik przed egzaminem")
    pending_post = create_post(
        title="Materiał oczekujący na publikację",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
    )
    DriverZoneSavedEducationalMaterial.objects.create(user=user, post=saved_post)
    DriverZoneSavedEducationalMaterial.objects.create(user=user, post=pending_post)
    client = authenticated_client(user)

    response = client.get("/api/v1/driver-zone/saved-materials/")

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(saved_post.uuid)
    assert response.data["items"][0]["isSaved"] is True


def test_user_can_remove_saved_educational_material():
    user = create_user(email="remove-saved-material@example.com")
    post = create_post()
    DriverZoneSavedEducationalMaterial.objects.create(user=user, post=post)
    client = authenticated_client(user)

    response = client.delete(f"/api/v1/driver-zone/posts/{post.uuid}/saved-material/")

    assert response.status_code == 204
    assert (
        DriverZoneSavedEducationalMaterial.objects.filter(
            user=user,
            post=post,
        ).count()
        == 0
    )


def test_user_cannot_save_non_educational_material_post_as_material():
    post = create_post(kind=DriverZonePostKind.LEGAL_UPDATE)
    client = authenticated_client()

    response = client.post(f"/api/v1/driver-zone/posts/{post.uuid}/saved-material/")

    assert response.status_code == 404
    assert DriverZoneSavedEducationalMaterial.objects.count() == 0
