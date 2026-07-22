from io import BytesIO

import pytest
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from PIL import Image
from rest_framework.test import APIClient

from apps.common.image_uploads import SCHOOL_COVER_UPLOAD
from apps.schools.models import SchoolStaffMembership
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db


def test_school_settings_can_be_read_by_settings_viewer():
    user = create_user("settings-viewer@example.com")
    school = create_school("OSK Ustawienia")
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions={"canViewSchoolSettings": True},
    )

    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/settings/")

    assert response.status_code == 200
    assert response.data["data"]["name"] == "OSK Ustawienia"
    assert response.data["data"]["latitude"] is None
    assert response.data["data"]["longitude"] is None
    assert response.data["organization"]["joinCode"] == school.join_code
    assert response.data["preferences"]["isActive"] is True


def test_school_settings_update_requires_edit_permission():
    viewer = create_user("settings-readonly@example.com")
    school = create_school("OSK Tylko podgląd")
    SchoolStaffMembership.objects.create(
        user=viewer,
        school=school,
        permissions={"canViewSchoolSettings": True},
    )

    client = APIClient()
    client.force_authenticate(user=viewer)

    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/settings/",
        {"data": {"name": "Nowa nazwa"}},
        format="json",
    )

    assert response.status_code == 403
    school.refresh_from_db()
    assert school.name == "OSK Tylko podgląd"


def test_school_settings_can_be_updated_by_settings_manager():
    manager = create_user("settings-manager@example.com")
    school = create_school("OSK Przed zmianą")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/settings/",
        {
            "data": {
                "name": "OSK Po zmianie",
                "city": "Warszawa",
                "postalCode": "00-001",
                "website": "https://example.com",
                "openingHours": "Pon-Pt 8:00-18:00",
                "latitude": 52.2297,
                "longitude": 21.0132,
            },
            "organization": {
                "registryNumber": "12345",
                "registryAuthority": "Prezydent miasta",
            },
            "preferences": {"isActive": False},
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["data"]["name"] == "OSK Po zmianie"
    assert response.data["data"]["latitude"] == 52.2297
    assert response.data["data"]["longitude"] == 21.0132
    assert response.data["organization"]["registryNumber"] == "12345"
    assert response.data["preferences"]["isActive"] is False

    school.refresh_from_db()
    assert school.name == "OSK Po zmianie"
    assert school.city == "Warszawa"
    assert float(school.latitude) == 52.2297
    assert float(school.longitude) == 21.0132
    assert school.registry_number == "12345"
    assert school.is_active is False


def test_school_settings_expose_and_update_cancellation_policy_hours():
    manager = create_user("settings-policy@example.com")
    school = create_school("OSK Polityka")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    client = APIClient()
    client.force_authenticate(user=manager)
    settings_url = f"/api/v1/schools/memberships/{school.uuid}/settings/"

    read_response = client.get(settings_url)
    update_response = client.patch(
        settings_url,
        {"preferences": {"cancellationPolicyHours": 48}},
        format="json",
    )
    invalid_response = client.patch(
        settings_url,
        {"preferences": {"cancellationPolicyHours": 500}},
        format="json",
    )

    assert read_response.status_code == 200
    assert read_response.data["preferences"]["cancellationPolicyHours"] == 24
    assert update_response.status_code == 200
    assert update_response.data["preferences"]["cancellationPolicyHours"] == 48
    assert invalid_response.status_code == 400
    school.refresh_from_db()
    assert school.cancellation_policy_hours == 48


def create_uploaded_school_image(name="school.png", size=(1600, 900), content_type="image/png"):
    buffer = BytesIO()
    Image.new("RGB", size, color=(60, 90, 140)).save(buffer, format="PNG")
    return SimpleUploadedFile(name, buffer.getvalue(), content_type=content_type)


@override_settings(MEDIA_ROOT="/tmp/drively-test-media-school")
def test_school_cover_image_can_be_uploaded_by_settings_manager():
    cache.clear()
    manager = create_user("settings-cover@example.com")
    school = create_school("OSK Okładka")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/settings/cover-image/",
        {"image": create_uploaded_school_image()},
        format="multipart",
    )

    assert response.status_code == 200
    assert response.data["data"]["imageUrl"].endswith(".webp")
    assert "school-cover-images" in response.data["data"]["imageUrl"]

    school.refresh_from_db()
    assert school.image_url == response.data["data"]["imageUrl"]


@override_settings(MEDIA_ROOT="/tmp/drively-test-media-school")
def test_school_logo_can_be_uploaded_by_settings_manager():
    cache.clear()
    manager = create_user("settings-logo@example.com")
    school = create_school("OSK Logo")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/settings/logo/",
        {"image": create_uploaded_school_image(size=(700, 700))},
        format="multipart",
    )

    assert response.status_code == 200
    assert response.data["data"]["logoUrl"].endswith(".webp")
    assert response.data["data"]["mediaLimits"]["logo"]["available"] is False
    assert "school-logos" in response.data["data"]["logoUrl"]

    school.refresh_from_db()
    assert school.logo_url == response.data["data"]["logoUrl"]


