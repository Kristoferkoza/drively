from datetime import timedelta
from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient

from apps.driver_zone.choices import (
    DriverZoneAuthorVerificationStatus,
    DriverZoneCommercialLabel,
    DriverZoneContentReportReason,
    DriverZoneContentReportStatus,
    DriverZoneContentFreshnessStatus,
    DriverZoneCourseStage,
    DriverZoneEmployerVerificationStatus,
    DriverZoneJobContractType,
    DriverZoneJobExperienceLevel,
    DriverZoneJobOfferType,
    DriverZoneJobSalaryRange,
    DriverZoneJobWorkMode,
    DriverZoneLearningCategory,
    DriverZoneLegalImpactLevel,
    DriverZoneLegalUpdateScope,
    DriverZoneMaterialDifficultyLevel,
    DriverZoneMaterialDurationRange,
    DriverZoneMaterialPriceType,
    DriverZoneMaterialType,
    DriverZoneModerationAction,
    DriverZonePostKind,
    DriverZonePostSort,
    DriverZonePostStatus,
    DriverZoneSubmissionModerationAction,
    DriverZoneSubmissionRejectionReason,
)
from apps.driver_zone.models import (
    DriverZoneCompletedEducationalMaterial,
    DriverZoneContentReport,
    DriverZoneEducationalMaterialRating,
    DriverZonePost,
    DriverZoneSavedEducationalMaterial,
    DriverZoneSavedJobOffer,
    DriverZoneTag,
)

pytestmark = pytest.mark.django_db


def create_user(email="driver-zone@example.com", **extra_fields):
    return get_user_model().objects.create_user(
        email=email,
        password="StrongPass123!",
        first_name="Jan",
        last_name="Kierowca",
        **extra_fields,
    )


def create_tag(slug="egzamin", label="Egzamin"):
    return DriverZoneTag.objects.create(slug=slug, label=label)


def create_post(**overrides):
    tags = overrides.pop("tags", [])
    defaults = {
        "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
        "status": DriverZonePostStatus.PUBLISHED,
        "title": "Jak przygotować się do pierwszej jazdy?",
        "excerpt": "Krótki poradnik dla kursanta przed pierwszą lekcją praktyczną.",
        "content": "Sprawdź dokumenty, zaplanuj trasę do szkoły i przygotuj pytania dla instruktora.",
        "author_name": "Adam Instruktor",
        "organization_name": "Instruktor niezależny",
        "license_category": "B",
        "published_at": timezone.now(),
    }
    defaults.update(overrides)
    if defaults["kind"] == DriverZonePostKind.EDUCATIONAL_MATERIAL:
        defaults.setdefault("material_type", DriverZoneMaterialType.ARTICLE)
        defaults.setdefault(
            "learning_category",
            DriverZoneLearningCategory.PRACTICAL_EXAM,
        )
        defaults.setdefault("course_stage", DriverZoneCourseStage.BEFORE_STATE_EXAM)
        defaults.setdefault("price_type", DriverZoneMaterialPriceType.FREE)
        defaults.setdefault(
            "material_difficulty_level",
            DriverZoneMaterialDifficultyLevel.BASIC,
        )
        defaults.setdefault("estimated_learning_minutes", 20)
        defaults.setdefault(
            "learning_goal",
            "Kursant wie, jak wykorzystać materiał podczas kolejnej jazdy.",
        )
        defaults.setdefault("price_currency", "PLN")

    post = DriverZonePost.objects.create(**defaults)
    if tags:
        post.tags.set(tags)
    return post


def authenticated_client(user=None):
    client = APIClient()
    client.force_authenticate(user=user or create_user())
    return client


def test_user_can_read_published_driver_zone_post_detail():
    tag = create_tag(slug="manewry", label="Manewry")
    post = create_post(tags=[tag])
    client = authenticated_client()

    response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    assert response.status_code == 200
    assert response.data["uuid"] == str(post.uuid)
    assert response.data["title"] == post.title
    assert response.data["kind"] == DriverZonePostKind.EDUCATIONAL_MATERIAL
    assert response.data["authorName"] == "Adam Instruktor"
    assert response.data["licenseCategory"] == "B"
    assert response.data["materialType"] == DriverZoneMaterialType.ARTICLE
    assert response.data["materialTypeLabel"] == "Artykuł"
    assert response.data["learningCategory"] == DriverZoneLearningCategory.PRACTICAL_EXAM
    assert response.data["courseStage"] == DriverZoneCourseStage.BEFORE_STATE_EXAM
    assert response.data["priceType"] == DriverZoneMaterialPriceType.FREE
    assert response.data["priceCurrency"] == "PLN"
    assert response.data["authorPublishedMaterialsCount"] == 1
    assert response.data["contentFreshnessStatus"] == DriverZoneContentFreshnessStatus.CURRENT
    assert response.data["contentFreshnessStatusLabel"] == "Aktualne"
    assert response.data["contentFreshnessNote"] == ""
    assert response.data["contentLastReviewedAt"] is None
    assert response.data["isFeatured"] is False
    assert response.data["tags"] == [{"value": "manewry", "label": "Manewry"}]


def test_driver_zone_post_detail_increments_view_count():
    post = create_post(view_count=7)
    client = authenticated_client()

    first_response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")
    second_response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    post.refresh_from_db()
    assert first_response.status_code == 200
    assert first_response.data["viewCount"] == 8
    assert second_response.status_code == 200
    assert second_response.data["viewCount"] == 9
    assert post.view_count == 9


def test_driver_zone_post_cta_redirect_increments_click_count():
    post = create_post(
        external_url="https://example.com/material/o-parkowaniu",
        cta_click_count=3,
    )
    client = authenticated_client()

    response = client.get(
        f"/api/v1/driver-zone/posts/{post.uuid}/cta-redirect/",
        {"target": "external"},
    )

    post.refresh_from_db()
    assert response.status_code == 302
    assert response["Location"] == "https://example.com/material/o-parkowaniu"
    assert post.cta_click_count == 4


def test_driver_zone_post_cta_redirect_requires_available_target_url():
    post = create_post()
    client = authenticated_client()

    response = client.get(
        f"/api/v1/driver-zone/posts/{post.uuid}/cta-redirect/",
        {"target": "source"},
    )

    post.refresh_from_db()
    assert response.status_code == 404
    assert post.cta_click_count == 0


def test_driver_zone_post_detail_hides_unpublished_posts():
    post = create_post(status=DriverZonePostStatus.PENDING, published_at=None)
    client = authenticated_client()

    response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    assert response.status_code == 404


def test_driver_zone_post_detail_hides_future_published_posts():
    post = create_post(published_at=timezone.now() + timedelta(days=1))
    client = authenticated_client()

    response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    assert response.status_code == 404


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


def test_driver_zone_post_list_filters_by_search_license_category_city_and_tag():
    exam_tag = create_tag(slug="egzamin", label="Egzamin")
    job_tag = create_tag(slug="praca", label="Praca")
    matching_post = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Kierowca kat. B do dostaw miejskich",
        city="Warszawa",
        license_category="B",
        employer_verification_status=DriverZoneEmployerVerificationStatus.DRIVELY_PARTNER,
        job_offer_type=DriverZoneJobOfferType.DELIVERY_DRIVER,
        job_contract_type=DriverZoneJobContractType.EMPLOYMENT_CONTRACT,
        job_work_mode=DriverZoneJobWorkMode.LOCAL,
        job_experience_level=DriverZoneJobExperienceLevel.NO_EXPERIENCE,
        job_salary_min=5500,
        job_salary_max=7000,
        tags=[job_tag],
    )
    create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Kierowca C+E w transporcie międzynarodowym",
        city="Poznań",
        license_category="C+E",
        job_offer_type=DriverZoneJobOfferType.DRIVER_CATEGORY_CE,
        job_work_mode=DriverZoneJobWorkMode.INTERNATIONAL,
        job_experience_level=DriverZoneJobExperienceLevel.PROFESSIONAL_EXPERIENCE,
        job_salary_min=11000,
        job_salary_max=15000,
        tags=[job_tag],
    )
    create_post(
        title="Jak przygotować się do egzaminu praktycznego",
        license_category="B",
        tags=[exam_tag],
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {
            "kind": DriverZonePostKind.JOB_OFFER,
            "search": "dostaw",
            "licenseCategory": "B",
            "city": "Warszawa",
            "tag": "praca",
            "employerVerificationStatus": DriverZoneEmployerVerificationStatus.DRIVELY_PARTNER,
            "jobOfferType": DriverZoneJobOfferType.DELIVERY_DRIVER,
            "jobContractType": DriverZoneJobContractType.EMPLOYMENT_CONTRACT,
            "jobWorkMode": DriverZoneJobWorkMode.LOCAL,
            "jobExperienceLevel": DriverZoneJobExperienceLevel.NO_EXPERIENCE,
            "jobSalaryRange": DriverZoneJobSalaryRange.FROM_6000_TO_9000,
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(matching_post.uuid)


def test_driver_zone_post_list_sorts_by_newest_by_default():
    older_post = create_post(
        title="Starszy wysoko oceniony materiał",
        published_at=timezone.now() - timedelta(days=2),
        rating_average=Decimal("5.00"),
        rating_count=3,
    )
    newer_post = create_post(
        title="Nowszy materiał edukacyjny",
        published_at=timezone.now() - timedelta(days=1),
        rating_average=Decimal("2.00"),
        rating_count=1,
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {"kind": DriverZonePostKind.EDUCATIONAL_MATERIAL},
    )

    assert response.status_code == 200
    assert [item["uuid"] for item in response.data["items"]] == [
        str(newer_post.uuid),
        str(older_post.uuid),
    ]


def test_driver_zone_post_list_sorts_featured_posts_first():
    newest_regular_post = create_post(
        title="Najnowsza zwykła aktualność",
        kind=DriverZonePostKind.LEGAL_UPDATE,
        published_at=timezone.now(),
        is_featured=False,
    )
    older_featured_post = create_post(
        title="Polecana starsza aktualność",
        kind=DriverZonePostKind.LEGAL_UPDATE,
        published_at=timezone.now() - timedelta(days=2),
        is_featured=True,
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "sort": DriverZonePostSort.FEATURED,
        },
    )

    assert response.status_code == 200
    assert [item["uuid"] for item in response.data["items"]] == [
        str(older_featured_post.uuid),
        str(newest_regular_post.uuid),
    ]
    assert response.data["items"][0]["isFeatured"] is True


def test_driver_zone_post_list_sorts_by_popularity():
    least_popular_post = create_post(
        title="Najmniej popularny poradnik",
        published_at=timezone.now(),
        view_count=12,
        cta_click_count=8,
    )
    most_popular_post = create_post(
        title="Najpopularniejszy poradnik",
        published_at=timezone.now() - timedelta(days=1),
        view_count=80,
        cta_click_count=2,
    )
    middle_popular_post = create_post(
        title="Średnio popularny poradnik",
        published_at=timezone.now() - timedelta(days=2),
        view_count=40,
        cta_click_count=12,
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "sort": DriverZonePostSort.POPULAR,
        },
    )

    assert response.status_code == 200
    assert [item["uuid"] for item in response.data["items"]] == [
        str(most_popular_post.uuid),
        str(middle_popular_post.uuid),
        str(least_popular_post.uuid),
    ]
    assert response.data["items"][0]["viewCount"] == 80
    assert response.data["items"][0]["ctaClickCount"] == 2


