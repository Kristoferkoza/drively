from datetime import timedelta
from decimal import Decimal

import pytest
from django.utils import timezone

from apps.driver_zone.choices import (
    DriverZonePostKind,
    DriverZonePostStatus,
)
from apps.driver_zone.models import (
    DriverZoneCompletedEducationalMaterial,
    DriverZoneEducationalMaterialRating,
    DriverZoneSavedEducationalMaterial,
    DriverZoneSavedJobOffer,
)
from tests.driver_zone.helpers import (
    authenticated_client,
    create_post,
    create_user,
)

pytestmark = pytest.mark.django_db


def test_driver_zone_job_offer_list_marks_saved_posts_for_current_user():
    user = create_user(email="saved-list@example.com")
    saved_post = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Kierowca kat. B - zapisana oferta",
    )
    other_post = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Kierowca kat. B - niezapisana oferta",
    )
    DriverZoneSavedJobOffer.objects.create(user=user, post=saved_post)
    client = authenticated_client(user)

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {"kind": DriverZonePostKind.JOB_OFFER},
    )

    assert response.status_code == 200
    saved_flags = {item["uuid"]: item["isSaved"] for item in response.data["items"]}
    assert saved_flags[str(saved_post.uuid)] is True
    assert saved_flags[str(other_post.uuid)] is False


def test_driver_zone_job_offer_detail_marks_saved_post_for_current_user():
    user = create_user(email="saved-detail@example.com")
    post = create_post(kind=DriverZonePostKind.JOB_OFFER)
    DriverZoneSavedJobOffer.objects.create(user=user, post=post)
    client = authenticated_client(user)

    response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    assert response.status_code == 200
    assert response.data["isSaved"] is True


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
    completed_flags = {
        item["uuid"]: item["isCompleted"] for item in response.data["items"]
    }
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

    response = client.post(
        f"/api/v1/driver-zone/posts/{post.uuid}/completed-material/"
    )
    duplicate_response = client.post(
        f"/api/v1/driver-zone/posts/{post.uuid}/completed-material/"
    )

    assert response.status_code == 200
    assert response.data["isCompleted"] is True
    assert duplicate_response.status_code == 200
    assert DriverZoneCompletedEducationalMaterial.objects.filter(
        user=user,
        post=post,
    ).count() == 1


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

    response = client.delete(
        f"/api/v1/driver-zone/posts/{post.uuid}/completed-material/"
    )

    assert response.status_code == 204
    assert DriverZoneCompletedEducationalMaterial.objects.filter(
        user=user,
        post=post,
    ).count() == 0


def test_user_cannot_mark_non_educational_material_post_as_completed():
    post = create_post(kind=DriverZonePostKind.JOB_OFFER)
    client = authenticated_client()

    response = client.post(
        f"/api/v1/driver-zone/posts/{post.uuid}/completed-material/"
    )

    assert response.status_code == 404
    assert DriverZoneCompletedEducationalMaterial.objects.count() == 0


def test_driver_zone_material_list_includes_rating_state_for_current_user():
    user = create_user(email="rated-material-list@example.com")
    rated_post = create_post(title="Oceniony materiał o rondach")
    other_post = create_post(title="Nieoceniony materiał o parkowaniu")
    DriverZoneEducationalMaterialRating.objects.create(
        user=user,
        post=rated_post,
        value=4,
    )
    rated_post.rating_average = Decimal("4.00")
    rated_post.rating_count = 1
    rated_post.save(update_fields=("rating_average", "rating_count"))
    client = authenticated_client(user)

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {"kind": DriverZonePostKind.EDUCATIONAL_MATERIAL},
    )

    assert response.status_code == 200
    items = {item["uuid"]: item for item in response.data["items"]}
    assert items[str(rated_post.uuid)]["ratingAverage"] == Decimal("4.00")
    assert items[str(rated_post.uuid)]["ratingCount"] == 1
    assert items[str(rated_post.uuid)]["myRating"] == 4
    assert items[str(other_post.uuid)]["myRating"] is None


