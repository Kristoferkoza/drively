"""The internal exam as a signed sheet (§§ 13, 20-21): what was examined, how it went,
and the signatures of the examiner and the examined.
"""

from datetime import date

import pytest

from apps.schools.models import (
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
)
from apps.schools.permissions import OWNER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

SHEET_URL = "/api/v1/schools/memberships/{uuid}/students/{enrollment}/exams/{exam}/sheet/"


def _setup(status=CourseExamStatus.PASSED, kind=CourseExamKind.INTERNAL):
    school = create_school(f"OSK Arkusz {status}{kind}")
    manager_user = create_user(f"sheet-manager-{school.pk}@example.com")
    manager = create_membership(
        manager_user,
        school,
        OWNER_WORK_PERMISSIONS,
    )
    enrollment = create_enrollment(
        user=create_user(f"sheet-student-{school.pk}@example.com", last_name="Kursant"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    exam = CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=kind,
        type=CourseExamType.PRACTICAL,
        status=status,
        course_scope="Plac manewrowy i ruch miejski",
        remarks="Pewna jazda, drobne błędy przy parkowaniu.",
        examiner=manager,
    )
    client = authenticated_client(manager_user)
    return school, enrollment, exam, client


def _url(school, enrollment, exam):
    return SHEET_URL.format(uuid=school.uuid, enrollment=enrollment.uuid, exam=exam.uuid)


def test_the_sheet_carries_the_scope_the_remarks_and_the_result():
    school, enrollment, exam, client = _setup()

    response = client.get(_url(school, enrollment, exam))

    assert response.status_code == 200
    assert response.data["courseScope"] == "Plac manewrowy i ruch miejski"
    assert response.data["remarks"].startswith("Pewna jazda")
    assert response.data["status"] == CourseExamStatus.PASSED
    assert response.data["examinerSignedAt"] is None
    assert "studentSignedAt" not in response.data


def test_the_examiner_signature_is_the_only_one_the_sheet_takes():
    school, enrollment, exam, client = _setup()

    response = client.post(_url(school, enrollment, exam), {}, format="json")

    assert response.status_code == 200
    assert response.data["examinerSignedAt"] is not None
    assert "studentSignedAt" not in response.data


def test_a_request_for_the_student_signature_signs_nothing():
    """The sheet has no line for the student, and asking for one must not turn
    into the examiner's signature either."""
    school, enrollment, exam, client = _setup()

    response = client.post(_url(school, enrollment, exam), {"signature": "student"}, format="json")

    assert response.status_code == 400
    exam.refresh_from_db()
    assert exam.examiner_signed_at is None
    assert exam.student_signed_at is None


@pytest.mark.parametrize(
    "body", [[], "student", {"signature": "Student"}], ids=["list", "string", "typo"]
)
def test_a_malformed_sign_request_signs_nothing(body):
    school, enrollment, exam, client = _setup()

    response = client.post(_url(school, enrollment, exam), body, format="json")

    assert response.status_code == 400
    exam.refresh_from_db()
    assert exam.examiner_signed_at is None


def test_a_sheet_without_a_result_cannot_be_signed():
    """A signature under an empty result says nothing."""
    school, enrollment, exam, client = _setup(status=CourseExamStatus.SCHEDULED)

    response = client.post(_url(school, enrollment, exam), {}, format="json")

    assert response.status_code == 400
    exam.refresh_from_db()
    assert exam.examiner_signed_at is None


def test_a_sheet_without_an_examiner_cannot_be_signed_as_examiner():
    """The sheet names who ran the exam, so nobody signs for an examiner not recorded."""
    school, enrollment, exam, client = _setup()
    exam.examiner = None
    exam.save(update_fields=["examiner"])

    sheet = client.get(_url(school, enrollment, exam))
    response = client.post(_url(school, enrollment, exam), {}, format="json")

    assert sheet.data["examinerAssigned"] is False
    assert response.status_code == 400
    assert response.data["codes"] == {"detail": "examiner_missing"}
    exam.refresh_from_db()
    assert exam.examiner_signed_at is None


def test_signing_twice_is_refused():
    school, enrollment, exam, client = _setup()
    url = _url(school, enrollment, exam)

    client.post(url, {}, format="json")
    second = client.post(url, {}, format="json")

    assert second.status_code == 400


def test_the_sheet_is_only_for_internal_exams():
    """A state exam is documented by WORD, not by the school's own sheet."""
    school, enrollment, exam, client = _setup(kind=CourseExamKind.STATE)

    response = client.post(_url(school, enrollment, exam), {}, format="json")

    assert response.status_code == 400
