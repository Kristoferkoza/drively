"""Row level security hides the PKK profile once a course closes, so the course states what
closing froze and its writes no longer reach the profile; on SQLite a later profile change
stands in for the hiding.
"""

import importlib
from datetime import date, timedelta
from types import SimpleNamespace

import pytest
from django.apps import apps
from django.utils import timezone

from apps.schools.models import (
    CandidateProfile,
    CandidateProfileStatus,
    CourseClosureReason,
    CourseDocument,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseEnrollment,
    CourseEnrollmentStatus,
    CourseRequirementStatus,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.schools.services.course_closure import close_course_enrollment
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

MIGRATION = importlib.import_module("apps.schools.migrations.0138_courseenrollment_closed_pkk")
EDITOR = SimpleNamespace(connection=SimpleNamespace(alias="default"))

STUDENT_URL = "/api/v1/schools/memberships/{school}/students/{course}/"
REGISTER_URL = "/api/v1/schools/memberships/{school}/training-register/"
DOCUMENT_URL = "/api/v1/schools/memberships/{school}/documents/{document}/"
CLOSURE_URL = "/api/v1/schools/memberships/{school}/students/{course}/closure/"


def _course(slug, *, closed=True):
    school = create_school(f"OSK PKK {slug}")
    manager = create_user(f"pkk-closed-{slug}-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=create_user(f"pkk-closed-{slug}@example.com", first_name="Ola", last_name="Z"),
        school=school,
        course_label="Standardowy",
        started_at=date(2026, 1, 10),
    )
    downloaded = timezone.now() - timedelta(days=30)
    profile = CandidateProfile.objects.create(
        user=enrollment.user,
        category="B",
        pkk_number="1234567890",
        status=CandidateProfileStatus.AVAILABLE,
        blocked_at=downloaded,
        released_at=downloaded + timedelta(days=29),
    )
    CourseRequirementStatus.objects.create(enrollment=enrollment, candidate_profile=profile)
    if closed:
        close_course_enrollment(
            enrollment, reason=CourseClosureReason.INTERRUPTED, closed_by=manager
        )
    return school, authenticated_client(manager), enrollment, profile


def _later_correction(profile):
    CandidateProfile.objects.filter(pk=profile.pk).update(pkk_number="9999999999", released_at=None)


def test_closing_freezes_what_the_register_package_and_checklist_state_about_the_pkk():
    school, client, enrollment, profile = _course("zamrozenie")
    _later_correction(profile)
    course_url = STUDENT_URL.format(school=school.uuid, course=enrollment.uuid)

    register = client.get(REGISTER_URL.format(school=school.uuid))
    package = client.get(course_url + "completion-package/")
    readiness = client.get(course_url + "readiness/")

    assert register.data["entries"][0]["pkkNumber"] == "1234567890"
    entry = next(item for item in package.data["documents"] if item["key"] == "pkkReturn")
    assert entry["available"] is True
    assert readiness.data["manual"]["pkkNumber"] == "1234567890"
    assert readiness.data["manual"]["pkkReturnedAt"] is not None


def test_an_open_course_still_reads_the_profile_live():
    school, client, _enrollment, profile = _course("otwarty", closed=False)
    _later_correction(profile)

    register = client.get(REGISTER_URL.format(school=school.uuid))

    assert register.data["entries"][0]["pkkNumber"] == "9999999999"


def test_closing_straight_from_a_suspension_freezes_the_number():
    """Closed through the API, so row level security decides what the suspended course reads."""
    school, client, enrollment, _profile = _course("zawieszony", closed=False)
    CourseEnrollment.objects.filter(pk=enrollment.pk).update(
        status=CourseEnrollmentStatus.SUSPENDED
    )

    response = client.post(
        CLOSURE_URL.format(school=school.uuid, course=enrollment.uuid),
        {"reason": CourseClosureReason.INTERRUPTED},
        format="json",
    )

    assert response.status_code == 201, response.content
    enrollment.refresh_from_db()
    assert enrollment.closed_pkk_number == "1234567890"


def test_a_closed_course_saves_its_documents_without_reaching_the_profile():
    school, client, enrollment, profile = _course("dokumenty")
    pkk = CourseDocument.objects.create(
        enrollment=enrollment,
        type=CourseDocumentType.PKK,
        status=CourseDocumentStatus.ACCEPTED,
        document_number="1234567890",
    )
    medical = CourseDocument.objects.create(
        enrollment=enrollment,
        type=CourseDocumentType.MEDICAL_CERTIFICATE,
        status=CourseDocumentStatus.RECEIVED,
    )

    for document, payload in (
        (medical, {"status": "ACCEPTED"}),
        (pkk, {"status": "ACCEPTED", "documentNumber": "55555555555555555555"}),
    ):
        response = client.patch(
            DOCUMENT_URL.format(school=school.uuid, document=document.uuid), payload, format="json"
        )
        assert response.status_code == 200, response.content

    profile.refresh_from_db()
    assert profile.pkk_number == "1234567890"


def test_a_closed_course_checklist_repeats_its_frozen_ticks_and_refuses_moving_them():
    school, client, enrollment, _profile = _course("formalnosci")
    url = STUDENT_URL.format(school=school.uuid, course=enrollment.uuid) + "readiness/"

    saved = client.patch(
        url,
        {"pkkDownloaded": True, "pkkReturned": True, "notes": "Po zamknięciu."},
        format="json",
    )
    moved = client.patch(url, {"pkkReturned": False}, format="json")

    assert saved.status_code == 200, saved.content
    assert saved.data["notes"] == "Po zamknięciu."
    assert moved.status_code == 400
    assert "course_closed" in str(moved.data["codes"])


def test_the_backfill_freezes_courses_closed_before_it_without_another_schools_borrow():
    school, _client, returned, _profile = _course("migracja")
    other_school = create_school("OSK PKK migracja obca")
    held = create_enrollment(
        user=create_user("pkk-closed-migracja-held@example.com"),
        school=school,
        started_at=date(2026, 1, 10),
        closed_at=timezone.now(),
    )
    held_profile = CandidateProfile.objects.create(
        user=held.user,
        category="B",
        pkk_number="2222222222",
        status=CandidateProfileStatus.BLOCKED,
        blocked_by_school=other_school,
        blocked_at=timezone.now(),
    )
    CourseRequirementStatus.objects.create(enrollment=held, candidate_profile=held_profile)
    CourseEnrollment.objects.filter(pk=returned.pk).update(
        closed_pkk_number="", closed_pkk_downloaded_at=None, closed_pkk_returned_at=None
    )

    MIGRATION.freeze_closed_pkk(apps, EDITOR)

    returned.refresh_from_db()
    held.refresh_from_db()
    assert returned.closed_pkk_number == "1234567890"
    assert returned.closed_pkk_returned_at is not None
    assert (held.closed_pkk_number, held.closed_pkk_downloaded_at) == ("2222222222", None)
