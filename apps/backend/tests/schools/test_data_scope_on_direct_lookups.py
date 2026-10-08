"""Data scope on the lookups that name a person or a lesson by uuid: a uuid that appears on
no screen must not reach a row outside the scope. Each test is a pair, inside and outside,
so a fix that closes the door by breaking the lock fails its other half.
"""

from datetime import timedelta

import pytest
from django.utils import timezone

from apps.schools.models import (
    Branch,
    DrivingLessonStatus,
    SchoolStaffDataScope,
    SchoolStaffMembershipStatus,
)
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_driving_lesson,
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    create_weekly_availability,
    get_category,
)
from tests.schools.lessons.factories import LessonOfficialEntryFactory

pytestmark = pytest.mark.django_db

BASE = "/api/v1/schools/memberships/{school}/"

_counter = {"n": 0}


def _member(school, permissions, *, scope=SchoolStaffDataScope.OWN, branches=()):
    _counter["n"] += 1
    membership = create_membership(
        create_user(f"direct-{_counter['n']}@example.com"),
        school,
        permissions,
        data_scope=scope,
        categories=["B"],
    )
    membership.branches.set(branches)
    return membership


def _two_branches():
    school = create_school("OSK Dwa Oddziały")
    here = Branch.objects.create(school=school, name="Mokotów")
    there = Branch.objects.create(school=school, name="Praga")
    return school, here, there


def _branch_admin(school, branch):
    """Full permissions, reach limited to one branch: the branch manager."""
    return _member(
        school,
        MANAGER_WORK_PERMISSIONS,
        scope=SchoolStaffDataScope.BRANCHES,
        branches=[branch],
    )


def _instructor_in(school, branch):
    return _member(
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        scope=SchoolStaffDataScope.BRANCHES,
        branches=[branch],
    )


