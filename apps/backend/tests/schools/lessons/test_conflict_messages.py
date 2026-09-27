"""QA-WEB-074: a lesson-slot conflict must name what is actually blocking it.

`get_lesson_conflict_errors` used to answer every collision with a fixed
sentence ("Pojazd jest już zajęty w tym terminie.") that carried no date, time
or name, so the office could not tell which lesson to reschedule or call about.
`include_conflict_details` switches in the blocking lesson's own time and
counterpart; it stays off by default because the same function also runs for a
student's self-service booking and reschedule, where naming another student
would leak that student's identity to a peer.

`viewer_membership` narrows that detail further, to QA-SEC-002: an office
member scoped to one branch must not learn another branch's lesson identity
just by forcing a conflict against its vehicle or instructor.
"""

import pytest

from apps.schools.models import Branch
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS, OFFICE_WORK_PERMISSIONS
from apps.schools.services.lesson_conflicts import (
    build_lesson_time_label,
    get_lesson_conflict_errors,
)
from tests.helpers.schools import create_lesson_fixture, create_membership, create_user

pytestmark = pytest.mark.django_db


def _manager(school):
    return create_membership(
        create_user("conflict-manager@example.com"), school, MANAGER_WORK_PERMISSIONS
    )


def test_conflict_errors_default_to_the_bare_messages():
    student, instructor_user, school, enrollment, instructor, lesson = create_lesson_fixture()

    errors = get_lesson_conflict_errors(
        school=school,
        starts_at=lesson.starts_at,
        ends_at=lesson.ends_at,
        enrollment=enrollment,
        driving_hour_balance=None,
        student_user=student,
        instructor=instructor,
        vehicle=lesson.vehicle,
    )

    assert errors == [
        {
            "field": "enrollmentUuid",
            "message": "Kursant ma już zaplanowaną lekcję w tym terminie.",
        },
        {
            "field": "instructorUuid",
            "message": "Instruktor ma już zaplanowaną lekcję w tym terminie.",
        },
        {
            "field": "vehicleUuid",
            "message": "Pojazd jest już zajęty w tym terminie.",
        },
    ]


def test_conflict_errors_name_the_blocking_lesson_when_details_are_included():
    student, instructor_user, school, enrollment, instructor, lesson = create_lesson_fixture()
    time_label = build_lesson_time_label(lesson)
    student_name = f"{student.first_name} {student.last_name}"
    instructor_name = f"{instructor_user.first_name} {instructor_user.last_name}"

    errors = get_lesson_conflict_errors(
        school=school,
        starts_at=lesson.starts_at,
        ends_at=lesson.ends_at,
        enrollment=enrollment,
        driving_hour_balance=None,
        student_user=student,
        instructor=instructor,
        vehicle=lesson.vehicle,
        include_conflict_details=True,
        viewer_membership=_manager(school),
    )

    assert errors == [
        {
            "field": "enrollmentUuid",
            "message": (
                f"Kursant ma już zaplanowaną jazdę {time_label} z instruktorem {instructor_name}."
            ),
        },
        {
            "field": "instructorUuid",
            "message": (
                f"Instruktor ma już zaplanowaną jazdę {time_label} z kursantem {student_name}."
            ),
        },
        {
            "field": "vehicleUuid",
            "message": (
                f"{lesson.vehicle.brand} {lesson.vehicle.model} {lesson.vehicle.registration_number} "
                "ma już zaplanowaną jazdę "
                f"{time_label} z kursantem {student_name}."
            ),
        },
    ]


def test_conflict_details_stay_bare_without_a_real_membership():
    # `include_conflict_details=True` alone is not enough: a caller that omits
    # `viewer_membership` (or passes something other than a real
    # `SchoolStaffMembership`, as the two student self-service call sites'
    # `SimpleNamespace` would) gets the original bare message, never the
    # enriched one.
    student, _instructor_user, school, enrollment, instructor, lesson = create_lesson_fixture()

    errors = get_lesson_conflict_errors(
        school=school,
        starts_at=lesson.starts_at,
        ends_at=lesson.ends_at,
        enrollment=enrollment,
        driving_hour_balance=None,
        student_user=student,
        instructor=instructor,
        vehicle=lesson.vehicle,
        include_conflict_details=True,
    )

    assert errors == [
        {
            "field": "enrollmentUuid",
            "message": "Kursant ma już zaplanowaną lekcję w tym terminie.",
        },
        {
            "field": "instructorUuid",
            "message": "Instruktor ma już zaplanowaną lekcję w tym terminie.",
        },
        {
            "field": "vehicleUuid",
            "message": "Pojazd jest już zajęty w tym terminie.",
        },
    ]


