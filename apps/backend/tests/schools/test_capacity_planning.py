"""Will the school get through its hours (L26-AN-10 slice 5/8, AN-009).

The spec asks for a calculation somebody can check by hand, so these tests
check it by hand: fixed availability, fixed outstanding hours, and an assertion
on the exact number rather than on its sign.
"""

from datetime import date, datetime, time, timedelta
from decimal import Decimal

import pytest
from django.utils import timezone

from apps.schools.models import (
    Branch,
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
    InstructorAvailabilitySlot,
    SchoolVehicleStatus,
)
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import OWNER_WORK_PERMISSIONS
from apps.schools.selectors.capacity_planning import (
    build_capacity_plan,
    cancellation_rate,
    outstanding_hours_by_category,
    resolve_horizon_weeks,
)
from apps.schools.selectors.staff_workload import week_start_for
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    create_vehicle,
    get_category,
)

pytestmark = pytest.mark.django_db

# A Monday, so the week the plan starts from is unambiguous.
TODAY = date(2026, 8, 3)
_counter = {"n": 0}


def _instructor(school, *, categories=("B",), hours_per_week=10):
    _counter["n"] += 1
    index = _counter["n"]
    # canTeachLessons is what makes this membership count as an instructor:
    # the supply side of the plan is built from people holding that key, so a
    # membership without it contributes no hours and the plan reads as zero.
    membership = create_membership(
        create_user(f"cap-instructor-{index}@example.com"),
        school,
        {"canViewStudents": True, "canTeachLessons": True},
        categories=list(categories),
    )
    if hours_per_week:
        # One weekly slot on Monday, so the week's availability is exactly this.
        InstructorAvailabilitySlot.objects.create(
            school=school,
            instructor=membership,
            weekday=0,
            starts_at=time(8, 0),
            ends_at=time(8 + hours_per_week, 0),
            is_available=True,
        )
    return membership


def _owner(school):
    return create_membership(
        create_user(f"cap-owner-{school.pk}@example.com"),
        school,
        OWNER_WORK_PERMISSIONS,
        categories=["B"],
    )


def _enroll(school, *, category="B", required="30.00", done="0.00", status="ACTIVE"):
    _counter["n"] += 1
    return create_enrollment(
        user=create_user(f"cap-student-{_counter['n']}@example.com"),
        school=school,
        category=category,
        course_label="Standardowy",
        status=status,
        started_at=date(2026, 1, 10),
        practice_done=Decimal(done),
        practice_required=Decimal(required),
    )


def _lesson(school, enrollment, *, status, days_ago):
    starts = timezone.make_aware(datetime.combine(TODAY - timedelta(days=days_ago), time(9, 0)))
    return DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        category=get_category("B"),
        status=status,
        starts_at=starts,
        ends_at=starts + timedelta(hours=1),
    )


def _car(school, *, category="B", status=SchoolVehicleStatus.ACTIVE):
    _counter["n"] += 1
    return create_vehicle(
        school,
        get_category(category),
        year=2024,
        registration_number=f"KR{_counter['n']:05d}",
        status=status,
    )


@pytest.fixture()
def school():
    return create_school("OSK Pojemność")


def test_the_horizon_is_clamped_rather_than_trusted():
    assert resolve_horizon_weeks("6") == 6
    assert resolve_horizon_weeks(None) == 4
    assert resolve_horizon_weeks("nonsens") == 4
    assert resolve_horizon_weeks("1") == 2
    assert resolve_horizon_weeks("99") == 8


def test_outstanding_hours_count_only_what_is_still_owed(school):
    _enroll(school, required="30.00", done="12.00")
    _enroll(school, required="30.00", done="30.00")
    _enroll(school, required="30.00", done="0.00", status="INACTIVE")

    queues = outstanding_hours_by_category(_owner(school))

    assert len(queues) == 1
    assert queues[0]["outstandingHours"] == 18.0
    # The finished course and the closed one are not owed anything.
    assert queues[0]["studentCount"] == 1


