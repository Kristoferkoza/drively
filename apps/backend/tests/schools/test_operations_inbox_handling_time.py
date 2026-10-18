"""A case without a deadline of its own is late only once its handling time has run out."""

from datetime import UTC, date, datetime, time, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import (
    LessonEntryAmendment,
    LessonEntryAmendmentStatus,
    LessonOfficialEntryStatus,
    OperationsInboxBucket,
    OperationsInboxEventType,
    SchoolStaffJoinRequest,
    SchoolStaffMembershipStatus,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.schools.selectors.operations_inbox import PROVIDERS
from apps.schools.selectors.operations_inbox_items import HANDLING_TIME
from tests.helpers.schools import create_enrollment, create_membership, create_school, create_user
from tests.schools.lessons.factories import LessonOfficialEntryFactory

pytestmark = pytest.mark.django_db

COURSE_START = date(2026, 3, 2)
ASSIGNED_AT = datetime(2026, 3, 2, 9, 30, tzinfo=UTC)


def _manager(school):
    user = create_user(f"handling-manager-{school.pk}@example.com")
    return create_membership(user, school, MANAGER_WORK_PERMISSIONS)


def _student_without_first_lesson():
    school = create_school("OSK Czas na pierwszą jazdę")
    instructor = create_membership(
        create_user("handling-instructor@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
        status=SchoolStaffMembershipStatus.ACTIVE,
    )
    create_enrollment(
        user=create_user("handling-first-lesson@example.com"),
        school=school,
        category="B",
        status="ACTIVE",
        started_at=COURSE_START,
        assigned_instructor=instructor,
        assigned_instructor_at=ASSIGNED_AT,
        last_lesson_at=None,
    )
    return _manager(school), ASSIGNED_AT


def _student_waiting_for_instructor():
    school = create_school("OSK Czas na instruktora")
    create_enrollment(
        user=create_user("handling-waiting@example.com"),
        school=school,
        category="B",
        status="ACTIVE",
        started_at=COURSE_START,
    )
    return _manager(school), timezone.make_aware(datetime.combine(COURSE_START, time.min))


def _staff_join_request():
    school = create_school("OSK Czas na prośbę")
    join_request = SchoolStaffJoinRequest.objects.create(
        school=school, user=create_user("handling-candidate@example.com")
    )
    return _manager(school), join_request.requested_at


def _lesson_amendment():
    entry = LessonOfficialEntryFactory(status=LessonOfficialEntryStatus.SIGNED)
    amendment = LessonEntryAmendment.objects.create(
        official_entry=entry,
        school=entry.school,
        lesson=entry.lesson,
        requested_by=entry.lesson.instructor.user,
        status=LessonEntryAmendmentStatus.PENDING,
        field_name="kilometers",
        field_label="Kilometry",
        old_value_hash="a" * 64,
        new_value="12.0",
        reason="Pomyłka w liczbie kilometrów.",
    )
    return _manager(entry.school), amendment.created_at


CASES = {
    OperationsInboxEventType.STUDENT_WITHOUT_FIRST_LESSON: _student_without_first_lesson,
    OperationsInboxEventType.STUDENT_WAITING_FOR_INSTRUCTOR: _student_waiting_for_instructor,
    OperationsInboxEventType.STAFF_JOIN_REQUEST_PENDING: _staff_join_request,
    OperationsInboxEventType.LESSON_AMENDMENT_PENDING: _lesson_amendment,
}


def test_the_handling_times_are_the_owner_decision():
    assert {
        OperationsInboxEventType.STUDENT_WITHOUT_FIRST_LESSON: timedelta(days=3),
        OperationsInboxEventType.STUDENT_WAITING_FOR_INSTRUCTOR: timedelta(days=2),
        OperationsInboxEventType.STAFF_JOIN_REQUEST_PENDING: timedelta(days=2),
        OperationsInboxEventType.LESSON_AMENDMENT_PENDING: timedelta(days=2),
    } == HANDLING_TIME


def test_every_kind_with_a_handling_time_has_a_boundary_case():
    assert set(CASES) == set(HANDLING_TIME)


@pytest.mark.parametrize("event_type", list(CASES), ids=str)
def test_a_case_turns_overdue_only_once_its_handling_time_runs_out(event_type):
    membership, started_at = CASES[event_type]()
    deadline = started_at + HANDLING_TIME[event_type]
    _permission_check, provider = PROVIDERS[event_type]

    (before,) = provider(membership, now=deadline - timedelta(minutes=1))
    (after,) = provider(membership, now=deadline + timedelta(minutes=1))

    assert before["bucket"] != OperationsInboxBucket.OVERDUE
    assert after["bucket"] == OperationsInboxBucket.OVERDUE
    assert before["dueAt"] == deadline
    # The row still says since when the case has waited.
    assert before["stateSince"] == started_at
