from decimal import Decimal

import pytest

from apps.driver_zone.choices import DriverZonePostKind
from apps.driver_zone.models import DriverZoneEducationalMaterialRating
from tests.driver_zone.helpers import (
    authenticated_client,
    create_post,
    create_user,
)


pytestmark = pytest.mark.django_db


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