def test_the_cancellation_rate_counts_a_no_show_as_a_wasted_hour(school):
    enrollment = _enroll(school)
    _lesson(school, enrollment, status=DrivingLessonStatus.COMPLETED, days_ago=10)
    _lesson(school, enrollment, status=DrivingLessonStatus.COMPLETED, days_ago=11)
    _lesson(school, enrollment, status=DrivingLessonStatus.CANCELLED, days_ago=12)
    _lesson(school, enrollment, status=DrivingLessonStatus.NO_SHOW, days_ago=13)

    assert cancellation_rate(_owner(school), today=TODAY) == 0.5


def test_a_scheduled_lesson_is_not_yet_a_cancellation(school):
    enrollment = _enroll(school)
    _lesson(school, enrollment, status=DrivingLessonStatus.COMPLETED, days_ago=5)
    _lesson(school, enrollment, status=DrivingLessonStatus.SCHEDULED, days_ago=-5)

    assert cancellation_rate(_owner(school), today=TODAY) == 0.0


def test_a_school_with_no_history_has_no_cancellation_rate(school):
    assert cancellation_rate(_owner(school), today=TODAY) == 0.0


def test_the_balance_is_exactly_supply_minus_demand(school):
    """Ten hours a week for two weeks against eighteen owed: two hours over."""
    owner = _owner(school)
    _instructor(school, hours_per_week=10)
    _enroll(school, required="30.00", done="12.00")

    plan = build_capacity_plan(owner, weeks=2, today=TODAY)

    assert plan["outstandingHours"] == 18.0
    assert plan["effectiveSupplyHours"] == 20.0
    assert plan["balanceHours"] == 2.0


def test_a_shortfall_is_reported_as_a_negative_balance(school):
    owner = _owner(school)
    _instructor(school, hours_per_week=5)
    _enroll(school, required="30.00", done="0.00")

    plan = build_capacity_plan(owner, weeks=2, today=TODAY)

    assert plan["balanceHours"] == -20.0
    assert plan["weeksToClearBacklog"] == 6.0


def test_cancellations_reduce_the_supply_the_plan_is_made_from(school):
    """Half the lessons wasted historically means half the free hours will be."""
    owner = _owner(school)
    _instructor(school, hours_per_week=10)
    enrollment = _enroll(school, required="30.00", done="0.00")
    _lesson(school, enrollment, status=DrivingLessonStatus.COMPLETED, days_ago=10)
    _lesson(school, enrollment, status=DrivingLessonStatus.CANCELLED, days_ago=11)

    plan = build_capacity_plan(owner, weeks=2, today=TODAY)

    assert plan["cancellationRate"] == 50.0
    assert plan["weeks"][0]["freeHours"] == 10.0
    assert plan["weeks"][0]["effectiveFreeHours"] == 5.0
    assert plan["effectiveSupplyHours"] == 10.0


def test_a_scheduled_lesson_takes_the_hour_out_of_the_free_supply(school):
    owner = _owner(school)
    instructor = _instructor(school, hours_per_week=10)
    enrollment = _enroll(school)
    starts = timezone.make_aware(datetime.combine(week_start_for(TODAY), time(9, 0)))
    DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        category=get_category("B"),
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=starts,
        ends_at=starts + timedelta(hours=2),
    )

    plan = build_capacity_plan(owner, weeks=2, today=TODAY)

    assert plan["weeks"][0]["scheduledHours"] == 2.0
    assert plan["weeks"][0]["freeHours"] == 8.0


def test_a_school_with_no_capacity_never_clears_its_backlog(school):
    """None rather than a big number: quoting one would imply it eventually does."""
    owner = _owner(school)
    _enroll(school, required="30.00", done="0.00")

    plan = build_capacity_plan(owner, weeks=2, today=TODAY)

    assert plan["effectiveSupplyHours"] == 0.0
    assert plan["weeksToClearBacklog"] is None
    assert plan["estimatedDaysToFirstLesson"] is None


