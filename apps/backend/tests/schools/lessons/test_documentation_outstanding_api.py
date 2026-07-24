"""API tests for the outstanding lesson documentation list endpoint.

Mirrors the auth/membership setup used by test_lesson_documentation_api.py:
- create_lesson_fixture() from tests.helpers.schools
- APIClient.force_authenticate()
- SchoolStaffMembership with MANAGER_WORK_PERMISSIONS
"""

from datetime import date, timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
    SchoolStaffMembership,
    SchoolVehicle,
)
from apps.schools.models.choices import LessonOfficialEntryStatus
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.schools.services.lesson_documentation import ensure_lesson_completion_documentation
from tests.helpers.schools import create_school, create_user, create_weekly_availability

pytestmark = pytest.mark.django_db


def _make_completed_entry(school, *, status=LessonOfficialEntryStatus.COMPLETED, ended_at=None):
    """Create a LessonOfficialEntry attached to *school* with the given status.

    Uses the same ORM pattern as LessonOfficialEntryFactory but accepts the
    school so multiple entries can share one school (required for scoped list
    tests).
    """
    n = id(school)  # unique-ish seed per school+call chain
    import itertools

    _counter = getattr(_make_completed_entry, "_counter", itertools.count(1))
    _make_completed_entry._counter = _counter
    n = next(_counter)

    student = create_user(f"outstanding-student-{n}@example.com", first_name="Lena", last_name="K")
    instructor_user = create_user(
        f"outstanding-instructor-{n}@example.com", first_name="Adam", last_name="I"
    )
    category = LicenseCategory.objects.get(code="B")
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        practice_done=5,
        practice_required=30,
    )
    instructor = SchoolStaffMembership.objects.create(
        user=instructor_user,
        school=school,
        position="Instruktor",
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, instructor)
    vehicle = SchoolVehicle.objects.create(
        school=school,
        license_category=category,
        brand="Toyota",
        model="Yaris",
        year=2025,
    )
    now = timezone.now()
    starts_at = now - timedelta(hours=3)
    ends_at = now - timedelta(hours=2)
    lesson = DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=starts_at,
        ends_at=ends_at,
        practice_units=2,
    )
    lesson.status = "COMPLETED"
    lesson.completion_note = "Test."
    lesson.completed_by = instructor_user
    lesson.completed_at = ends_at
    lesson.save(
        update_fields=["status", "completion_note", "completed_by", "completed_at", "updated_at"]
    )
    official_entry, _ = ensure_lesson_completion_documentation(
        lesson=lesson, created_by=instructor_user
    )

    if status != official_entry.status:
        official_entry.status = status
        official_entry.save(update_fields=["status", "updated_at"])

    if ended_at is not None:
        duration = official_entry.ended_at - official_entry.started_at
        official_entry.ended_at = ended_at
        official_entry.started_at = ended_at - duration
        official_entry.save(update_fields=["started_at", "ended_at", "updated_at"])

    return official_entry


def _outstanding_url(school):
    return f"/api/v1/schools/memberships/{school.uuid}/lessons/documentation/outstanding/"