def _enrollment(school, instructor, *, branch):
    _counter["n"] += 1
    return create_enrollment(
        user=create_user(f"direct-student-{_counter['n']}@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=timezone.localdate(),
        assigned_instructor=instructor,
        branch=branch,
    )


def _staff_url(school, target, suffix):
    return BASE.format(school=school.uuid) + f"staff/{target.user.uuid}/{suffix}/"


# --- staff card mutations and the audit trail (apply_staff_scope) -----------


def test_a_branch_admin_edits_permissions_only_inside_its_branch():
    school, here, there = _two_branches()
    admin = _branch_admin(school, here)
    colleague = _instructor_in(school, here)
    stranger = _instructor_in(school, there)
    client = authenticated_client(admin.user)
    payload = {"permissions": INSTRUCTOR_WORK_PERMISSIONS}

    inside = client.patch(_staff_url(school, colleague, "permissions"), payload, format="json")
    outside = client.patch(_staff_url(school, stranger, "permissions"), payload, format="json")

    assert inside.status_code == 200
    assert outside.status_code == 404


def test_a_branch_admin_changes_status_only_inside_its_branch():
    school, here, there = _two_branches()
    admin = _branch_admin(school, here)
    colleague = _instructor_in(school, here)
    stranger = _instructor_in(school, there)
    client = authenticated_client(admin.user)
    payload = {"status": "suspended"}

    inside = client.patch(_staff_url(school, colleague, "status"), payload, format="json")
    outside = client.patch(_staff_url(school, stranger, "status"), payload, format="json")

    assert inside.status_code == 200
    assert outside.status_code == 404
    stranger.refresh_from_db()
    assert stranger.status == SchoolStaffMembershipStatus.ACTIVE


def test_a_branch_admin_records_certificates_only_inside_its_branch():
    school, here, there = _two_branches()
    admin = _branch_admin(school, here)
    colleague = _instructor_in(school, here)
    stranger = _instructor_in(school, there)
    client = authenticated_client(admin.user)
    payload = {
        "medicalExamValidUntil": "2027-01-15",
        "psychologicalExamValidUntil": None,
        "instructorLicenceValidUntil": None,
    }

    inside = client.patch(_staff_url(school, colleague, "certificates"), payload, format="json")
    outside = client.patch(_staff_url(school, stranger, "certificates"), payload, format="json")

    assert inside.status_code == 200
    assert outside.status_code == 404
    stranger.refresh_from_db()
    assert stranger.medical_exam_valid_until is None


def test_a_branch_admin_sets_teaching_categories_only_inside_its_branch():
    school, here, there = _two_branches()
    admin = _branch_admin(school, here)
    colleague = _instructor_in(school, here)
    stranger = _instructor_in(school, there)
    client = authenticated_client(admin.user)
    payload = {"categories": ["C"], "instructorRecordNumber": "00456/2026"}

    inside = client.patch(_staff_url(school, colleague, "teaching"), payload, format="json")
    outside = client.patch(_staff_url(school, stranger, "teaching"), payload, format="json")

    assert inside.status_code == 200
    assert outside.status_code == 404
    stranger.refresh_from_db()
    assert stranger.instructor_record_number != "00456/2026"


def test_a_branch_admin_reads_the_audit_trail_only_inside_its_branch():
    school, here, there = _two_branches()
    admin = _branch_admin(school, here)
    colleague = _instructor_in(school, here)
    stranger = _instructor_in(school, there)
    client = authenticated_client(admin.user)

    inside = client.get(_staff_url(school, colleague, "membership-audit"))
    outside = client.get(_staff_url(school, stranger, "membership-audit"))

    assert inside.status_code == 200
    assert outside.status_code == 404


# --- an instructor's working hours (instructor_within_branch_scope) ---------


def _availability_url(school, instructor):
    return BASE.format(school=school.uuid) + f"availability/instructors/{instructor.user.uuid}/"


def test_an_instructor_reads_their_own_hours_and_not_a_colleagues():
    school = create_school("OSK Grafik")
    mine = _member(school, INSTRUCTOR_WORK_PERMISSIONS)
    theirs = _member(school, INSTRUCTOR_WORK_PERMISSIONS)
    client = authenticated_client(mine.user)

    own = client.get(_availability_url(school, mine))
    colleague = client.get(_availability_url(school, theirs))

    assert own.status_code == 200
    assert colleague.status_code == 404


def test_a_branch_office_edits_instructor_hours_only_inside_its_branch():
    school, here, there = _two_branches()
    office = _branch_admin(school, here)
    colleague = _instructor_in(school, here)
    stranger = _instructor_in(school, there)
    client = authenticated_client(office.user)
    payload = {
        "weeklyAvailability": {
            "MONDAY": {"enabled": True, "ranges": [{"from": "10:00", "to": "14:00"}]},
            **{
                day: {"enabled": False, "ranges": []}
                for day in ("TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY")
            },
        }
    }

    inside = client.patch(_availability_url(school, colleague), payload, format="json")
    outside = client.patch(_availability_url(school, stranger), payload, format="json")

    assert inside.status_code == 200
    assert outside.status_code == 404


# --- the hourly rate (apply_staff_scope) -------------------------------------


def test_a_branch_bookkeeper_agrees_rates_only_inside_its_branch():
    school, here, there = _two_branches()
    bookkeeper = _branch_admin(school, here)
    colleague = _instructor_in(school, here)
    stranger = _instructor_in(school, there)
    client = authenticated_client(bookkeeper.user)
    url = BASE.format(school=school.uuid) + "instructor-settlements/"

    inside = client.post(
        url, {"instructorUuid": str(colleague.user.uuid), "hourlyRate": 55}, format="json"
    )
    outside = client.post(
        url, {"instructorUuid": str(stranger.user.uuid), "hourlyRate": 55}, format="json"
    )

    assert inside.status_code == 200
    assert outside.status_code == 400
    stranger.refresh_from_db()
    assert stranger.hourly_rate is None


# --- free lesson slots (instructor and learner both scoped) ------------------


def _slot_query(instructor, **extra):
    day = (timezone.localdate() + timedelta(days=2)).isoformat()
    return {
        "instructorUuid": str(instructor.user.uuid),
        "dateFrom": day,
        "dateTo": day,
        "durationMinutes": 90,
        "stepMinutes": 30,
        **extra,
    }


def test_a_branch_office_lists_free_slots_only_of_its_own_branch():
    school, here, there = _two_branches()
    create_weekly_availability(school)
    office = _branch_admin(school, here)
    colleague = _instructor_in(school, here)
    stranger = _instructor_in(school, there)
    client = authenticated_client(office.user)
    url = BASE.format(school=school.uuid) + "lessons/available-slots/"

    inside = client.get(url, _slot_query(colleague))
    outside = client.get(url, _slot_query(stranger))

    assert inside.status_code == 200
    assert outside.status_code == 404


def test_an_instructor_cannot_name_a_colleagues_learner_when_asking_for_slots():
    """The learner's other lessons shape the answer, so naming one is reading
    their timetable."""
    school = create_school("OSK Sloty")
    create_weekly_availability(school)
    mine = _member(school, INSTRUCTOR_WORK_PERMISSIONS)
    theirs = _member(school, INSTRUCTOR_WORK_PERMISSIONS)
    own_learner = _enrollment(school, mine, branch=None)
    their_learner = _enrollment(school, theirs, branch=None)
    client = authenticated_client(mine.user)
    url = BASE.format(school=school.uuid) + "lessons/available-slots/"

    inside = client.get(url, _slot_query(mine, enrollmentUuid=str(own_learner.uuid)))
    outside = client.get(url, _slot_query(mine, enrollmentUuid=str(their_learner.uuid)))

    assert inside.status_code == 200
    assert outside.status_code == 404


# --- lesson documentation behind lessons:manage (within_branch_scope) --------


def test_a_branch_office_opens_documentation_only_of_its_own_branch():
    entry = LessonOfficialEntryFactory()
    school = entry.school
    here = Branch.objects.create(school=school, name="Mokotów")
    there = Branch.objects.create(school=school, name="Praga")
    lesson_here = entry.lesson
    lesson_here.branch = here
    lesson_here.save(update_fields=["branch", "updated_at"])
    lesson_there = create_driving_lesson(
        enrollment=lesson_here.enrollment,
        school=school,
        instructor=lesson_here.instructor,
        category=get_category("B"),
        status=DrivingLessonStatus.COMPLETED,
        starts_at=lesson_here.starts_at - timedelta(days=1),
        ends_at=lesson_here.ends_at - timedelta(days=1),
        branch=there,
    )
    office = _branch_admin(school, here)
    client = authenticated_client(office.user)

    def url(lesson):
        return BASE.format(school=school.uuid) + f"lessons/{lesson.uuid}/documentation/"

    inside = client.get(url(lesson_here))
    outside = client.get(url(lesson_there))

    assert inside.status_code == 200
    assert outside.status_code == 403


def test_a_branch_office_opens_the_documentation_card_only_of_its_own_branch():
    school, here, there = _two_branches()
    instructor = _instructor_in(school, there)
    learner_here = _enrollment(school, instructor, branch=here)
    learner_there = _enrollment(school, instructor, branch=there)
    office = _branch_admin(school, here)
    client = authenticated_client(office.user)

    def url(enrollment):
        return BASE.format(school=school.uuid) + f"students/{enrollment.uuid}/documentation-card/"

    inside = client.get(url(learner_here))
    outside = client.get(url(learner_there))

    assert inside.status_code == 200
    assert outside.status_code == 403