def test_driver_zone_material_detail_includes_rating_state_for_current_user():
    user = create_user(email="rated-material-detail@example.com")
    post = create_post(rating_average=Decimal("4.50"), rating_count=2)
    DriverZoneEducationalMaterialRating.objects.create(user=user, post=post, value=5)
    client = authenticated_client(user)

    response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    assert response.status_code == 200
    assert response.data["ratingAverage"] == Decimal("4.50")
    assert response.data["ratingCount"] == 2
    assert response.data["myRating"] == 5


def test_user_can_rate_educational_material():
    user = create_user(email="rate-material@example.com")
    post = create_post()
    client = authenticated_client(user)

    response = client.post(
        f"/api/v1/driver-zone/posts/{post.uuid}/material-rating/",
        {"value": 5},
        format="json",
    )

    post.refresh_from_db()
    assert response.status_code == 200
    assert response.data["myRating"] == 5
    assert response.data["ratingAverage"] == Decimal("5.00")
    assert response.data["ratingCount"] == 1
    assert post.rating_average == Decimal("5.00")
    assert post.rating_count == 1
    assert (
        DriverZoneEducationalMaterialRating.objects.get(user=user, post=post).value
        == 5
    )


def test_user_can_update_educational_material_rating():
    user = create_user(email="update-rating@example.com")
    other_user = create_user(email="other-rating@example.com")
    post = create_post()
    DriverZoneEducationalMaterialRating.objects.create(user=user, post=post, value=2)
    DriverZoneEducationalMaterialRating.objects.create(
        user=other_user,
        post=post,
        value=4,
    )
    client = authenticated_client(user)

    response = client.post(
        f"/api/v1/driver-zone/posts/{post.uuid}/material-rating/",
        {"value": 5},
        format="json",
    )

    post.refresh_from_db()
    assert response.status_code == 200
    assert response.data["myRating"] == 5
    assert response.data["ratingAverage"] == Decimal("4.50")
    assert response.data["ratingCount"] == 2
    assert post.rating_average == Decimal("4.50")
    assert post.rating_count == 2
    assert (
        DriverZoneEducationalMaterialRating.objects.get(user=user, post=post).value
        == 5
    )


def test_user_can_remove_educational_material_rating():
    user = create_user(email="remove-rating@example.com")
    other_user = create_user(email="keep-rating@example.com")
    post = create_post(rating_average=Decimal("4.50"), rating_count=2)
    DriverZoneEducationalMaterialRating.objects.create(user=user, post=post, value=5)
    DriverZoneEducationalMaterialRating.objects.create(
        user=other_user,
        post=post,
        value=4,
    )
    client = authenticated_client(user)

    response = client.delete(
        f"/api/v1/driver-zone/posts/{post.uuid}/material-rating/"
    )

    post.refresh_from_db()
    assert response.status_code == 200
    assert response.data["myRating"] is None
    assert response.data["ratingAverage"] == Decimal("4.00")
    assert response.data["ratingCount"] == 1
    assert post.rating_average == Decimal("4.00")
    assert post.rating_count == 1
    assert not DriverZoneEducationalMaterialRating.objects.filter(
        user=user,
        post=post,
    ).exists()


def test_user_cannot_rate_non_educational_material_post():
    post = create_post(kind=DriverZonePostKind.JOB_OFFER)
    client = authenticated_client()

    response = client.post(
        f"/api/v1/driver-zone/posts/{post.uuid}/material-rating/",
        {"value": 5},
        format="json",
    )

    assert response.status_code == 404
    assert DriverZoneEducationalMaterialRating.objects.count() == 0


