"""A student's document scan leaves the server only through a permission check.

The audit of 2026-08-07 uploaded a medical certificate through the product's own
API and then downloaded it with no Authorization header and no session cookie:
HTTP 200, image/png, full contents. The API handed out the storage path itself and
Django's static handler served it.

Two halves are pinned here, because either one alone leaves the hole open. The
file has no public address any more (it lives outside MEDIA_ROOT), and the
endpoints that do serve it answer 404 or 403 to everybody who has no business
reading it.
"""

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from rest_framework.test import APIClient

from apps.schools.models import CourseDocumentAttachment, SchoolStaffMembership
from tests.helpers.schools import create_user
from tests.schools.test_document_uploads import create_document_fixture

pytestmark = pytest.mark.django_db

_PNG = (
    b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06"
    b"\x00\x00\x00\x1f\x15\xc4\x89\x00\x00\x00\nIDATx\x9cc\x00\x01\x00\x00\x05\x00"
    b"\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82"
)

_private_root = override_settings(PRIVATE_MEDIA_ROOT="/tmp/drively-test-private-media")


def _attach(document, uploaded_by):
    return CourseDocumentAttachment.objects.create(
        document=document,
        uploaded_by=uploaded_by,
        file=SimpleUploadedFile("orzeczenie.png", _PNG, content_type="image/png"),
        original_filename="orzeczenie.png",
        content_type="image/png",
        size=len(_PNG),
    )


def _staff_url(school, document, attachment):
    return (
        f"/api/v1/schools/memberships/{school.slug}/documents/{document.uuid}"
        f"/attachments/{attachment.uuid}/"
    )


def _student_url(enrollment, document, attachment):
    return (
        f"/api/v1/schools/my-courses/{enrollment.uuid}/documents/{document.uuid}"
        f"/attachments/{attachment.uuid}/"
    )


@_private_root
def test_stored_file_has_no_public_address():
    """The half of the fix that does not depend on any view being correct."""
    student, manager, _school, _enrollment, document = create_document_fixture()
    attachment = _attach(document, manager)

    # Outside MEDIA_ROOT and with no base_url, so there is nothing for a static
    # handler to serve and nothing for a serializer to leak by reaching for .url.
    with pytest.raises(ValueError):
        _ = attachment.file.url

    assert "/media/" not in attachment.file.name
    assert student is not None  # fixture sanity


@_private_root
def test_anonymous_caller_gets_nothing():
    _student, manager, school, _enrollment, document = create_document_fixture()
    attachment = _attach(document, manager)

    response = APIClient().get(_staff_url(school, document, attachment))

    assert response.status_code == 401


@_private_root
def test_employee_with_the_capability_reads_the_file():
    _student, manager, school, _enrollment, document = create_document_fixture()
    attachment = _attach(document, manager)
    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.get(_staff_url(school, document, attachment))

    assert response.status_code == 200
    assert response["Content-Type"] == "image/png"
    assert b"".join(response.streaming_content) == _PNG


@_private_root
def test_employee_without_the_document_capability_is_refused_by_name():
    _student, manager, school, _enrollment, document = create_document_fixture()
    attachment = _attach(document, manager)
    # A membership in this school, but nothing that grants documents:view. The
    # answer has to name the missing permission rather than pretend the file is
    # not there - the object is inside their school, only out of their reach.
    clerk = create_user(email="clerk@drively.com")
    SchoolStaffMembership.objects.create(
        user=clerk,
        school=school,
        permissions={},
    )
    client = APIClient()
    client.force_authenticate(user=clerk)

    response = client.get(_staff_url(school, document, attachment))

    assert response.status_code == 403


@_private_root
def test_employee_of_another_school_gets_not_found():
    _student, manager, school, _enrollment, document = create_document_fixture()
    attachment = _attach(document, manager)
    outsider = create_user(email="outsider@drively.com")
    client = APIClient()
    client.force_authenticate(user=outsider)

    response = client.get(_staff_url(school, document, attachment))

    # No membership at all: the school is not theirs, so the honest answer is
    # that this address names nothing they can see.
    assert response.status_code == 404


@_private_root
def test_student_reads_their_own_scan():
    student, manager, _school, enrollment, document = create_document_fixture()
    attachment = _attach(document, manager)
    client = APIClient()
    client.force_authenticate(user=student)

    response = client.get(_student_url(enrollment, document, attachment))

    assert response.status_code == 200
    assert b"".join(response.streaming_content) == _PNG


@_private_root
def test_another_student_cannot_read_somebody_elses_scan():
    _student, manager, _school, enrollment, document = create_document_fixture()
    attachment = _attach(document, manager)
    stranger = create_user(email="stranger@drively.com")
    client = APIClient()
    client.force_authenticate(user=stranger)

    response = client.get(_student_url(enrollment, document, attachment))

    assert response.status_code == 404


@_private_root
def test_serialized_url_points_at_the_authorised_endpoint():
    """Whatever the API advertises has to be the address that checks permission."""
    _student, manager, school, _enrollment, document = create_document_fixture()
    attachment = _attach(document, manager)
    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.get(f"/api/v1/schools/memberships/{school.slug}/documents/")

    assert response.status_code == 200
    documents = response.json()["items"]
    advertised = documents[0]["latestAttachment"]["url"]
    assert f"/attachments/{attachment.uuid}/" in advertised
    assert "/media/" not in advertised
