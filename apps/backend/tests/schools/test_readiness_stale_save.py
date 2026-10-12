from datetime import date, datetime, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import (
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    CourseRequirementStatus,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.schools.services.readiness import sync_readiness_from_exams
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db


def _checklist(prefix):
    manager = create_user(f"{prefix}-manager@example.com")
    school = create_school(f"OSK {prefix}")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=create_user(f"{prefix}-student@example.com", birth_date=date(1998, 1, 1)),
        school=school,
        category="B",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    url = f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/readiness/"
    return authenticated_client(manager), url, enrollment


def _saved_a_while_ago(client, url, enrollment):
    """A row whose stamp no save in this test can land in the same millisecond as."""
    client.patch(url, {"notes": "Start."}, format="json")
    CourseRequirementStatus.objects.filter(enrollment=enrollment).update(
        updated_at=timezone.now() - timedelta(minutes=5)
    )


def _read_as_the_browser_sends_it(client, url):
    # A JS date keeps milliseconds, PostgreSQL stores microseconds.
    updated_at = client.get(url).data["updatedAt"]
    return datetime.fromisoformat(updated_at).isoformat(timespec="milliseconds")


def _status(enrollment):
    return CourseRequirementStatus.objects.get(enrollment=enrollment)


def test_a_stale_checklist_save_is_rejected_instead_of_silently_overwriting():
    client, url, enrollment = _checklist("stale-checklist")
    _saved_a_while_ago(client, url, enrollment)
    read = _read_as_the_browser_sends_it(client, url)

    first = client.patch(url, {"firstAidCompleted": True, "expectedUpdatedAt": read}, format="json")
    second = client.patch(
        url,
        {"firstAidCompleted": False, "theoryCompleted": True, "expectedUpdatedAt": read},
        format="json",
    )

    assert first.status_code == 200
    assert second.status_code == 409
    assert "Otwórz formularz ponownie" in second.data["detail"]
    assert _status(enrollment).first_aid_completed is True
    assert _status(enrollment).theory_completed is False


def test_a_checklist_save_from_the_current_read_succeeds():
    client, url, enrollment = _checklist("current-checklist")
    _saved_a_while_ago(client, url, enrollment)

    response = client.patch(
        url,
        {"notes": "Aktualny.", "expectedUpdatedAt": _read_as_the_browser_sends_it(client, url)},
        format="json",
    )

    assert response.status_code == 200
    assert _status(enrollment).notes == "Aktualny."


def test_a_checklist_read_before_its_row_existed_conflicts_once_another_save_created_it():
    client, url, enrollment = _checklist("unborn-checklist")
    assert client.get(url).data["updatedAt"] is None

    first = client.patch(url, {"notes": "Pierwszy.", "expectedUpdatedAt": None}, format="json")
    second = client.patch(url, {"notes": "Drugi.", "expectedUpdatedAt": None}, format="json")

    assert first.status_code == 200
    assert second.status_code == 409
    assert _status(enrollment).notes == "Pierwszy."


def test_an_exam_result_synced_after_the_checklist_was_read_makes_its_save_stale():
    client, url, enrollment = _checklist("exam-moved-checklist")
    _saved_a_while_ago(client, url, enrollment)
    read = _read_as_the_browser_sends_it(client, url)
    CourseExam.objects.create(
        enrollment=enrollment,
        school=enrollment.school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.PASSED,
    )
    sync_readiness_from_exams(enrollment, updated_by=None)

    response = client.patch(
        url, {"internalTheoryExamPassed": False, "expectedUpdatedAt": read}, format="json"
    )

    assert response.status_code == 409
    assert _status(enrollment).internal_theory_exam_passed is True