def test_material_rating_rejects_value_outside_supported_range():
    post = create_post()
    client = authenticated_client()

    response = client.post(
        f"/api/v1/driver-zone/posts/{post.uuid}/material-rating/",
        {"value": 6},
        format="json",
    )

    assert response.status_code == 400
    assert DriverZoneEducationalMaterialRating.objects.count() == 0


def test_user_can_save_educational_material_for_later():
    user = create_user(email="save-material@example.com")
    post = create_post()
    client = authenticated_client(user)

    response = client.post(f"/api/v1/driver-zone/posts/{post.uuid}/saved-material/")
    duplicate_response = client.post(
        f"/api/v1/driver-zone/posts/{post.uuid}/saved-material/"
    )

    assert response.status_code == 200
    assert response.data["isSaved"] is True
    assert duplicate_response.status_code == 200
    assert DriverZoneSavedEducationalMaterial.objects.filter(
        user=user,
        post=post,
    ).count() == 1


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
    assert DriverZoneSavedEducationalMaterial.objects.filter(
        user=user,
        post=post,
    ).count() == 0


def test_user_cannot_save_non_educational_material_post_as_material():
    post = create_post(kind=DriverZonePostKind.JOB_OFFER)
    client = authenticated_client()

    response = client.post(f"/api/v1/driver-zone/posts/{post.uuid}/saved-material/")

    assert response.status_code == 404
    assert DriverZoneSavedEducationalMaterial.objects.count() == 0


def test_user_can_save_job_offer_for_later():
    user = create_user(email="save-job@example.com")
    post = create_post(kind=DriverZonePostKind.JOB_OFFER)
    client = authenticated_client(user)

    response = client.post(f"/api/v1/driver-zone/posts/{post.uuid}/saved-job-offer/")
    duplicate_response = client.post(
        f"/api/v1/driver-zone/posts/{post.uuid}/saved-job-offer/"
    )

    assert response.status_code == 200
    assert response.data["isSaved"] is True
    assert duplicate_response.status_code == 200
    assert DriverZoneSavedJobOffer.objects.filter(user=user, post=post).count() == 1


def test_user_can_list_saved_job_offers():
    user = create_user(email="saved-page@example.com")
    saved_post = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Kurier miejski - zapisana oferta",
    )
    expired_post = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Kurier miejski - wygasła oferta",
        expires_at=timezone.now() - timedelta(days=1),
    )
    DriverZoneSavedJobOffer.objects.create(user=user, post=saved_post)
    DriverZoneSavedJobOffer.objects.create(user=user, post=expired_post)
    client = authenticated_client(user)

    response = client.get("/api/v1/driver-zone/saved-job-offers/")

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(saved_post.uuid)
    assert response.data["items"][0]["isSaved"] is True


def test_user_can_remove_saved_job_offer():
    user = create_user(email="remove-saved-job@example.com")
    post = create_post(kind=DriverZonePostKind.JOB_OFFER)
    DriverZoneSavedJobOffer.objects.create(user=user, post=post)
    client = authenticated_client(user)

    response = client.delete(f"/api/v1/driver-zone/posts/{post.uuid}/saved-job-offer/")

    assert response.status_code == 204
    assert DriverZoneSavedJobOffer.objects.filter(user=user, post=post).count() == 0


def test_user_cannot_save_non_job_offer_post():
    post = create_post(kind=DriverZonePostKind.EDUCATIONAL_MATERIAL)
    client = authenticated_client()

    response = client.post(f"/api/v1/driver-zone/posts/{post.uuid}/saved-job-offer/")

    assert response.status_code == 404
    assert DriverZoneSavedJobOffer.objects.count() == 0


def test_user_cannot_save_expired_job_offer():
    post = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        expires_at=timezone.now() - timedelta(days=1),
    )
    client = authenticated_client()

    response = client.post(f"/api/v1/driver-zone/posts/{post.uuid}/saved-job-offer/")

    assert response.status_code == 404
    assert DriverZoneSavedJobOffer.objects.count() == 0