def test_conflict_error_names_the_vehicle_plate_when_it_is_set():
    # QA-WEB-069: two vehicles of the same brand and model must stay
    # distinguishable in the conflict message, which "brand model" alone
    # cannot do.
    student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    lesson.vehicle.registration_number = "WI 10001"
    lesson.vehicle.save(update_fields=["registration_number"])

    errors = get_lesson_conflict_errors(
        school=school,
        starts_at=lesson.starts_at,
        ends_at=lesson.ends_at,
        enrollment=None,
        driving_hour_balance=None,
        student_user=None,
        instructor=None,
        vehicle=lesson.vehicle,
        include_conflict_details=True,
        viewer_membership=_manager(school),
    )

    assert errors == [
        {
            "field": "vehicleUuid",
            "message": (
                "Toyota Yaris WI 10001 ma już zaplanowaną jazdę "
                f"{build_lesson_time_label(lesson)} z kursantem "
                f"{student.first_name} {student.last_name}."
            ),
        }
    ]


def test_conflict_error_names_an_unassigned_instructor():
    student, _instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    lesson.instructor = None
    lesson.save(update_fields=["instructor"])

    errors = get_lesson_conflict_errors(
        school=school,
        starts_at=lesson.starts_at,
        ends_at=lesson.ends_at,
        enrollment=enrollment,
        driving_hour_balance=None,
        student_user=student,
        instructor=None,
        vehicle=None,
        include_conflict_details=True,
        viewer_membership=_manager(school),
    )

    assert errors == [
        {
            "field": "enrollmentUuid",
            "message": (
                "Kursant ma już zaplanowaną jazdę "
                f"{build_lesson_time_label(lesson)} z instruktorem Instruktor nieprzypisany."
            ),
        }
    ]


def test_conflict_details_stay_generic_for_an_office_member_scoped_to_another_branch():
    """Security review of QA-WEB-074 (QA-SEC-002): the conflict check itself
    stays school-wide (a branch-A office must still be refused a branch-B
    vehicle that is genuinely busy), but the enriched message must not name a
    lesson the acting membership could not open directly."""
    student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    own_branch = Branch.objects.create(school=school, name="Mokotów")
    other_branch = Branch.objects.create(school=school, name="Praga")
    lesson.branch = other_branch
    lesson.save(update_fields=["branch"])
    clerk = create_membership(
        create_user("clerk-other-branch@example.com"),
        school,
        OFFICE_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    clerk.branches.set([own_branch])

    errors = get_lesson_conflict_errors(
        school=school,
        starts_at=lesson.starts_at,
        ends_at=lesson.ends_at,
        enrollment=None,
        driving_hour_balance=None,
        student_user=None,
        instructor=None,
        vehicle=lesson.vehicle,
        include_conflict_details=True,
        viewer_membership=clerk,
    )

    assert errors == [
        {
            "field": "vehicleUuid",
            "message": "Pojazd jest już zajęty w tym terminie.",
        }
    ]


def test_conflict_details_are_named_for_an_office_member_in_the_same_branch():
    student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    own_branch = Branch.objects.create(school=school, name="Mokotów")
    lesson.branch = own_branch
    lesson.save(update_fields=["branch"])
    clerk = create_membership(
        create_user("clerk-own-branch@example.com"),
        school,
        OFFICE_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    clerk.branches.set([own_branch])

    errors = get_lesson_conflict_errors(
        school=school,
        starts_at=lesson.starts_at,
        ends_at=lesson.ends_at,
        enrollment=None,
        driving_hour_balance=None,
        student_user=None,
        instructor=None,
        vehicle=lesson.vehicle,
        include_conflict_details=True,
        viewer_membership=clerk,
    )

    assert errors == [
        {
            "field": "vehicleUuid",
            "message": (
                f"{lesson.vehicle.brand} {lesson.vehicle.model} {lesson.vehicle.registration_number} "
                "ma już zaplanowaną jazdę "
                f"{build_lesson_time_label(lesson)} z kursantem "
                f"{student.first_name} {student.last_name}."
            ),
        }
    ]
