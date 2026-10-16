"""A save from an out-of-date document or lesson record form is refused instead of undoing a
colleague's edit.
"""

from datetime import date

import pytest

from apps.schools.models import CourseDocument, CourseDocumentStatus, CourseDocumentType
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.schools.services.lesson_documentation import ensure_lesson_completion_documentation
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_lesson_fixture,
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db


def _document_setup():
    school = create_school("OSK Stale document")
    manager = create_user("stale-document-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=create_user("stale-document-student@example.com"),
        school=school,
        started_at=date(2026, 9, 1),
    )
    document = CourseDocument.objects.create(
        enrollment=enrollment,
        type=CourseDocumentType.MEDICAL_CERTIFICATE,
        status=CourseDocumentStatus.RECEIVED,
    )
    url = f"/api/v1/schools/memberships/{school.uuid}/documents/{document.uuid}/"
    return authenticated_client(manager), url, document


def _record_setup():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("stale-record-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    lesson.status = "COMPLETED"
    lesson.completion_note = "Martwe pole do powtórzenia."
    lesson.completed_by = manager
    lesson.completed_at = lesson.ends_at
    lesson.save(
        update_fields=["status", "completion_note", "completed_by", "completed_at", "updated_at"]
    )
    ensure_lesson_completion_documentation(lesson=lesson, created_by=manager)
    url = f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/documentation/"
    return authenticated_client(manager), url


def test_a_second_document_review_from_the_same_read_is_refused():
    client, url, document = _document_setup()
    token = document.updated_at.isoformat()

    accepted = client.patch(
        url, {"status": CourseDocumentStatus.ACCEPTED, "expectedUpdatedAt": token}, format="json"
    )
    refused = client.patch(
        url, {"status": CourseDocumentStatus.REJECTED, "expectedUpdatedAt": token}, format="json"
    )

    assert accepted.status_code == 200
    assert refused.status_code == 409
    assert refused.data["codes"] == "stale_write"
    document.refresh_from_db()
    assert document.status == CourseDocumentStatus.ACCEPTED


def test_a_document_review_without_a_token_keeps_the_old_contract():
    client, url, _document = _document_setup()

    response = client.patch(url, {"status": CourseDocumentStatus.ACCEPTED}, format="json")

    assert response.status_code == 200


@pytest.mark.parametrize(
    ("section", "first", "second"),
    [
        ("officialEntry", {"officialTopic": "Plac manewrowy."}, {"officialTopic": "Miasto."}),
        ("teachingNote", {"mistakes": "Późny kierunkowskaz."}, {"mistakes": ""}),
    ],
    ids=["official-entry", "teaching-note"],
)
def test_a_second_lesson_record_save_from_the_same_read_is_refused(section, first, second):
    client, url = _record_setup()
    token = client.get(url).data[section]["updatedAt"]

    accepted = client.patch(url, {section: {**first, "expectedUpdatedAt": token}}, format="json")
    refused = client.patch(url, {section: {**second, "expectedUpdatedAt": token}}, format="json")

    assert accepted.status_code == 200
    assert refused.status_code == 409
    assert refused.data["codes"] == "stale_write"
    field, value = next(iter(first.items()))
    assert client.get(url).data[section][field] == value


def test_a_stale_half_refuses_the_whole_lesson_record_save():
    client, url = _record_setup()
    read = client.get(url).data
    client.patch(url, {"teachingNote": {"mistakes": "Kolega zapisał pierwszy."}}, format="json")

    refused = client.patch(
        url,
        {
            "officialEntry": {
                "officialTopic": "Nie powinno się zapisać.",
                "expectedUpdatedAt": read["officialEntry"]["updatedAt"],
            },
            "teachingNote": {
                "mistakes": "",
                "expectedUpdatedAt": read["teachingNote"]["updatedAt"],
            },
        },
        format="json",
    )

    assert refused.status_code == 409
    after = client.get(url).data
    assert after["officialEntry"]["officialTopic"] == read["officialEntry"]["officialTopic"]
    assert after["teachingNote"]["mistakes"] == "Kolega zapisał pierwszy."
