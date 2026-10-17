from datetime import date

import pytest

from apps.schools.models import (
    CandidateProfile,
    CourseDocument,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseEnrollment,
    CourseEnrollmentStatus,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

DOCUMENT_URL = "/api/v1/schools/memberships/{school}/documents/{document}/"


def _document(slug, document_type=CourseDocumentType.PKK):
    school = create_school(f"OSK PKK format {slug}")
    manager = create_user(f"pkk-format-{slug}-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=create_user(f"pkk-format-{slug}@example.com"),
        school=school,
        started_at=date(2026, 9, 1),
    )
    document = CourseDocument.objects.create(
        enrollment=enrollment,
        type=document_type,
        status=CourseDocumentStatus.RECEIVED,
    )
    return (
        authenticated_client(manager),
        DOCUMENT_URL.format(school=school.uuid, document=document.uuid),
        document,
    )


@pytest.mark.parametrize(
    ("number", "message", "code"),
    [
        ("123456789012", "Numer PKK ma 20 cyfr, wpisano 12.", "pkk_number_length"),
        ("123456789012345678901", "Numer PKK ma 20 cyfr, wpisano 21.", "pkk_number_length"),
        ("1234567890123456789A", "Numer PKK składa się wyłącznie z cyfr.", "pkk_number_not_digits"),
    ],
    ids=["too-short", "too-long", "letter"],
)
def test_a_pkk_number_other_than_twenty_digits_is_refused_at_its_field(number, message, code):
    client, url, document = _document("refused")

    response = client.patch(url, {"status": "ACCEPTED", "documentNumber": number}, format="json")

    assert response.status_code == 400
    assert response.data["documentNumber"] == [message]
    assert response.data["codes"] == {"documentNumber": [code]}
    document.refresh_from_db()
    assert document.status == CourseDocumentStatus.RECEIVED
    assert document.document_number == ""
    assert not CandidateProfile.objects.filter(user=document.enrollment.user).exists()


def test_a_pkk_number_pasted_with_spaces_is_saved_as_its_twenty_digits():
    client, url, document = _document("spaces")

    response = client.patch(
        url,
        {"status": "ACCEPTED", "documentNumber": " 93612 51232 00076 00001 "},
        format="json",
    )

    assert response.status_code == 200, response.content
    document.refresh_from_db()
    assert document.document_number == "93612512320007600001"
    profile = CandidateProfile.objects.get(user=document.enrollment.user)
    assert profile.pkk_number == "93612512320007600001"


def test_a_suspended_course_saves_its_pkk_number_to_the_profile():
    """Row level security used to hide the profile from a suspended course, and the save was a 500."""
    client, url, document = _document("suspended")
    CourseEnrollment.objects.filter(pk=document.enrollment_id).update(
        status=CourseEnrollmentStatus.SUSPENDED
    )

    response = client.patch(
        url, {"status": "ACCEPTED", "documentNumber": "93612512320007600001"}, format="json"
    )

    assert response.status_code == 200, response.content
    profile = CandidateProfile.objects.get(user=document.enrollment.user)
    assert profile.pkk_number == "93612512320007600001"


def test_a_pkk_document_saves_without_a_number_yet():
    client, url, _document_row = _document("blank")

    response = client.patch(url, {"status": "RECEIVED", "documentNumber": ""}, format="json")

    assert response.status_code == 200, response.content


def test_other_documents_keep_their_number_as_typed():
    client, url, document = _document("medical", CourseDocumentType.MEDICAL_CERTIFICATE)

    response = client.patch(url, {"status": "ACCEPTED", "documentNumber": "ABC/12"}, format="json")

    assert response.status_code == 200, response.content
    document.refresh_from_db()
    assert document.document_number == "ABC/12"