def test_driver_zone_legal_update_detail_includes_editorial_metadata():
    effective_from = timezone.now().date() + timedelta(days=5)
    last_verified_at = timezone.now()
    post = create_post(
        kind=DriverZonePostKind.LEGAL_UPDATE,
        title="Zmiana w organizacji egzaminów praktycznych",
        legal_scope=DriverZoneLegalUpdateScope.LOCAL,
        legal_impact_level=DriverZoneLegalImpactLevel.IMPORTANT_FOR_LEARNERS,
        effective_from=effective_from,
        summary_for_learners="Sprawdź termin egzaminu i wymagane dokumenty.",
        summary_for_schools="Przypomnij kursantom o zmianie przed egzaminem.",
        summary_for_instructors="Omów zmianę podczas ostatniej jazdy.",
        summary_for_professional_drivers="Zmiana nie wpływa na kierowców zawodowych.",
        last_verified_at=last_verified_at,
        checked_by_name="Redakcja Drively",
        checked_by_role="Zespół redakcyjny",
    )
    client = authenticated_client()

    response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    assert response.status_code == 200
    assert response.data["legalScope"] == DriverZoneLegalUpdateScope.LOCAL
    assert response.data["legalScopeLabel"] == "Lokalna"
    assert (
        response.data["legalImpactLevel"]
        == DriverZoneLegalImpactLevel.IMPORTANT_FOR_LEARNERS
    )
    assert response.data["legalImpactLevelLabel"] == "Ważna dla kursantów"
    assert response.data["effectiveFrom"] == effective_from.isoformat()
    assert response.data["summaryForLearners"].startswith("Sprawdź termin")
    assert response.data["summaryForSchools"].startswith("Przypomnij")
    assert response.data["summaryForInstructors"].startswith("Omów")
    assert response.data["summaryForProfessionalDrivers"].startswith("Zmiana")
    assert response.data["lastVerifiedAt"] is not None
    assert response.data["checkedByName"] == "Redakcja Drively"
    assert response.data["checkedByRole"] == "Zespół redakcyjny"
    assert response.data["updatedAt"] is not None