def test_outstanding_endpoint_lists_unsigned_entries():
    """COMPLETED entry >72h old appears; SIGNED entry is excluded.

    A COMPLETED entry ended 80 hours ago should appear with
    due_level == "INSTRUCTOR_OVERDUE" (school default: reminder=72h, escalation=168h).
    A SIGNED entry in the same school must NOT appear in the list.
    """
    school = create_school("OSK Outstanding Test")
    create_weekly_availability(school)

    manager = create_user("outstanding-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )

    now = timezone.now()
    _make_completed_entry(
        school,
        status=LessonOfficialEntryStatus.COMPLETED,
        ended_at=now - timedelta(hours=80),
    )
    _make_completed_entry(school, status=LessonOfficialEntryStatus.SIGNED)

    client = APIClient()
    client.force_authenticate(user=manager)
    resp = client.get(_outstanding_url(school))

    assert resp.status_code == 200
    assert resp.data["count"] == 1
    assert resp.data["results"][0]["due_level"] == "INSTRUCTOR_OVERDUE"


def test_outstanding_endpoint_instructor_filter_returns_only_matching_entries():
    """?instructor=<uuid> returns only entries for that instructor; other instructors excluded."""
    school = create_school("OSK Outstanding Filter Test")
    create_weekly_availability(school)

    manager = create_user("outstanding-filter-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )

    entry_a = _make_completed_entry(school, status=LessonOfficialEntryStatus.COMPLETED)
    _make_completed_entry(school, status=LessonOfficialEntryStatus.COMPLETED)

    instructor_a_uuid = str(entry_a.lesson.instructor.user.uuid)

    client = APIClient()
    client.force_authenticate(user=manager)
    resp = client.get(_outstanding_url(school), {"instructor": instructor_a_uuid})

    assert resp.status_code == 200
    assert resp.data["count"] == 1
    assert str(resp.data["results"][0]["lesson_uuid"]) == str(entry_a.lesson.uuid)


def test_outstanding_endpoint_invalid_instructor_uuid_returns_400():
    """?instructor=not-a-uuid must return HTTP 400 (Fix 1 — UUID validation)."""
    school = create_school("OSK Outstanding Bad UUID Test")
    create_weekly_availability(school)

    manager = create_user("outstanding-baduuid-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )

    client = APIClient()
    client.force_authenticate(user=manager)
    resp = client.get(_outstanding_url(school), {"instructor": "not-a-uuid"})

    assert resp.status_code == 400
    assert "instructor" in resp.data


def test_outstanding_endpoint_denies_staff_without_documentation_permission():
    """Staff member lacking any LESSON_DOCUMENTATION_VIEW_PERMISSION_KEYS gets 403."""
    from apps.schools.permissions import EMPTY_WORK_PERMISSIONS

    school = create_school("OSK Outstanding Authz Test")
    create_weekly_availability(school)

    unauthorized_user = create_user("outstanding-no-perm@example.com")
    SchoolStaffMembership.objects.create(
        user=unauthorized_user,
        school=school,
        position="Biuro",
        permissions={
            **EMPTY_WORK_PERMISSIONS,
            "canViewStudents": True,
        },
    )

    client = APIClient()
    client.force_authenticate(user=unauthorized_user)
    resp = client.get(_outstanding_url(school))

    assert resp.status_code == 403


def test_outstanding_list_scoped_to_instructors_own_lessons():
    """SEC-08: a teach-only member sees only their own lessons' outstanding
    entries — not the whole school's student PII."""
    school = create_school("OSK Outstanding Scope")
    create_weekly_availability(school)

    entry_a = _make_completed_entry(school, status=LessonOfficialEntryStatus.COMPLETED)
    _make_completed_entry(school, status=LessonOfficialEntryStatus.COMPLETED)
    instructor_a = entry_a.lesson.instructor  # INSTRUCTOR_WORK_PERMISSIONS membership

    client = APIClient()
    client.force_authenticate(user=instructor_a.user)
    resp = client.get(_outstanding_url(school))

    assert resp.status_code == 200
    assert resp.data["count"] == 1
    assert str(resp.data["results"][0]["lesson_uuid"]) == str(entry_a.lesson.uuid)


def test_outstanding_list_manager_sees_every_instructor():
    """Regression: a manager (team oversight) still sees every instructor's entries."""
    school = create_school("OSK Outstanding Manager Scope")
    create_weekly_availability(school)

    _make_completed_entry(school, status=LessonOfficialEntryStatus.COMPLETED)
    _make_completed_entry(school, status=LessonOfficialEntryStatus.COMPLETED)
    manager = create_user("outstanding-scope-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )

    client = APIClient()
    client.force_authenticate(user=manager)
    resp = client.get(_outstanding_url(school))

    assert resp.status_code == 200
    assert resp.data["count"] == 2


def test_outstanding_payload_carries_enrollment_uuid_for_student_card_link():
    """L26-DOC-05 s2: queue rows link to the student card, so the payload
    carries the enrollment uuid."""
    school = create_school("OSK Outstanding Enrollment Link")
    create_weekly_availability(school)
    entry = _make_completed_entry(school, status=LessonOfficialEntryStatus.COMPLETED)

    manager = create_user("outstanding-enrollment-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )

    client = APIClient()
    client.force_authenticate(user=manager)
    resp = client.get(_outstanding_url(school))

    assert resp.status_code == 200
    assert str(resp.data["results"][0]["enrollment_uuid"]) == str(entry.enrollment.uuid)


def test_outstanding_due_level_filter_returns_only_matching_entries():
    """L26-DOC-05 s2: ?due_level narrows to the computed reminder level, with
    the count reflecting the filtered set (default thresholds: 72h/168h)."""
    school = create_school("OSK Outstanding Due Filter")
    create_weekly_availability(school)
    escalated = _make_completed_entry(
        school,
        status=LessonOfficialEntryStatus.COMPLETED,
        ended_at=timezone.now() - timedelta(days=30),
    )
    _make_completed_entry(
        school,
        status=LessonOfficialEntryStatus.COMPLETED,
        ended_at=timezone.now() - timedelta(minutes=5),
    )

    manager = create_user("outstanding-due-filter-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )

    client = APIClient()
    client.force_authenticate(user=manager)
    resp = client.get(_outstanding_url(school), {"due_level": "manager_escalation"})

    assert resp.status_code == 200
    assert resp.data["count"] == 1
    assert str(resp.data["results"][0]["lesson_uuid"]) == str(escalated.lesson.uuid)


def test_outstanding_invalid_due_level_returns_400():
    school = create_school("OSK Outstanding Due Invalid")
    create_weekly_availability(school)
    manager = create_user("outstanding-due-invalid-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )

    client = APIClient()
    client.force_authenticate(user=manager)
    resp = client.get(_outstanding_url(school), {"due_level": "nonsense"})

    assert resp.status_code == 400