def test_a_new_student_waits_for_the_first_free_hour_not_for_the_queue(school):
    """The backlog takes weeks; the first lesson does not, and says so."""
    owner = _owner(school)
    _instructor(school, hours_per_week=10)
    for _ in range(5):
        _enroll(school, required="30.00", done="0.00")

    plan = build_capacity_plan(owner, weeks=4, today=TODAY)

    assert plan["weeksToClearBacklog"] == 15.0
    assert plan["estimatedDaysToFirstLesson"] == 0


def test_the_queue_is_reported_per_category_worst_first(school):
    owner = _owner(school)
    _instructor(school, hours_per_week=10)
    _enroll(school, category="B", required="30.00", done="10.00")
    _enroll(school, category="A", required="30.00", done="28.00")

    queues = build_capacity_plan(owner, weeks=2, today=TODAY)["categoryQueues"]

    assert [queue["category"] for queue in queues] == ["B", "A"]
    assert queues[0]["outstandingHours"] == 20.0
    assert queues[1]["outstandingHours"] == 2.0


def test_a_category_with_hours_owed_and_no_working_car_is_named(school):
    """Availability says the instructors are there; no car says it cannot happen."""
    owner = _owner(school)
    _instructor(school, hours_per_week=10)
    _enroll(school, category="B", required="30.00", done="0.00")
    _car(school, category="B", status=SchoolVehicleStatus.SERVICE)

    plan = build_capacity_plan(owner, weeks=2, today=TODAY)

    assert plan["categoriesWithoutVehicle"] == ["B"]


def test_a_working_car_clears_the_flag(school):
    owner = _owner(school)
    _instructor(school, hours_per_week=10)
    _enroll(school, category="B", required="30.00", done="0.00")
    _car(school, category="B")

    assert build_capacity_plan(owner, weeks=2, today=TODAY)["categoriesWithoutVehicle"] == []


def test_a_category_nobody_is_waiting_for_is_not_flagged(school):
    """A school with no A students does not need an A car."""
    owner = _owner(school)
    _instructor(school, hours_per_week=10)
    _enroll(school, category="B", required="30.00", done="0.00")
    _car(school, category="B")

    assert build_capacity_plan(owner, weeks=2, today=TODAY)["categoriesWithoutVehicle"] == []


def test_an_overloaded_instructor_is_flagged_for_relief(school):
    """Slice 8/8 found this branch had never been entered by a test.

    Every relief case here returned an empty list, so the row builder inside it
    never ran, and it read `membership.uuid` - a field `SchoolStaffMembership`
    does not have. The panel identifies a membership by its user's uuid, and now
    a test walks through the code that says so.
    """

    owner = _owner(school)
    quiet = _instructor(school, hours_per_week=10)
    busy = _instructor(school, hours_per_week=10)
    for membership, students in ((quiet, 2), (busy, 9)):
        for _ in range(students):
            enrollment = _enroll(school, done="5.00")
            CourseEnrollment.objects.filter(pk=enrollment.pk).update(assigned_instructor=membership)

    relief = build_capacity_plan(owner, weeks=2, today=TODAY)["instructorsNeedingRelief"]

    assert [row["queueCount"] for row in relief] == [9]
    assert relief[0]["membershipUuid"] == str(busy.user.uuid)
    assert relief[0]["name"]


def test_an_evenly_loaded_team_needs_no_relief(school):
    owner = _owner(school)
    for _ in range(3):
        _instructor(school, hours_per_week=10)

    assert build_capacity_plan(owner, weeks=2, today=TODAY)["instructorsNeedingRelief"] == []


def test_one_school_does_not_plan_around_another_schools_students(school):
    owner = _owner(school)
    _instructor(school, hours_per_week=10)
    other = create_school("OSK Obok")
    _enroll(other, required="30.00", done="0.00")

    plan = build_capacity_plan(owner, weeks=2, today=TODAY)

    assert plan["outstandingHours"] == 0.0
    assert plan["categoryQueues"] == []


def test_the_window_covers_exactly_the_horizon(school):
    owner = _owner(school)

    plan = build_capacity_plan(owner, weeks=3, today=TODAY)

    assert plan["windowFrom"] == week_start_for(TODAY)
    assert plan["windowTo"] == week_start_for(TODAY) + timedelta(days=20)
    assert len(plan["weeks"]) == 3


