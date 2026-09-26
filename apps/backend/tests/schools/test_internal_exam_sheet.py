"""L26-EGZ-02, the internal exam sheet as a signed document.

§§ 13 and 20-21 want the internal exam recorded as a sheet: what was examined,
how it went, and the signatures of the examiner and of the person examined. The
exam used to be a flag and a score.
"""

from datetime import date

import pytest

from apps.schools.models import (
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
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

SHEET_URL = "/api/v1/schools/memberships/{uuid}/students/{enrollment}/exams/{exam}/sheet/"


def _setup(status=CourseExamStatus.PASSED, kind=CourseExamKind.INTERNAL):
    school = create_school(f"OSK Arkusz {status}{kind}")
    manager_user = create_user(f"sheet-manager-{school.pk}@example.com")
    manager = create_membership(
        manager_user,
        school,
        MANAGER_WORK_PERMISSIONS,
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
    assert response.data["studentSignedAt"] is None


def test_the_examiner_signs_and_the_student_signs_after_them():
    school, enrollment, exam, client = _setup()
    url = _url(school, enrollment, exam)

    examiner = client.post(url, {}, format="json")
    student = client.post(url, {"signature": "student"}, format="json")

    assert examiner.status_code == 200
    assert examiner.data["examinerSignedAt"] is not None
    assert student.status_code == 200
    assert student.data["studentSignedAt"] is not None


def test_the_student_cannot_sign_before_the_examiner():
    """A sheet the examiner has not closed is not the document the student is
    confirming."""
    school, enrollment, exam, client = _setup()

    response = client.post(_url(school, enrollment, exam), {"signature": "student"}, format="json")

    assert response.status_code == 400
    exam.refresh_from_db()
    assert exam.student_signed_at is None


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