def test_driver_zone_legal_update_list_filters_by_scope_and_impact():
    matching_post = create_post(
        kind=DriverZonePostKind.LEGAL_UPDATE,
        title="Lokalna zmiana dla kursantów w WORD",
        legal_scope=DriverZoneLegalUpdateScope.LOCAL,
        legal_impact_level=DriverZoneLegalImpactLevel.IMPORTANT_FOR_LEARNERS,
        city="Warszawa",
    )
    create_post(
        kind=DriverZonePostKind.LEGAL_UPDATE,
        title="Krajowa informacja redakcyjna",
        legal_scope=DriverZoneLegalUpdateScope.NATIONAL,
        legal_impact_level=DriverZoneLegalImpactLevel.INFORMATIONAL,
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "legalScope": DriverZoneLegalUpdateScope.LOCAL,
            "legalImpactLevel": DriverZoneLegalImpactLevel.IMPORTANT_FOR_LEARNERS,
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(matching_post.uuid)


def test_driver_zone_legal_update_list_filters_active_alerts():
    matching_post = create_post(
        kind=DriverZonePostKind.LEGAL_UPDATE,
        title="Pilny alert o dokumentach przed egzaminem",
        is_legal_alert=True,
        legal_alert_title="Sprawdź dokumenty przed egzaminem",
        legal_alert_summary="Brak dokumentu może oznaczać zmianę terminu.",
        legal_alert_expires_at=timezone.now() + timedelta(days=3),
    )
    create_post(
        kind=DriverZonePostKind.LEGAL_UPDATE,
        title="Zwykła aktualność bez alertu",
        is_legal_alert=False,
    )
    create_post(
        kind=DriverZonePostKind.LEGAL_UPDATE,
        title="Wygaszony alert prawny",
        is_legal_alert=True,
        legal_alert_expires_at=timezone.now() - timedelta(days=1),
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "legalAlertOnly": "true",
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(matching_post.uuid)
    assert response.data["items"][0]["isLegalAlert"] is True
    assert (
        response.data["items"][0]["legalAlertTitle"]
        == "Sprawdź dokumenty przed egzaminem"
    )
    assert response.data["items"][0]["legalAlertSummary"].startswith(
        "Brak dokumentu"
    )
    assert response.data["items"][0]["legalAlertExpiresAt"] is not None


def test_driver_zone_legal_update_filter_options_include_scope_and_impact():
    create_post(
        kind=DriverZonePostKind.LEGAL_UPDATE,
        title="Lokalny komunikat dla instruktorów",
        legal_scope=DriverZoneLegalUpdateScope.LOCAL,
        legal_impact_level=DriverZoneLegalImpactLevel.IMPORTANT_FOR_INSTRUCTORS,
    )
    create_post(
        title="Materiał spoza aktualności",
        legal_scope=DriverZoneLegalUpdateScope.NATIONAL,
        legal_impact_level=DriverZoneLegalImpactLevel.INFORMATIONAL,
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/post-filters/",
        {"kind": DriverZonePostKind.LEGAL_UPDATE},
    )

    assert response.status_code == 200
    assert response.data["legalScopes"] == [
        {"value": "LOCAL", "label": "Lokalna"}
    ]
    assert response.data["legalImpactLevels"] == [
        {
            "value": "IMPORTANT_FOR_INSTRUCTORS",
            "label": "Ważna dla instruktorów",
        }
    ]


def test_driver_zone_post_list_filters_featured_only():
    featured_post = create_post(
        title="Polecany materiał do nauki manewrów",
        is_featured=True,
    )
    create_post(title="Zwykły materiał do nauki manewrów", is_featured=False)
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "featuredOnly": "true",
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(featured_post.uuid)


def test_driver_zone_post_list_filters_by_content_freshness_status():
    matching_post = create_post(
        title="Nieaktualna aktualność o formalnościach",
        kind=DriverZonePostKind.LEGAL_UPDATE,
        content_freshness_status=DriverZoneContentFreshnessStatus.OUTDATED,
        content_freshness_note="Zasady opisane we wpisie zostały zastąpione nowszym komunikatem.",
        content_last_reviewed_at=timezone.now() - timedelta(days=20),
    )
    create_post(
        title="Aktualny poradnik o formalnościach",
        kind=DriverZonePostKind.LEGAL_UPDATE,
        content_freshness_status=DriverZoneContentFreshnessStatus.CURRENT,
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "contentFreshnessStatus": DriverZoneContentFreshnessStatus.OUTDATED,
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(matching_post.uuid)
    assert response.data["items"][0]["contentFreshnessStatusLabel"] == "Nieaktualne"
    assert response.data["items"][0]["contentFreshnessNote"].startswith("Zasady")
    assert response.data["items"][0]["contentLastReviewedAt"] is not None


def test_driver_zone_post_filter_options_include_content_freshness_statuses():
    create_post(
        title="Materiał do ponownej weryfikacji",
        content_freshness_status=DriverZoneContentFreshnessStatus.NEEDS_REVIEW,
    )
    create_post(
        title="Aktualny materiał",
        content_freshness_status=DriverZoneContentFreshnessStatus.CURRENT,
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/post-filters/",
        {"kind": DriverZonePostKind.EDUCATIONAL_MATERIAL},
    )

    assert response.status_code == 200
    assert response.data["contentFreshnessStatuses"] == [
        {"value": "CURRENT", "label": "Aktualne"},
        {"value": "NEEDS_REVIEW", "label": "Wymaga weryfikacji"},
    ]


def test_driver_zone_material_list_filters_by_material_metadata():
    matching_post = create_post(
        title="Płatne wideo o parkowaniu przed egzaminem",
        material_type=DriverZoneMaterialType.VIDEO,
        learning_category=DriverZoneLearningCategory.PARKING,
        course_stage=DriverZoneCourseStage.BEFORE_STATE_EXAM,
        price_type=DriverZoneMaterialPriceType.PAID,
        price_amount=Decimal("39.00"),
        material_difficulty_level=DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
        estimated_learning_minutes=45,
        learning_goal="Kursant wie, jak zaplanować jazdę miejską po materiale.",
    )
    create_post(
        title="Darmowa checklista przed pierwszą jazdą",
        material_type=DriverZoneMaterialType.CHECKLIST,
        learning_category=DriverZoneLearningCategory.CITY_DRIVING,
        course_stage=DriverZoneCourseStage.FIRST_DRIVES,
        price_type=DriverZoneMaterialPriceType.FREE,
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "materialType": DriverZoneMaterialType.VIDEO,
            "learningCategory": DriverZoneLearningCategory.PARKING,
            "courseStage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "priceType": DriverZoneMaterialPriceType.PAID,
            "materialDifficultyLevel": DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(matching_post.uuid)
    assert response.data["items"][0]["priceAmount"] == Decimal("39.00")


def test_driver_zone_material_list_filters_by_quality_metadata():
    matching_post = create_post(
        title="Średni materiał o parkowaniu",
        material_difficulty_level=DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
        estimated_learning_minutes=35,
        learning_goal="Kursant potrafi przećwiczyć parkowanie według checklisty.",
        recommended_after_problem="Błędy przy parkowaniu równoległym.",
    )
    create_post(
        title="Krótka checklista dla początkujących",
        material_difficulty_level=DriverZoneMaterialDifficultyLevel.BASIC,
        estimated_learning_minutes=12,
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "materialDifficultyLevel": DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
            "materialDurationRange": DriverZoneMaterialDurationRange.FROM_30_TO_60,
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(matching_post.uuid)
    assert response.data["items"][0]["materialDifficultyLevelLabel"] == "Średniozaawansowany"
    assert response.data["items"][0]["materialDurationRangeLabel"] == "30-60 min"
    assert response.data["items"][0]["learningGoal"].startswith("Kursant potrafi")


def test_driver_zone_material_filter_options_include_quality_metadata():
    create_post(
        title="Krótki materiał podstawowy",
        material_difficulty_level=DriverZoneMaterialDifficultyLevel.BASIC,
        estimated_learning_minutes=12,
    )
    create_post(
        title="Dłuższy materiał średni",
        material_difficulty_level=DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
        estimated_learning_minutes=45,
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/post-filters/",
        {"kind": DriverZonePostKind.EDUCATIONAL_MATERIAL},
    )

    assert response.status_code == 200
    assert response.data["materialDifficultyLevels"] == [
        {"value": "BASIC", "label": "Podstawowy"},
        {"value": "INTERMEDIATE", "label": "Średniozaawansowany"},
    ]
    assert response.data["materialDurationRanges"] == [
        {"value": "UP_TO_15", "label": "do 15 min"},
        {"value": "FROM_30_TO_60", "label": "30-60 min"},
    ]


def test_driver_zone_material_list_sorts_by_highest_rated():
    unrated_post = create_post(
        title="Najnowszy materiał bez ocen",
        published_at=timezone.now(),
        rating_average=Decimal("0.00"),
        rating_count=0,
    )
    lower_rated_post = create_post(
        title="Materiał oceniony na cztery gwiazdki",
        published_at=timezone.now() - timedelta(days=1),
        rating_average=Decimal("4.00"),
        rating_count=8,
    )
    highest_rated_post = create_post(
        title="Najwyżej oceniony materiał",
        published_at=timezone.now() - timedelta(days=2),
        rating_average=Decimal("5.00"),
        rating_count=2,
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "sort": DriverZonePostSort.HIGHEST_RATED,
        },
    )

    assert response.status_code == 200
    assert [item["uuid"] for item in response.data["items"]] == [
        str(highest_rated_post.uuid),
        str(lower_rated_post.uuid),
        str(unrated_post.uuid),
    ]


def test_driver_zone_post_filters_are_scoped_to_kind():
    material_tag = create_tag(slug="manewry", label="Manewry")
    job_tag = create_tag(slug="praca", label="Praca")
    create_post(tags=[material_tag], license_category="B")
    create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Kierowca kat. C w firmie transportowej",
        city="Gdańsk",
        license_category="C",
        employer_verification_status=DriverZoneEmployerVerificationStatus.VERIFIED_COMPANY,
        job_offer_type=DriverZoneJobOfferType.DRIVER_CATEGORY_C,
        job_contract_type=DriverZoneJobContractType.B2B,
        job_work_mode=DriverZoneJobWorkMode.NATIONAL,
        job_experience_level=DriverZoneJobExperienceLevel.EXPERIENCE_REQUIRED,
        job_salary_min=7500,
        job_salary_max=9500,
        tags=[job_tag],
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/post-filters/",
        {"kind": DriverZonePostKind.JOB_OFFER},
    )

    assert response.status_code == 200
    assert response.data == {
        "licenseCategories": [{"value": "C", "label": "C"}],
        "cities": [{"value": "Gdańsk", "label": "Gdańsk"}],
        "materialTypes": [],
        "learningCategories": [],
        "courseStages": [],
        "priceTypes": [],
        "materialDifficultyLevels": [],
        "materialDurationRanges": [],
        "legalScopes": [],
        "legalImpactLevels": [],
        "contentFreshnessStatuses": [{"value": "CURRENT", "label": "Aktualne"}],
        "employerVerificationStatuses": [
            {"value": "VERIFIED_COMPANY", "label": "Zweryfikowana firma"}
        ],
        "jobOfferTypes": [
            {"value": "DRIVER_CATEGORY_C", "label": "Kierowca kat. C"}
        ],
        "jobContractTypes": [{"value": "B2B", "label": "B2B"}],
        "jobWorkModes": [{"value": "NATIONAL", "label": "Krajowa"}],
        "jobExperienceLevels": [
            {"value": "EXPERIENCE_REQUIRED", "label": "Wymagane doświadczenie"}
        ],
        "jobSalaryRanges": [
            {"value": "FROM_6000_TO_9000", "label": "6 000-9 000 PLN"},
            {"value": "FROM_9000_TO_12000", "label": "9 000-12 000 PLN"},
        ],
        "tags": [{"value": "praca", "label": "Praca"}],
    }


def test_user_can_submit_educational_material_for_moderation():
    tag = create_tag(slug="manewry", label="Manewry")
    user = create_user(email="material-author@example.com")
    client = authenticated_client(user)

    response = client.post(
        "/api/v1/driver-zone/educational-material-submissions/",
        {
            "title": "Jak ćwiczyć parkowanie równoległe po kursie?",
            "excerpt": "Praktyczny materiał dla kursantów, którzy chcą uporządkować manewry przed egzaminem.",
            "content": "Materiał pokazuje, jak przygotować stanowisko, obserwować otoczenie i ćwiczyć parkowanie równoległe bez utrwalania złych nawyków przed egzaminem praktycznym.",
            "authorName": "Adam Instruktor",
            "organizationName": "Materiały dla kursantów",
            "externalUrl": "https://example.com/parkowanie",
            "city": "Warszawa",
            "licenseCategory": "B",
            "materialType": DriverZoneMaterialType.VIDEO,
            "learningCategory": DriverZoneLearningCategory.PARKING,
            "courseStage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "priceType": DriverZoneMaterialPriceType.FREEMIUM,
            "materialDifficultyLevel": DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
            "estimatedLearningMinutes": 35,
            "learningGoal": "Kursant potrafi rozłożyć parkowanie równoległe na proste punkty kontrolne.",
            "practiceTasks": "Wykonaj trzy powtórzenia manewru i zapisz, gdzie pojawia się największa korekta.",
            "recommendedAfterProblem": "Nieudane parkowanie równoległe albo brak kontroli toru jazdy.",
            "priceAmount": "29.00",
            "priceCurrency": "pln",
            "purchaseUrl": "https://example.com/parkowanie-kup",
            "isDrivelyIntermediated": True,
            "commercialLabel": DriverZoneCommercialLabel.PARTNER_MATERIAL,
            "authorRole": "Instruktor nauki jazdy",
            "authorCity": "Warszawa",
            "authorSchoolName": "OSK Demo",
            "authorUrl": "https://example.com/autor/adam",
            "authorBio": "Instruktor specjalizujący się w manewrach egzaminacyjnych.",
            "tags": [tag.slug],
        },
        format="json",
    )

    assert response.status_code == 201
    post = DriverZonePost.objects.get(uuid=response.data["uuid"])
    assert post.kind == DriverZonePostKind.EDUCATIONAL_MATERIAL
    assert post.status == DriverZonePostStatus.PENDING
    assert post.author == user
    assert post.published_at is None
    assert post.material_type == DriverZoneMaterialType.VIDEO
    assert post.learning_category == DriverZoneLearningCategory.PARKING
    assert post.course_stage == DriverZoneCourseStage.BEFORE_STATE_EXAM
    assert post.price_type == DriverZoneMaterialPriceType.FREEMIUM
    assert post.material_difficulty_level == DriverZoneMaterialDifficultyLevel.INTERMEDIATE
    assert post.estimated_learning_minutes == 35
    assert post.learning_goal.startswith("Kursant potrafi")
    assert post.practice_tasks.startswith("Wykonaj trzy")
    assert post.recommended_after_problem.startswith("Nieudane parkowanie")
    assert post.price_amount == Decimal("29.00")
    assert post.price_currency == "PLN"
    assert post.purchase_url == "https://example.com/parkowanie-kup"
    assert post.is_drively_intermediated is True
    assert post.commercial_label == DriverZoneCommercialLabel.PARTNER_MATERIAL
    assert post.author_role == "Instruktor nauki jazdy"
    assert post.author_city == "Warszawa"
    assert post.author_school_name == "OSK Demo"
    assert post.author_url == "https://example.com/autor/adam"
    assert post.author_bio.startswith("Instruktor specjalizujący")
    assert post.tags.get() == tag
    assert response.data["materialType"] == DriverZoneMaterialType.VIDEO
    assert response.data["materialDifficultyLevel"] == DriverZoneMaterialDifficultyLevel.INTERMEDIATE
    assert response.data["estimatedLearningMinutes"] == 35
    assert response.data["materialDurationRangeLabel"] == "30-60 min"
    assert response.data["priceType"] == DriverZoneMaterialPriceType.FREEMIUM
    assert response.data["publishedAt"] is None


def test_material_submission_is_rate_limited_per_author():
    user = create_user(email="limited-author@example.com")
    create_post(
        author=user,
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        created_at=timezone.now(),
    )
    client = authenticated_client(user)

    response = client.post(
        "/api/v1/driver-zone/educational-material-submissions/",
        {
            "title": "Jak ćwiczyć obserwację na skrzyżowaniach?",
            "excerpt": "Krótki poradnik dla kursantów, którzy chcą poprawić obserwację przed egzaminem.",
            "content": "Materiał opisuje, jak ćwiczyć obserwację lusterek, martwych pól oraz pierwszeństwa na skrzyżowaniach podczas samodzielnej powtórki materiału.",
            "materialType": DriverZoneMaterialType.ARTICLE,
            "learningCategory": DriverZoneLearningCategory.INTERSECTIONS,
            "courseStage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "priceType": DriverZoneMaterialPriceType.FREE,
            "materialDifficultyLevel": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimatedLearningMinutes": 15,
            "learningGoal": "Kursant wie, jak ćwiczyć obserwację na najbliższej jeździe.",
        },
        format="json",
    )

    assert response.status_code == 400
    assert DriverZonePost.objects.filter(
        author=user,
        title="Jak ćwiczyć obserwację na skrzyżowaniach?",
    ).count() == 0


def test_material_submission_requires_meaningful_content():
    client = authenticated_client()

    response = client.post(
        "/api/v1/driver-zone/educational-material-submissions/",
        {
            "title": "Abc",
            "excerpt": "Za krótko",
            "content": "Za krótko",
        },
        format="json",
    )

    assert response.status_code == 400
    assert DriverZonePost.objects.count() == 0


def test_material_submission_requires_price_for_paid_materials():
    client = authenticated_client()

    response = client.post(
        "/api/v1/driver-zone/educational-material-submissions/",
        {
            "title": "Kurs online o bezpiecznej jeździe miejskiej",
            "excerpt": "Materiał dla kursantów, którzy chcą uporządkować jazdę po mieście.",
            "content": "Materiał opisuje ćwiczenia obserwacji, planowania pasa ruchu i zachowania na skrzyżowaniach w ruchu miejskim przed egzaminem praktycznym.",
            "materialType": DriverZoneMaterialType.ONLINE_COURSE,
            "learningCategory": DriverZoneLearningCategory.CITY_DRIVING,
            "courseStage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "priceType": DriverZoneMaterialPriceType.PAID,
            "materialDifficultyLevel": DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
            "estimatedLearningMinutes": 40,
            "learningGoal": "Kursant potrafi zaplanować bezpieczną jazdę miejską.",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "priceAmount" in response.data
    assert DriverZonePost.objects.count() == 0


def test_material_submission_rejects_unknown_tags():
    client = authenticated_client()

    response = client.post(
        "/api/v1/driver-zone/educational-material-submissions/",
        {
            "title": "Jak ćwiczyć zmianę pasa ruchu?",
            "excerpt": "Poradnik dla kursantów, którzy chcą lepiej rozumieć zmianę pasa ruchu.",
            "content": "Materiał opisuje obserwację lusterek, sygnalizowanie manewru i ocenę odległości podczas zmiany pasa ruchu w ruchu miejskim.",
            "materialType": DriverZoneMaterialType.ARTICLE,
            "learningCategory": DriverZoneLearningCategory.CITY_DRIVING,
            "courseStage": DriverZoneCourseStage.FIRST_DRIVES,
            "priceType": DriverZoneMaterialPriceType.FREE,
            "materialDifficultyLevel": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimatedLearningMinutes": 20,
            "learningGoal": "Kursant wie, jak świadomie ćwiczyć zmianę pasa ruchu.",
            "tags": ["nieistniejacy-tag"],
        },
        format="json",
    )

    assert response.status_code == 400
    assert DriverZonePost.objects.count() == 0


def test_material_submission_rejects_too_many_inline_links():
    client = authenticated_client()

    response = client.post(
        "/api/v1/driver-zone/educational-material-submissions/",
        {
            "title": "Zbiór materiałów o parkowaniu równoległym",
            "excerpt": "Poradnik zbierający kilka źródeł do spokojnej nauki parkowania.",
            "content": (
                "Materiał opisuje plan nauki parkowania i odsyła do zbyt wielu "
                "adresów: https://example.com/a https://example.com/b "
                "https://example.com/c https://example.com/d."
            ),
            "materialType": DriverZoneMaterialType.ARTICLE,
            "learningCategory": DriverZoneLearningCategory.PARKING,
            "courseStage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "priceType": DriverZoneMaterialPriceType.FREE,
            "materialDifficultyLevel": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimatedLearningMinutes": 20,
            "learningGoal": "Kursant wie, jak rozłożyć naukę parkowania na krótkie ćwiczenia.",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "nonFieldErrors" in response.data
    assert DriverZonePost.objects.count() == 0


def test_material_submission_rejects_shortened_links():
    client = authenticated_client()

    response = client.post(
        "/api/v1/driver-zone/educational-material-submissions/",
        {
            "title": "Materiał wideo o obserwacji na rondach",
            "excerpt": "Poradnik dla kursantów, którzy chcą lepiej ćwiczyć obserwację na rondach.",
            "content": "Materiał opisuje obserwację znaków, pasów ruchu i martwych pól przed wjazdem oraz zjazdem z ronda.",
            "externalUrl": "https://bit.ly/ronda-demo",
            "materialType": DriverZoneMaterialType.VIDEO,
            "learningCategory": DriverZoneLearningCategory.ROUNDABOUTS,
            "courseStage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "priceType": DriverZoneMaterialPriceType.FREE,
            "materialDifficultyLevel": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimatedLearningMinutes": 20,
            "learningGoal": "Kursant wie, jak przygotować obserwację przed wjazdem na rondo.",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "externalUrl" in response.data
    assert DriverZonePost.objects.count() == 0


def test_material_submission_rejects_passing_guarantees():
    client = authenticated_client()

    response = client.post(
        "/api/v1/driver-zone/educational-material-submissions/",
        {
            "title": "Gwarancja zdania egzaminu praktycznego",
            "excerpt": "Poradnik dla kursantów szukających uporządkowania nauki przed egzaminem.",
            "content": "Materiał opisuje legalne sposoby przygotowania, analizę błędów i plan pracy z instruktorem przed kolejnym podejściem.",
            "materialType": DriverZoneMaterialType.ARTICLE,
            "learningCategory": DriverZoneLearningCategory.PRACTICAL_EXAM,
            "courseStage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "priceType": DriverZoneMaterialPriceType.FREE,
            "materialDifficultyLevel": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimatedLearningMinutes": 20,
            "learningGoal": "Kursant wie, jak uczciwie zaplanować powtórkę przed egzaminem.",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "title" in response.data
    assert DriverZonePost.objects.count() == 0


def test_driver_zone_post_list_hides_expired_job_offers():
    active_post = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Aktywna oferta pracy dla kierowcy kat. B",
        expires_at=timezone.now() + timedelta(days=3),
    )
    expired_post = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Wygasła oferta pracy dla kierowcy kat. B",
        expires_at=timezone.now() - timedelta(days=1),
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {"kind": DriverZonePostKind.JOB_OFFER},
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(active_post.uuid)
    assert response.data["items"][0]["expiresAt"] is not None
    assert expired_post.title not in {item["title"] for item in response.data["items"]}


def test_driver_zone_post_detail_hides_expired_job_offer():
    post = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        expires_at=timezone.now() - timedelta(days=1),
    )
    client = authenticated_client()

    response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    assert response.status_code == 404


def test_job_offer_publish_sets_default_expiration_date():
    post = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        expires_at=None,
    )
    published_at = timezone.now()

    post.publish(published_at=published_at)

    assert post.status == DriverZonePostStatus.PUBLISHED
    assert post.published_at == published_at
    assert post.expires_at == published_at + timedelta(days=30)


def test_user_can_submit_job_offer_for_moderation():
    tag = create_tag(slug="kurier", label="Kurier")
    user = create_user(email="job-author@example.com")
    client = authenticated_client(user)
    application_deadline = (timezone.now() + timedelta(days=7)).date()

    response = client.post(
        "/api/v1/driver-zone/job-offer-submissions/",
        {
            "title": "Kierowca kat. B do dostaw weekendowych",
            "excerpt": (
                "Oferta dla kierowców z kategorią B, którzy chcą pracować "
                "przy dostawach miejskich w weekendy."
            ),
            "content": (
                "Firma szuka kierowcy do lokalnych dostaw miejskich. Wymagane "
                "jest czynne prawo jazdy kat. B, punktualność, kultura osobista "
                "oraz gotowość do pracy w soboty i niedziele."
            ),
            "organizationName": "Weekend Delivery Demo",
            "employerDescription": "Firma demonstracyjna obsługująca weekendowe dostawy miejskie.",
            "employerWebsiteUrl": "https://example.com/weekend-delivery",
            "externalUrl": "https://example.com/praca/weekend-delivery",
            "contactEmail": "jobs@example.com",
            "city": "Warszawa",
            "licenseCategory": "B",
            "jobOfferType": DriverZoneJobOfferType.COURIER,
            "jobContractType": DriverZoneJobContractType.MANDATE_CONTRACT,
            "jobRequirements": (
                "Czynne prawo jazdy kat. B, punktualność i gotowość do pracy "
                "w weekendy przy lokalnych dostawach."
            ),
            "jobResponsibilities": (
                "Realizacja dostaw miejskich, kontakt z klientami oraz dbanie "
                "o samochód służbowy po zakończeniu zmiany."
            ),
            "jobWorkMode": DriverZoneJobWorkMode.LOCAL,
            "jobWorkSystem": "Weekendy, zmiany poranne albo popołudniowe",
            "jobSalary": "Nie podano",
            "jobSalaryMin": None,
            "jobSalaryMax": None,
            "jobBenefits": "Elastyczny grafik, wdrożenie i samochód służbowy na zmianie.",
            "jobApplicationDeadline": application_deadline.isoformat(),
            "isRemoteRecruitment": True,
            "jobExperienceLevel": DriverZoneJobExperienceLevel.NO_EXPERIENCE,
            "tags": [tag.slug],
        },
        format="json",
    )

    assert response.status_code == 201
    post = DriverZonePost.objects.get(uuid=response.data["uuid"])
    assert post.kind == DriverZonePostKind.JOB_OFFER
    assert post.status == DriverZonePostStatus.PENDING
    assert post.author == user
    assert post.organization_name == "Weekend Delivery Demo"
    assert post.employer_verification_status == DriverZoneEmployerVerificationStatus.UNVERIFIED
    assert post.employer_description == "Firma demonstracyjna obsługująca weekendowe dostawy miejskie."
    assert post.employer_website_url == "https://example.com/weekend-delivery"
    assert post.external_url == "https://example.com/praca/weekend-delivery"
    assert post.contact_email == "jobs@example.com"
    assert post.job_offer_type == DriverZoneJobOfferType.COURIER
    assert post.job_contract_type == DriverZoneJobContractType.MANDATE_CONTRACT
    assert post.job_requirements.startswith("Czynne prawo jazdy kat. B")
    assert post.job_responsibilities.startswith("Realizacja dostaw miejskich")
    assert post.job_work_mode == DriverZoneJobWorkMode.LOCAL
    assert post.job_work_system == "Weekendy, zmiany poranne albo popołudniowe"
    assert post.job_salary == "Nie podano"
    assert post.job_salary_min is None
    assert post.job_salary_max is None
    assert post.job_benefits == "Elastyczny grafik, wdrożenie i samochód służbowy na zmianie."
    assert post.job_application_deadline == application_deadline
    assert post.is_remote_recruitment is True
    assert post.job_experience_level == DriverZoneJobExperienceLevel.NO_EXPERIENCE
    assert response.data["employerVerificationStatus"] == DriverZoneEmployerVerificationStatus.UNVERIFIED
    assert response.data["employerVerificationStatusLabel"] == "Niezweryfikowana"
    assert response.data["employerDescription"] == "Firma demonstracyjna obsługująca weekendowe dostawy miejskie."
    assert response.data["employerWebsiteUrl"] == "https://example.com/weekend-delivery"
    assert response.data["jobOfferType"] == DriverZoneJobOfferType.COURIER
    assert response.data["jobOfferTypeLabel"] == "Kurier"
    assert response.data["jobContractType"] == DriverZoneJobContractType.MANDATE_CONTRACT
    assert response.data["jobContractTypeLabel"] == "Umowa zlecenie"
    assert response.data["jobWorkMode"] == DriverZoneJobWorkMode.LOCAL
    assert response.data["jobWorkModeLabel"] == "Lokalna"
    assert response.data["jobSalary"] == "Nie podano"
    assert response.data["jobSalaryMin"] is None
    assert response.data["jobSalaryMax"] is None
    assert response.data["jobBenefits"] == "Elastyczny grafik, wdrożenie i samochód służbowy na zmianie."
    assert response.data["jobApplicationDeadline"] == application_deadline.isoformat()
    assert response.data["isRemoteRecruitment"] is True
    assert response.data["jobExperienceLevel"] == DriverZoneJobExperienceLevel.NO_EXPERIENCE
    assert response.data["jobExperienceLevelLabel"] == "Bez doświadczenia"
    assert response.data["contactEmail"] == "jobs@example.com"
    assert post.published_at is None
    assert post.expires_at is None
    assert post.tags.get() == tag
    assert response.data["expiresAt"] is None


def test_job_offer_submission_is_rate_limited_per_author():
    user = create_user(email="limited-job-author@example.com")
    create_post(
        author=user,
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        created_at=timezone.now(),
    )
    client = authenticated_client(user)

    response = client.post(
        "/api/v1/driver-zone/job-offer-submissions/",
        {
            "title": "Kierowca kat. B do przewozów lokalnych",
            "excerpt": (
                "Oferta dla kierowcy z kategorią B w przewozach lokalnych "
                "na terenie miasta."
            ),
            "content": (
                "Firma szuka kierowcy z kategorią B do codziennych przewozów "
                "lokalnych. Wymagane są punktualność, aktualne dokumenty "
                "oraz bezpieczny styl jazdy."
            ),
            "organizationName": "Local Transport Demo",
            "externalUrl": "https://example.com/praca/local-transport",
            "city": "Poznań",
            "licenseCategory": "B",
            "jobOfferType": DriverZoneJobOfferType.COURIER,
            "jobContractType": DriverZoneJobContractType.MANDATE_CONTRACT,
            "jobRequirements": (
                "Prawo jazdy kat. B, punktualność i aktualne dokumenty "
                "potrzebne do bezpiecznej pracy lokalnej."
            ),
            "jobResponsibilities": (
                "Codzienne przewozy lokalne, kontakt z klientem i rozliczanie "
                "zleceń po zakończonej trasie."
            ),
            "jobWorkMode": DriverZoneJobWorkMode.LOCAL,
            "jobWorkSystem": "Codziennie w domu, zmiany dzienne",
            "jobSalary": "6 000-7 500 PLN brutto / mies.",
            "jobSalaryMin": 6000,
            "jobSalaryMax": 7500,
            "jobExperienceLevel": DriverZoneJobExperienceLevel.EXPERIENCE_WELCOME,
        },
        format="json",
    )

    assert response.status_code == 400
    assert DriverZonePost.objects.filter(
        author=user,
        title="Kierowca kat. B do przewozów lokalnych",
    ).count() == 0



def test_job_offer_submission_rejects_invalid_salary_range():
    client = authenticated_client()

    response = client.post(
        "/api/v1/driver-zone/job-offer-submissions/",
        {
            "title": "Kierowca kat. B do stałych dostaw",
            "excerpt": (
                "Oferta dla kierowcy z kategorią B przy stałych dostawach "
                "miejskich i jasnych warunkach wynagrodzenia."
            ),
            "content": (
                "Firma szuka kierowcy z kategorią B do stałych dostaw miejskich. "
                "Oferta zawiera wymagania, obowiązki oraz system pracy potrzebny "
                "do oceny ogłoszenia przed publikacją."
            ),
            "organizationName": "Invalid Salary Demo",
            "contactEmail": "jobs@example.com",
            "city": "Warszawa",
            "licenseCategory": "B",
            "jobOfferType": DriverZoneJobOfferType.DELIVERY_DRIVER,
            "jobContractType": DriverZoneJobContractType.EMPLOYMENT_CONTRACT,
            "jobRequirements": (
                "Prawo jazdy kat. B, punktualność i odpowiedzialność przy "
                "realizacji stałych dostaw miejskich."
            ),
            "jobResponsibilities": (
                "Realizacja dostaw, kontakt z klientami oraz dbanie o pojazd "
                "służbowy po zakończeniu zmiany."
            ),
            "jobWorkMode": DriverZoneJobWorkMode.LOCAL,
            "jobWorkSystem": "Zmiany dzienne od poniedziałku do piątku",
            "jobSalary": "9 000-8 000 PLN brutto / mies.",
            "jobSalaryMin": 9000,
            "jobSalaryMax": 8000,
            "jobExperienceLevel": DriverZoneJobExperienceLevel.EXPERIENCE_WELCOME,
        },
        format="json",
    )

    assert response.status_code == 400
    assert (
        DriverZonePost.objects.filter(
            title="Kierowca kat. B do stałych dostaw"
        ).count()
        == 0
    )


def test_job_offer_submission_rejects_past_application_deadline():
    client = authenticated_client()
    past_deadline = (timezone.now() - timedelta(days=1)).date()

    response = client.post(
        "/api/v1/driver-zone/job-offer-submissions/",
        {
            "title": "Kierowca kat. B z zakończoną rekrutacją",
            "excerpt": (
                "Oferta dla kierowcy z kategorią B, która nie powinna przejść "
                "moderacji z terminem aplikowania z przeszłości."
            ),
            "content": (
                "Firma szuka kierowcy z kategorią B do pracy lokalnej, ale "
                "zgłoszenie zawiera nieaktualny termin aplikowania i powinno "
                "zostać odrzucone przez walidację formularza."
            ),
            "organizationName": "Past Deadline Demo",
            "contactEmail": "jobs@example.com",
            "city": "Warszawa",
            "licenseCategory": "B",
            "jobOfferType": DriverZoneJobOfferType.COURIER,
            "jobContractType": DriverZoneJobContractType.MANDATE_CONTRACT,
            "jobRequirements": (
                "Prawo jazdy kat. B, punktualność i gotowość do pracy "
                "przy lokalnych dostawach miejskich."
            ),
            "jobResponsibilities": (
                "Realizacja przewozów miejskich, kontakt z klientami i dbanie "
                "o pojazd po każdej zmianie."
            ),
            "jobWorkMode": DriverZoneJobWorkMode.LOCAL,
            "jobWorkSystem": "Zmiany dzienne od poniedziałku do piątku",
            "jobSalary": "Nie podano",
            "jobApplicationDeadline": past_deadline.isoformat(),
            "jobExperienceLevel": DriverZoneJobExperienceLevel.NO_EXPERIENCE,
        },
        format="json",
    )

    assert response.status_code == 400
    assert "jobApplicationDeadline" in response.data
    assert (
        DriverZonePost.objects.filter(
            title="Kierowca kat. B z zakończoną rekrutacją"
        ).count()
        == 0
    )


def test_job_offer_submission_rejects_shortened_application_links():
    client = authenticated_client()

    response = client.post(
        "/api/v1/driver-zone/job-offer-submissions/",
        {
            "title": "Kierowca kat. B do dostaw miejskich",
            "excerpt": "Oferta dla kierowców szukających lokalnej pracy w dostawach miejskich.",
            "content": "Firma szuka kierowcy do lokalnych dostaw miejskich z jasnym grafikiem i wdrożeniem stanowiskowym dla nowych osób.",
            "organizationName": "Demo Delivery",
            "externalUrl": "https://tinyurl.com/rekrutacja-demo",
            "city": "Warszawa",
            "licenseCategory": "B",
            "jobOfferType": DriverZoneJobOfferType.COURIER,
            "jobContractType": DriverZoneJobContractType.EMPLOYMENT_CONTRACT,
            "jobRequirements": "Prawo jazdy kat. B, punktualność i kultura osobista.",
            "jobResponsibilities": "Realizacja dostaw miejskich i dbanie o samochód służbowy.",
            "jobWorkMode": DriverZoneJobWorkMode.LOCAL,
            "jobWorkSystem": "Zmiany dzienne",
            "jobSalary": "Nie podano",
            "jobExperienceLevel": DriverZoneJobExperienceLevel.NO_EXPERIENCE,
        },
        format="json",
    )

    assert response.status_code == 400
    assert "externalUrl" in response.data
    assert DriverZonePost.objects.count() == 0


def test_job_offer_submission_rejects_illegal_document_promises():
    client = authenticated_client()

    response = client.post(
        "/api/v1/driver-zone/job-offer-submissions/",
        {
            "title": "Kierowca kat. B do dostaw miejskich",
            "excerpt": "Oferta dla kierowców szukających lokalnej pracy w dostawach miejskich.",
            "content": "Firma szuka kierowcy, a w ogłoszeniu nie można obiecywać usługi typu kup prawo jazdy ani obchodzenia egzaminu.",
            "organizationName": "Demo Delivery",
            "externalUrl": "https://example.com/rekrutacja",
            "city": "Warszawa",
            "licenseCategory": "B",
            "jobOfferType": DriverZoneJobOfferType.COURIER,
            "jobContractType": DriverZoneJobContractType.EMPLOYMENT_CONTRACT,
            "jobRequirements": "Prawo jazdy kat. B, punktualność i kultura osobista.",
            "jobResponsibilities": "Realizacja dostaw miejskich i dbanie o samochód służbowy.",
            "jobWorkMode": DriverZoneJobWorkMode.LOCAL,
            "jobWorkSystem": "Zmiany dzienne",
            "jobSalary": "Nie podano",
            "jobExperienceLevel": DriverZoneJobExperienceLevel.NO_EXPERIENCE,
        },
        format="json",
    )

    assert response.status_code == 400
    assert "content" in response.data
    assert DriverZonePost.objects.count() == 0


def test_user_can_list_own_driver_zone_submissions_with_status_details():
    user = create_user(email="my-submissions@example.com")
    other_user = create_user(email="other-submitter@example.com")
    pending_post = create_post(
        author=user,
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        title="Materiał oczekujący na moderację",
    )
    rejected_post = create_post(
        author=user,
        status=DriverZonePostStatus.REJECTED,
        published_at=None,
        title="Odrzucony materiał z powodem",
        rejection_reason=DriverZoneSubmissionRejectionReason.LOW_QUALITY,
        moderation_note="Dopisz konkretny plan ćwiczeń dla kursanta.",
    )
    changes_requested_post = create_post(
        author=user,
        status=DriverZonePostStatus.CHANGES_REQUESTED,
        published_at=None,
        title="Materiał wymagający poprawek",
        moderation_note="Dopisz konkretne ćwiczenia po obejrzeniu materiału.",
    )
    published_post = create_post(
        author=user,
        status=DriverZonePostStatus.PUBLISHED,
        title="Opublikowany materiał autora",
    )
    create_post(
        author=other_user,
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        title="Cudze zgłoszenie niewidoczne dla autora",
    )
    archived_post = create_post(
        author=user,
        status=DriverZonePostStatus.ARCHIVED,
        published_at=None,
        title="Zarchiwizowane zgłoszenie",
    )
    client = authenticated_client(user)

    response = client.get("/api/v1/driver-zone/my-submissions/")

    assert response.status_code == 200
    assert response.data["totalCount"] == 4
    item_uuids = {item["uuid"] for item in response.data["items"]}
    assert item_uuids == {
        str(pending_post.uuid),
        str(rejected_post.uuid),
        str(changes_requested_post.uuid),
        str(published_post.uuid),
    }
    assert str(archived_post.uuid) not in item_uuids

    rejected_item = next(
        item for item in response.data["items"] if item["uuid"] == str(rejected_post.uuid)
    )
    assert rejected_item["status"] == DriverZonePostStatus.REJECTED
    assert rejected_item["statusLabel"] == "Odrzucony"
    assert rejected_item["rejectionReason"] == DriverZoneSubmissionRejectionReason.LOW_QUALITY
    assert rejected_item["rejectionReasonLabel"] == "Niska jakość"
    assert rejected_item["moderationNote"] == "Dopisz konkretny plan ćwiczeń dla kursanta."

    changes_requested_item = next(
        item
        for item in response.data["items"]
        if item["uuid"] == str(changes_requested_post.uuid)
    )
    assert changes_requested_item["status"] == DriverZonePostStatus.CHANGES_REQUESTED
    assert changes_requested_item["statusLabel"] == "Wymaga poprawek"
    assert changes_requested_item["moderationNote"] == (
        "Dopisz konkretne ćwiczenia po obejrzeniu materiału."
    )


def test_job_offer_submission_requires_recruitment_contact():
    client = authenticated_client()

    response = client.post(
        "/api/v1/driver-zone/job-offer-submissions/",
        {
            "title": "Kierowca kat. B do przewozów miejskich",
            "excerpt": (
                "Oferta dla kierowcy z kategorią B, który chce pracować przy "
                "lokalnych przewozach miejskich."
            ),
            "content": (
                "Firma szuka kierowcy z kategorią B do przewozów miejskich. "
                "Oferta opisuje konkretne warunki, wymagania oraz system pracy."
            ),
            "organizationName": "Contact Missing Demo",
            "city": "Warszawa",
            "licenseCategory": "B",
            "jobOfferType": DriverZoneJobOfferType.COURIER,
            "jobContractType": DriverZoneJobContractType.MANDATE_CONTRACT,
            "jobRequirements": (
                "Prawo jazdy kat. B, punktualność i aktualne dokumenty potrzebne "
                "do legalnej pracy jako kierowca."
            ),
            "jobResponsibilities": (
                "Realizacja przewozów miejskich, kontakt z klientami i dbanie "
                "o pojazd po każdej zmianie."
            ),
            "jobWorkMode": DriverZoneJobWorkMode.LOCAL,
            "jobWorkSystem": "Zmiany dzienne od poniedziałku do piątku",
            "jobSalary": "Nie podano",
            "jobExperienceLevel": DriverZoneJobExperienceLevel.NO_EXPERIENCE,
        },
        format="json",
    )

    assert response.status_code == 400
    assert (
        DriverZonePost.objects.filter(
            title="Kierowca kat. B do przewozów miejskich"
        ).count()
        == 0
    )


def test_user_can_report_published_driver_zone_post():
    user = create_user(email="reporter@example.com")
    post = create_post(title="Materiał do zgłoszenia")
    client = authenticated_client(user)

    response = client.post(
        f"/api/v1/driver-zone/posts/{post.uuid}/report/",
        {
            "reason": DriverZoneContentReportReason.FACTUAL_ERROR,
            "note": "W treści jest nieaktualna informacja o egzaminie.",
        },
        format="json",
    )

    post.refresh_from_db()
    report = DriverZoneContentReport.objects.get(user=user, post=post)
    assert response.status_code == 201
    assert response.data == {
        "isReportedByMe": True,
        "reportCount": 1,
        "wasAutoHidden": False,
    }
    assert report.reason == DriverZoneContentReportReason.FACTUAL_ERROR
    assert report.status == DriverZoneContentReportStatus.OPEN
    assert report.note == "W treści jest nieaktualna informacja o egzaminie."
    assert post.report_count == 1
    assert post.status == DriverZonePostStatus.PUBLISHED


def test_reporting_same_post_updates_existing_report():
    user = create_user(email="repeat-reporter@example.com")
    post = create_post(title="Materiał z jednym zgłoszeniem")
    client = authenticated_client(user)

    first_response = client.post(
        f"/api/v1/driver-zone/posts/{post.uuid}/report/",
        {"reason": DriverZoneContentReportReason.SPAM, "note": "Podejrzany opis."},
        format="json",
    )
    second_response = client.post(
        f"/api/v1/driver-zone/posts/{post.uuid}/report/",
        {
            "reason": DriverZoneContentReportReason.OUTDATED,
            "note": "Zmieniam powód zgłoszenia.",
        },
        format="json",
    )

    post.refresh_from_db()
    report = DriverZoneContentReport.objects.get(user=user, post=post)
    assert first_response.status_code == 201
    assert second_response.status_code == 201
    assert second_response.data["reportCount"] == 1
    assert report.reason == DriverZoneContentReportReason.OUTDATED
    assert report.status == DriverZoneContentReportStatus.OPEN
    assert report.note == "Zmieniam powód zgłoszenia."
    assert DriverZoneContentReport.objects.filter(post=post).count() == 1
    assert post.report_count == 1


def test_reported_driver_zone_post_is_marked_for_current_user():
    user = create_user(email="reported-flag@example.com")
    post = create_post(title="Materiał już zgłoszony")
    DriverZoneContentReport.objects.create(
        user=user,
        post=post,
        reason=DriverZoneContentReportReason.SPAM,
    )
    post.report_count = 1
    post.save(update_fields=["report_count"])
    client = authenticated_client(user)

    response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    assert response.status_code == 200
    assert response.data["isReportedByMe"] is True


def test_reporting_threshold_auto_hides_published_driver_zone_post():
    post = create_post(title="Materiał ukrywany po zgłoszeniach")

    for index in range(5):
        user = create_user(email=f"auto-hide-reporter-{index}@example.com")
        client = authenticated_client(user)
        response = client.post(
            f"/api/v1/driver-zone/posts/{post.uuid}/report/",
            {"reason": DriverZoneContentReportReason.SPAM},
            format="json",
        )

    post.refresh_from_db()
    assert response.status_code == 201
    assert response.data == {
        "isReportedByMe": True,
        "reportCount": 5,
        "wasAutoHidden": True,
    }
    assert post.status == DriverZonePostStatus.PENDING
    assert post.report_count == 5
    assert "Automatycznie ukryto" in post.moderation_note

    hidden_response = authenticated_client().get(
        f"/api/v1/driver-zone/posts/{post.uuid}/"
    )
    assert hidden_response.status_code == 404


def test_user_cannot_report_unpublished_driver_zone_post():
    post = create_post(status=DriverZonePostStatus.PENDING, published_at=None)
    client = authenticated_client()

    response = client.post(
        f"/api/v1/driver-zone/posts/{post.uuid}/report/",
        {"reason": DriverZoneContentReportReason.SPAM},
        format="json",
    )

    assert response.status_code == 404
    assert DriverZoneContentReport.objects.count() == 0


def test_resolved_report_can_be_reopened_by_same_user():
    user = create_user(email="reopen-reporter@example.com")
    moderator = create_user(email="reopen-moderator@example.com", is_staff=True)
    post = create_post(title="Materiał po rozwiązanym zgłoszeniu")
    DriverZoneContentReport.objects.create(
        user=user,
        post=post,
        reason=DriverZoneContentReportReason.SPAM,
        status=DriverZoneContentReportStatus.RESOLVED,
        resolved_by=moderator,
        resolved_at=timezone.now(),
    )
    client = authenticated_client(user)

    response = client.post(
        f"/api/v1/driver-zone/posts/{post.uuid}/report/",
        {"reason": DriverZoneContentReportReason.OUTDATED},
        format="json",
    )

    post.refresh_from_db()
    report = DriverZoneContentReport.objects.get(user=user, post=post)
    assert response.status_code == 201
    assert response.data["reportCount"] == 1
    assert report.status == DriverZoneContentReportStatus.OPEN
    assert report.resolved_by is None
    assert report.resolved_at is None
    assert post.report_count == 1


def test_non_staff_user_cannot_read_driver_zone_moderation_queue():
    post = create_post(title="Zgłoszenie niewidoczne dla zwykłego użytkownika")
    DriverZoneContentReport.objects.create(
        user=create_user(email="non-staff-reporter@example.com"),
        post=post,
        reason=DriverZoneContentReportReason.SPAM,
    )
    post.report_count = 1
    post.save(update_fields=["report_count"])
    client = authenticated_client(create_user(email="regular-reader@example.com"))

    response = client.get("/api/v1/driver-zone/moderation/reports/")

    assert response.status_code == 403


def test_staff_user_can_read_driver_zone_moderation_queue():
    reporter = create_user(email="queue-reporter@example.com")
    post = create_post(
        title="Materiał w kolejce moderacji",
        status=DriverZonePostStatus.PENDING,
        moderation_note="Automatycznie ukryto po zgłoszeniach użytkowników.",
    )
    DriverZoneContentReport.objects.create(
        user=reporter,
        post=post,
        reason=DriverZoneContentReportReason.FACTUAL_ERROR,
        note="Nieprawidłowy opis procedury.",
    )
    post.report_count = 1
    post.save(update_fields=["report_count"])
    client = authenticated_client(
        create_user(email="staff-reader@example.com", is_staff=True)
    )

    response = client.get("/api/v1/driver-zone/moderation/reports/")

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    item = response.data["items"][0]
    assert item["uuid"] == str(post.uuid)
    assert item["status"] == DriverZonePostStatus.PENDING
    assert item["reportCount"] == 1
    assert (
        item["latestReports"][0]["reason"]
        == DriverZoneContentReportReason.FACTUAL_ERROR
    )
    assert item["latestReports"][0]["userEmail"] == reporter.email


def test_staff_user_can_restore_auto_hidden_driver_zone_post():
    moderator = create_user(email="restore-moderator@example.com", is_staff=True)
    reporter = create_user(email="restore-reporter@example.com")
    post = create_post(
        title="Materiał przywracany po zgłoszeniach",
        status=DriverZonePostStatus.PENDING,
        reviewed_at=None,
        reviewed_by=None,
        report_count=1,
        moderation_note="Automatycznie ukryto po zgłoszeniach użytkowników.",
    )
    DriverZoneContentReport.objects.create(
        user=reporter,
        post=post,
        reason=DriverZoneContentReportReason.SPAM,
    )
    client = authenticated_client(moderator)

    response = client.post(
        f"/api/v1/driver-zone/moderation/posts/{post.uuid}/resolve-reports/",
        {
            "action": DriverZoneModerationAction.RESTORE,
            "note": "Sprawdzono zgłoszenie, treść jest poprawna.",
        },
        format="json",
    )

    post.refresh_from_db()
    report = DriverZoneContentReport.objects.get(post=post)
    assert response.status_code == 200
    assert response.data["status"] == DriverZonePostStatus.PUBLISHED
    assert response.data["resolvedCount"] == 1
    assert post.status == DriverZonePostStatus.PUBLISHED
    assert post.report_count == 0
    assert post.reviewed_by == moderator
    assert post.moderation_note == "Sprawdzono zgłoszenie, treść jest poprawna."
    assert report.status == DriverZoneContentReportStatus.RESOLVED
    assert report.resolved_by == moderator


def test_staff_user_can_archive_reported_driver_zone_post():
    moderator = create_user(email="archive-moderator@example.com", is_staff=True)
    post = create_post(title="Materiał archiwizowany po zgłoszeniach", report_count=1)
    DriverZoneContentReport.objects.create(
        user=create_user(email="archive-reporter@example.com"),
        post=post,
        reason=DriverZoneContentReportReason.SCAM,
    )
    client = authenticated_client(moderator)

    response = client.post(
        f"/api/v1/driver-zone/moderation/posts/{post.uuid}/resolve-reports/",
        {
            "action": DriverZoneModerationAction.ARCHIVE,
            "note": "Oferta narusza zasady publikacji.",
        },
        format="json",
    )

    post.refresh_from_db()
    assert response.status_code == 200
    assert response.data["status"] == DriverZonePostStatus.ARCHIVED
    assert post.status == DriverZonePostStatus.ARCHIVED
    assert post.report_count == 0
    assert post.moderation_note == "Oferta narusza zasady publikacji."
    assert DriverZoneContentReport.objects.filter(
        post=post,
        status=DriverZoneContentReportStatus.OPEN,
    ).count() == 0



def test_non_staff_user_cannot_read_driver_zone_submission_moderation_queue():
    create_post(
        title="Zgłoszenie oczekujące na moderację",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
    )
    client = authenticated_client(create_user(email="regular-submission-reader@example.com"))

    response = client.get("/api/v1/driver-zone/moderation/submissions/")

    assert response.status_code == 403


def test_staff_user_can_read_pending_driver_zone_submission_moderation_queue():
    author = create_user(email="pending-author@example.com")
    pending_post = create_post(
        title="Materiał oczekujący na akceptację",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        author=author,
        content="Opis materiału czekającego w kolejce moderacji." * 3,
    )
    reported_post = create_post(
        title="Materiał ukryty przez zgłoszenia",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        report_count=2,
    )
    DriverZoneContentReport.objects.create(
        user=create_user(email="pending-report@example.com"),
        post=reported_post,
        reason=DriverZoneContentReportReason.SPAM,
    )
    client = authenticated_client(
        create_user(email="staff-submission-reader@example.com", is_staff=True)
    )

    response = client.get("/api/v1/driver-zone/moderation/submissions/")

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    item = response.data["items"][0]
    assert item["uuid"] == str(pending_post.uuid)
    assert item["status"] == DriverZonePostStatus.PENDING
    assert item["authorEmail"] == author.email
    assert item["content"] == pending_post.content


def test_staff_user_can_publish_pending_driver_zone_submission():
    moderator = create_user(email="publish-submission-moderator@example.com", is_staff=True)
    post = create_post(
        title="Materiał publikowany z kolejki",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        reviewed_at=None,
        reviewed_by=None,
        rejection_reason=DriverZoneSubmissionRejectionReason.LOW_QUALITY,
        moderation_note="Poprzednia notatka.",
    )
    client = authenticated_client(moderator)

    response = client.post(
        f"/api/v1/driver-zone/moderation/submissions/{post.uuid}/resolve/",
        {
            "action": DriverZoneSubmissionModerationAction.PUBLISH,
            "note": "Zweryfikowano i zaakceptowano.",
        },
        format="json",
    )

    post.refresh_from_db()
    assert response.status_code == 200
    assert response.data["status"] == DriverZonePostStatus.PUBLISHED
    assert response.data["rejectionReason"] == ""
    assert post.status == DriverZonePostStatus.PUBLISHED
    assert post.reviewed_by == moderator
    assert post.reviewed_at is not None
    assert post.published_at is not None
    assert post.rejection_reason == ""
    assert post.moderation_note == "Zweryfikowano i zaakceptowano."


def test_staff_user_can_reject_pending_driver_zone_submission_with_reason():
    moderator = create_user(email="reject-submission-moderator@example.com", is_staff=True)
    post = create_post(
        title="Materiał odrzucany z kolejki",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        reviewed_at=None,
        reviewed_by=None,
    )
    client = authenticated_client(moderator)

    response = client.post(
        f"/api/v1/driver-zone/moderation/submissions/{post.uuid}/resolve/",
        {
            "action": DriverZoneSubmissionModerationAction.REJECT,
            "rejectionReason": DriverZoneSubmissionRejectionReason.WRONG_CATEGORY,
            "note": "Materiał nie pasuje do wybranej kategorii.",
        },
        format="json",
    )

    post.refresh_from_db()
    assert response.status_code == 200
    assert response.data["status"] == DriverZonePostStatus.REJECTED
    assert response.data["rejectionReason"] == DriverZoneSubmissionRejectionReason.WRONG_CATEGORY
    assert post.status == DriverZonePostStatus.REJECTED
    assert post.reviewed_by == moderator
    assert post.reviewed_at is not None
    assert post.rejection_reason == DriverZoneSubmissionRejectionReason.WRONG_CATEGORY
    assert post.moderation_note == "Materiał nie pasuje do wybranej kategorii."


def test_staff_user_can_request_changes_for_pending_driver_zone_submission():
    moderator = create_user(
        email="changes-submission-moderator@example.com",
        is_staff=True,
    )
    post = create_post(
        title="Materiał wymagający doprecyzowania",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        reviewed_at=None,
        reviewed_by=None,
        rejection_reason=DriverZoneSubmissionRejectionReason.LOW_QUALITY,
    )
    client = authenticated_client(moderator)

    response = client.post(
        f"/api/v1/driver-zone/moderation/submissions/{post.uuid}/resolve/",
        {
            "action": DriverZoneSubmissionModerationAction.REQUEST_CHANGES,
            "note": "Dopisz konkretny cel materiału i usuń ogólny opis oferty.",
        },
        format="json",
    )

    post.refresh_from_db()
    assert response.status_code == 200
    assert response.data["status"] == DriverZonePostStatus.CHANGES_REQUESTED
    assert response.data["statusLabel"] == "Wymaga poprawek"
    assert response.data["rejectionReason"] == ""
    assert post.status == DriverZonePostStatus.CHANGES_REQUESTED
    assert post.reviewed_by == moderator
    assert post.reviewed_at is not None
    assert post.rejection_reason == ""
    assert post.moderation_note == (
        "Dopisz konkretny cel materiału i usuń ogólny opis oferty."
    )


def test_staff_user_cannot_request_changes_without_note():
    moderator = create_user(email="changes-no-note@example.com", is_staff=True)
    post = create_post(
        title="Materiał bez notatki do poprawek",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
    )
    client = authenticated_client(moderator)

    response = client.post(
        f"/api/v1/driver-zone/moderation/submissions/{post.uuid}/resolve/",
        {"action": DriverZoneSubmissionModerationAction.REQUEST_CHANGES},
        format="json",
    )

    post.refresh_from_db()
    assert response.status_code == 400
    assert "note" in response.data
    assert post.status == DriverZonePostStatus.PENDING


def test_staff_submission_queue_excludes_changes_requested_submissions():
    pending_post = create_post(
        title="Materiał nadal do decyzji",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
    )
    changes_requested_post = create_post(
        title="Materiał oddany autorowi do poprawek",
        status=DriverZonePostStatus.CHANGES_REQUESTED,
        published_at=None,
        moderation_note="Doprecyzuj opis i prześlij ponownie.",
    )
    client = authenticated_client(
        create_user(email="staff-changes-queue@example.com", is_staff=True)
    )

    response = client.get("/api/v1/driver-zone/moderation/submissions/")

    assert response.status_code == 200
    item_uuids = {item["uuid"] for item in response.data["items"]}
    assert str(pending_post.uuid) in item_uuids
    assert str(changes_requested_post.uuid) not in item_uuids


def test_staff_user_cannot_reject_pending_submission_without_reason():
    moderator = create_user(email="reject-no-reason@example.com", is_staff=True)
    post = create_post(
        title="Materiał bez powodu odrzucenia",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
    )
    client = authenticated_client(moderator)

    response = client.post(
        f"/api/v1/driver-zone/moderation/submissions/{post.uuid}/resolve/",
        {
            "action": DriverZoneSubmissionModerationAction.REJECT,
            "note": "Brakuje powodu.",
        },
        format="json",
    )

    post.refresh_from_db()
    assert response.status_code == 400
    assert post.status == DriverZonePostStatus.PENDING


def test_non_staff_user_cannot_read_driver_zone_moderation_stats():
    client = authenticated_client(
        create_user(email="regular-stats-reader@example.com")
    )

    response = client.get("/api/v1/driver-zone/moderation/stats/")

    assert response.status_code == 403


def test_staff_user_can_read_driver_zone_moderation_stats():
    now = timezone.now()
    pending_material = create_post(
        title="Materiał czekający w statystykach",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
    )
    pending_job_offer = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Oferta czekająca w statystykach",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
    )
    changes_requested_post = create_post(
        title="Materiał oddany do poprawek w statystykach",
        status=DriverZonePostStatus.CHANGES_REQUESTED,
        published_at=None,
        moderation_note="Doprecyzuj opis i źródła.",
    )
    published_post = create_post(
        title="Materiał opublikowany w tym tygodniu",
        status=DriverZonePostStatus.PUBLISHED,
        published_at=now - timedelta(days=1),
        reviewed_at=now - timedelta(hours=2),
    )
    rejected_post = create_post(
        title="Materiał odrzucony w tym tygodniu",
        status=DriverZonePostStatus.REJECTED,
        published_at=None,
        reviewed_at=now - timedelta(hours=4),
        rejection_reason=DriverZoneSubmissionRejectionReason.WRONG_CATEGORY,
    )
    archived_post = create_post(
        title="Materiał zarchiwizowany w tym tygodniu",
        status=DriverZonePostStatus.ARCHIVED,
        reviewed_at=now - timedelta(hours=6),
    )
    reported_post = create_post(
        title="Materiał z największą liczbą zgłoszeń",
        report_count=2,
    )
    DriverZoneContentReport.objects.create(
        user=create_user(email="stats-reporter-one@example.com"),
        post=reported_post,
        reason=DriverZoneContentReportReason.SPAM,
    )
    DriverZoneContentReport.objects.create(
        user=create_user(email="stats-reporter-two@example.com"),
        post=reported_post,
        reason=DriverZoneContentReportReason.OUTDATED,
    )
    DriverZonePost.objects.filter(pk=published_post.pk).update(
        created_at=now - timedelta(hours=6),
    )
    DriverZonePost.objects.filter(pk=rejected_post.pk).update(
        created_at=now - timedelta(hours=8),
    )
    DriverZonePost.objects.filter(pk=archived_post.pk).update(
        created_at=now - timedelta(hours=10),
    )
    client = authenticated_client(
        create_user(email="staff-stats@example.com", is_staff=True)
    )

    response = client.get("/api/v1/driver-zone/moderation/stats/")

    assert response.status_code == 200
    assert response.data["pendingSubmissionsCount"] == 2
    assert response.data["changesRequestedCount"] == 1
    assert response.data["reportedPostsCount"] == 1
    assert response.data["openReportsCount"] == 2
    assert response.data["publishedLast7DaysCount"] == 2
    assert response.data["rejectedLast7DaysCount"] == 1
    assert response.data["archivedLast7DaysCount"] == 1
    assert response.data["averageReviewHours"] == 4.0
    assert response.data["oldestPendingSubmissionCreatedAt"] is not None
    assert response.data["mostReportedPost"] == {
        "uuid": str(reported_post.uuid),
        "title": "Materiał z największą liczbą zgłoszeń",
        "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
        "kindLabel": "Materiał edukacyjny",
        "reportCount": 2,
    }
    pending_by_kind = {
        item["value"]: item["count"] for item in response.data["pendingByKind"]
    }
    assert pending_by_kind[DriverZonePostKind.EDUCATIONAL_MATERIAL] == 1
    assert pending_by_kind[DriverZonePostKind.JOB_OFFER] == 1
    assert response.data["rejectionReasons"] == [
        {
            "value": DriverZoneSubmissionRejectionReason.WRONG_CATEGORY,
            "label": "Błędna kategoria",
            "count": 1,
        }
    ]