def test_the_endpoint_answers_for_a_member_of_the_school(school):
    owner = _owner(school)
    _instructor(school, hours_per_week=10)
    _enroll(school, required="30.00", done="0.00")
    client = authenticated_client(owner.user)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/analytics/capacity-plan/?tygodnie=2"
    )

    assert response.status_code == 200
    body = response.json()
    assert body["horizonWeeks"] == 2
    assert len(body["weeks"]) == 2


def test_the_endpoint_is_closed_to_somebody_from_another_school(school):
    outsider = create_user("cap-outsider@example.com")
    create_membership(
        outsider,
        create_school("OSK Cudza"),
        OWNER_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = authenticated_client(outsider)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/analytics/capacity-plan/")

    assert response.status_code in (403, 404)


def _scoped_reader(school, email, *, scope, branches=()):
    membership = create_membership(
        create_user(email),
        school,
        OWNER_WORK_PERMISSIONS,
        categories=["B"],
        data_scope=scope,
    )
    membership.branches.set(branches)
    return membership


def test_the_queue_a_branch_member_reads_is_their_branches(school):
    """The demand side narrows with the supply side it is subtracted from."""

    here = Branch.objects.create(school=school, name="Kazimierz")
    elsewhere = Branch.objects.create(school=school, name="Podgórze")
    mine = _enroll(school, required="30.00", done="10.00")
    mine.branch = here
    mine.save(update_fields=["branch", "updated_at"])
    theirs = _enroll(school, required="30.00", done="0.00")
    theirs.branch = elsewhere
    theirs.save(update_fields=["branch", "updated_at"])

    scoped = _scoped_reader(
        school,
        "cap-branch@example.com",
        scope=SchoolStaffDataScope.BRANCHES,
        branches=[here],
    )
    wide = _scoped_reader(school, "cap-wide@example.com", scope=SchoolStaffDataScope.SCHOOL)

    assert outstanding_hours_by_category(scoped)[0]["outstandingHours"] == 20.0
    assert outstanding_hours_by_category(wide)[0]["outstandingHours"] == 50.0


def test_an_own_scoped_member_reads_the_queue_of_their_own_students(school):
    mine = _enroll(school, required="30.00", done="10.00")
    _enroll(school, required="30.00", done="0.00")

    scoped = _scoped_reader(school, "cap-own@example.com", scope=SchoolStaffDataScope.OWN)
    mine.assigned_instructor = scoped
    mine.save(update_fields=["assigned_instructor", "updated_at"])

    assert outstanding_hours_by_category(scoped)[0]["outstandingHours"] == 20.0


def test_the_waste_rate_is_read_off_the_lessons_the_member_reaches(school):
    """A narrowed supply discounted by somebody else's history is the mixed
    reading the scope rule exists to prevent."""

    enrollment = _enroll(school)
    scoped = _scoped_reader(school, "cap-own-waste@example.com", scope=SchoolStaffDataScope.OWN)
    stranger = _instructor(school, hours_per_week=0)

    for status, owner, days_ago in (
        (DrivingLessonStatus.COMPLETED, scoped, 10),
        (DrivingLessonStatus.CANCELLED, scoped, 11),
        (DrivingLessonStatus.CANCELLED, stranger, 12),
        (DrivingLessonStatus.CANCELLED, stranger, 13),
    ):
        lesson = _lesson(school, enrollment, status=status, days_ago=days_ago)
        lesson.instructor = owner
        lesson.save(update_fields=["instructor", "updated_at"])

    # Half of this member's own history is wasted and three quarters of the
    # school's. Both numbers are non-zero on purpose: a rate of zero would also
    # come back from an empty queryset, so the assertion would pass for a scope
    # that failed closed to nothing.
    assert cancellation_rate(scoped, today=TODAY) == 0.5
    wide = _scoped_reader(school, "cap-wide-waste@example.com", scope=SchoolStaffDataScope.SCHOOL)
    assert cancellation_rate(wide, today=TODAY) == 0.75
