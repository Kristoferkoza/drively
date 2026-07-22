"""SEC-02 slice 2: document upload endpoints are rate-limited per user, so a
compromised or scripted account cannot flood storage with uploads.

The production rate (DEFAULT_THROTTLE_RATES["document_upload"]) is generous; these
tests patch the resolved throttle-rate table down to 1/min so the limit is
reachable in two requests. Patching ``SimpleRateThrottle.THROTTLE_RATES`` directly
is deterministic — DRF resolves that class attribute at import time, so an
``@override_settings(REST_FRAMEWORK=...)`` does not reliably reach it.
"""

from unittest import mock

import pytest
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from rest_framework.test import APIClient
from rest_framework.throttling import SimpleRateThrottle

from apps.schools.models import SchoolStaffMembership
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.schools import create_user
from tests.schools.test_document_uploads import create_document_fixture

pytestmark = pytest.mark.django_db

_PDF = b"%PDF-1.7\n%\xe2\xe3\xcf\xd3\ntresc dokumentu"

_low_rate = mock.patch.dict(SimpleRateThrottle.THROTTLE_RATES, {"document_upload": "1/min"})
_media_root = override_settings(MEDIA_ROOT="/tmp/drively-test-doc-throttle")


def _pdf(name):
    return SimpleUploadedFile(name, _PDF, content_type="application/pdf")


@_media_root
@_low_rate
def test_staff_document_upload_is_rate_limited():
    cache.clear()
    _student, manager, school, _enrollment, document = create_document_fixture()
    client = APIClient()
    client.force_authenticate(user=manager)
    url = f"/api/v1/schools/memberships/{school.uuid}/documents/{document.uuid}/upload/"

    first = client.post(url, {"file": _pdf("a.pdf")}, format="multipart")
    second = client.post(url, {"file": _pdf("b.pdf")}, format="multipart")

    assert first.status_code == 201
    assert second.status_code == 429


@_media_root
@_low_rate
def test_student_document_upload_is_rate_limited():
    cache.clear()
    student, _manager, _school, enrollment, document = create_document_fixture()
    client = APIClient()
    client.force_authenticate(user=student)
    url = f"/api/v1/schools/my-courses/{enrollment.uuid}/documents/{document.uuid}/upload/"

    first = client.post(url, {"file": _pdf("a.pdf")}, format="multipart")
    second = client.post(url, {"file": _pdf("b.pdf")}, format="multipart")

    assert first.status_code == 201
    assert second.status_code == 429


@_media_root
@_low_rate
def test_document_upload_throttle_is_isolated_per_user():
    cache.clear()
    _student, manager, school, _enrollment, document = create_document_fixture()
    other = create_user("doc-throttle-other-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=other, school=school, permissions=MANAGER_WORK_PERMISSIONS
    )
    url = f"/api/v1/schools/memberships/{school.uuid}/documents/{document.uuid}/upload/"

    first_client = APIClient()
    first_client.force_authenticate(user=manager)
    first_client.post(url, {"file": _pdf("a1.pdf")}, format="multipart")
    throttled = first_client.post(url, {"file": _pdf("a2.pdf")}, format="multipart")

    other_client = APIClient()
    other_client.force_authenticate(user=other)
    other_upload = other_client.post(url, {"file": _pdf("b1.pdf")}, format="multipart")

    assert throttled.status_code == 429
    # A different staff member of the same school has their own budget.
    assert other_upload.status_code == 201


@_media_root
@_low_rate
def test_document_upload_throttle_survives_switching_uuid_for_slug():
    """The segment takes both spellings (L26-STD-03); the budget is one school."""
    cache.clear()
    _student, manager, school, _enrollment, document = create_document_fixture()
    client = APIClient()
    client.force_authenticate(user=manager)
    by_uuid = f"/api/v1/schools/memberships/{school.uuid}/documents/{document.uuid}/upload/"
    by_slug = f"/api/v1/schools/memberships/{school.slug}/documents/{document.uuid}/upload/"

    first = client.post(by_uuid, {"file": _pdf("a.pdf")}, format="multipart")
    second = client.post(by_slug, {"file": _pdf("b.pdf")}, format="multipart")

    assert first.status_code == 201
    assert second.status_code == 429