@override_settings(MEDIA_ROOT="/tmp/drively-test-media-school")
def test_school_media_upload_requires_edit_permission():
    cache.clear()
    viewer = create_user("settings-media-readonly@example.com")
    school = create_school("OSK Media Readonly")
    SchoolStaffMembership.objects.create(
        user=viewer,
        school=school,
        permissions={"canViewSchoolSettings": True},
    )
    client = APIClient()
    client.force_authenticate(user=viewer)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/settings/logo/",
        {"image": create_uploaded_school_image(size=(700, 700))},
        format="multipart",
    )

    assert response.status_code == 403
    school.refresh_from_db()
    assert school.logo_url == ""


@override_settings(MEDIA_ROOT="/tmp/drively-test-media-school")
def test_school_cover_upload_rejects_oversized_file():
    cache.clear()
    manager = create_user("settings-cover-too-large@example.com")
    school = create_school("OSK Za Duża Okładka")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/settings/cover-image/",
        {
            "image": SimpleUploadedFile(
                "school.png",
                b"x" * (SCHOOL_COVER_UPLOAD.max_file_size + 1),
                content_type="image/png",
            )
        },
        format="multipart",
    )

    assert response.status_code == 400
    assert "image" in response.data


@override_settings(MEDIA_ROOT="/tmp/drively-test-media-school")
def test_school_logo_upload_rejects_corrupted_image():
    cache.clear()
    manager = create_user("settings-logo-corrupted@example.com")
    school = create_school("OSK Uszkodzone Logo")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/settings/logo/",
        {
            "image": SimpleUploadedFile(
                "logo.png",
                b"not-a-real-png",
                content_type="image/png",
            )
        },
        format="multipart",
    )

    assert response.status_code == 400
    assert "image" in response.data


@override_settings(MEDIA_ROOT="/tmp/drively-test-media-school")
def test_school_cover_upload_is_limited_to_one_change_per_12_hours():
    cache.clear()
    manager = create_user("settings-cover-throttle@example.com")
    school = create_school("OSK Limit Okładki")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    client = APIClient()
    client.force_authenticate(user=manager)

    first_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/settings/cover-image/",
        {"image": create_uploaded_school_image("first.png")},
        format="multipart",
    )
    settings_response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/settings/",
    )
    second_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/settings/cover-image/",
        {"image": create_uploaded_school_image("second.png")},
        format="multipart",
    )

    assert first_response.status_code == 200
    assert settings_response.data["data"]["mediaLimits"]["coverImage"]["available"] is False
    assert second_response.status_code == 429
    assert second_response.data["detail"] == (
        "Zdjęcie w tle szkoły było niedawno zmieniane. "
        "Kolejna zmiana będzie możliwa po upływie limitu 12 godzin."
    )
    assert second_response.data["mediaLimit"]["available"] is False
    assert second_response.data["mediaLimit"]["retryAfterSeconds"] > 0
    assert second_response.data["mediaLimit"]["availableAt"] is not None
    assert int(second_response.headers["Retry-After"]) > 0


@override_settings(MEDIA_ROOT="/tmp/drively-test-media-school")
def test_media_limits_report_the_same_budget_under_slug_and_uuid():
    """L26-STD-03: the payload must not say "available" for a spelling that is
    in fact throttled — that is the reading side of the same bucket."""
    cache.clear()
    manager = create_user("settings-cover-slug@example.com")
    school = create_school("OSK Limit Slug")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    client = APIClient()
    client.force_authenticate(user=manager)

    upload = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/settings/cover-image/",
        {"image": create_uploaded_school_image("first.png")},
        format="multipart",
    )
    by_slug = client.get(f"/api/v1/schools/memberships/{school.slug}/settings/")
    retry_by_slug = client.post(
        f"/api/v1/schools/memberships/{school.slug}/settings/cover-image/",
        {"image": create_uploaded_school_image("second.png")},
        format="multipart",
    )

    assert upload.status_code == 200
    assert by_slug.data["data"]["mediaLimits"]["coverImage"]["available"] is False
    assert retry_by_slug.status_code == 429


@override_settings(MEDIA_ROOT="/tmp/drively-test-media-school")
def test_school_logo_can_be_deleted_by_settings_manager():
    cache.clear()
    manager = create_user("settings-logo-delete@example.com")
    school = create_school("OSK Usuń Logo")
    school.logo_url = "/media/school-logos/demo/logo.webp"
    school.save(update_fields=["logo_url"])
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.delete(f"/api/v1/schools/memberships/{school.uuid}/settings/logo/")

    assert response.status_code == 200
    assert response.data["data"]["logoUrl"] == ""

    school.refresh_from_db()
    assert school.logo_url == ""
