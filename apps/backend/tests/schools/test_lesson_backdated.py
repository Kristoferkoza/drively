"""Recording a lesson that already happened: only this path opts into a past `startsAt`,
permission, closed-course, capacity and collision checks still apply, and the entry is
marked in the model and the audit log.
"""

from datetime import datetime, time as dtime, timedelta

import pytest
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.schools.models import (
    DrivingLesson,
    DrivingLessonStatus,
    LessonDocumentationAuditAction,
    LessonDocumentationAuditLog,
    LessonOfficialEntry,
    LessonOfficialEntryStatus,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, OWNER_WORK_PERMISSIONS
from apps.schools.services.lesson_mutations import (
    record_backdated_school_driving_lesson,
    reschedule_school_driving_lesson,
)
from apps.schools.services.lesson_scheduling import resolve_scheduled_lesson_payload
from tests.helpers.schools import (
    create_driving_lesson,
    create_membership,
    create_user,
    create_weekly_availability,
    get_next_available_lesson_start,
)

pytestmark = pytest.mark.django_db


@pytest.fixture
def office_membership(school):
    """The acting office membership with `canManageLessons`: `staff_membership` merges the presets
    with the instructor one last, which turns that key off.
    """
    office_user = create_user("backdated-office@example.com")
    return create_membership(office_user, school, OWNER_WORK_PERMISSIONS)


def _past_weekday_lesson_start(days_ago=3):
    """A weekday timestamp safely in the past, inside the 08:00-18:00/20:00
    weekly availability the `school`/`staff_membership` fixtures set up."""
    target_date = timezone.localdate() - timedelta(days=days_ago)
    while target_date.weekday() >= 5:
        target_date -= timedelta(days=1)
    return timezone.make_aware(datetime.combine(target_date, dtime(10, 0)))


def _backdated_payload(enrollment, instructor_membership, vehicle, starts_at, ends_at, **extra):
    return {
        "enrollmentUuid": str(enrollment.uuid),
        "instructorUuid": str(instructor_membership.user.uuid),
        "vehicleUuid": str(vehicle.uuid),
        "category": "B",
        "startsAt": starts_at,
        "endsAt": ends_at,
        **extra,
    }


# ---------------------------------------------------------------------------
# `allow_backdated` opt-in on the shared payload resolver
# ---------------------------------------------------------------------------


def test_resolve_scheduled_lesson_payload_rejects_past_by_default(
    staff_membership, enrollment, vehicle
):
    starts_at = _past_weekday_lesson_start()
    ends_at = starts_at + timedelta(minutes=90)

    with pytest.raises(ValidationError) as exc:
        resolve_scheduled_lesson_payload(
            staff_membership.school,
            _backdated_payload(enrollment, staff_membership, vehicle, starts_at, ends_at),
            staff_viewer=staff_membership,
        )

    assert exc.value.get_codes() == ["lesson_must_be_in_future"]


def test_resolve_scheduled_lesson_payload_allows_past_when_opted_in(
    staff_membership, enrollment, vehicle
):
    starts_at = _past_weekday_lesson_start()
    ends_at = starts_at + timedelta(minutes=90)

    payload = resolve_scheduled_lesson_payload(
        staff_membership.school,
        _backdated_payload(enrollment, staff_membership, vehicle, starts_at, ends_at),
        staff_viewer=staff_membership,
        allow_backdated=True,
    )

    assert payload["starts_at"] == starts_at


def test_reschedule_still_rejects_past_date_without_opt_in(staff_membership, scheduled_lesson):
    """The opt-in never leaks into reschedule: it stays the office's only
    entry point to a backdated entry, never a way to move
    an existing lesson into the past."""
    starts_at = _past_weekday_lesson_start()
    ends_at = starts_at + timedelta(minutes=90)

    with pytest.raises(ValidationError) as exc:
        reschedule_school_driving_lesson(
            membership=staff_membership,
            lesson_uuid=scheduled_lesson.uuid,
            data={"startsAt": starts_at, "endsAt": ends_at},
            cancelled_by=staff_membership.user,
        )

    assert exc.value.get_codes() == ["lesson_must_be_in_future"]


# ---------------------------------------------------------------------------
# `record_backdated_school_driving_lesson`
# ---------------------------------------------------------------------------


def test_record_backdated_lesson_requires_can_manage_lessons(school, enrollment, vehicle):
    instructor_user = create_user("backdated-instructor-only@example.com")
    instructor_only = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, instructor_only)
    starts_at = _past_weekday_lesson_start()
    ends_at = starts_at + timedelta(minutes=90)

    with pytest.raises(PermissionDenied):
        record_backdated_school_driving_lesson(
            membership=instructor_only,
            data=_backdated_payload(enrollment, instructor_only, vehicle, starts_at, ends_at),
            recorded_by=instructor_user,
        )


def test_record_backdated_lesson_rejects_future_starts_at(
    office_membership, staff_membership, enrollment, vehicle
):
    """`allow_backdated=True` drops the "only future" bound rather than inverting it, so a future
    `startsAt` is refused here, or a drive that never happened could be COMPLETED.
    """
    starts_at = get_next_available_lesson_start(days_ahead=2)
    ends_at = starts_at + timedelta(minutes=90)

    with pytest.raises(ValidationError) as exc:
        record_backdated_school_driving_lesson(
            membership=office_membership,
            data=_backdated_payload(enrollment, staff_membership, vehicle, starts_at, ends_at),
            recorded_by=office_membership.user,
        )

    assert "startsAt" in exc.value.detail
    assert not DrivingLesson.objects.filter(enrollment=enrollment).exists()


def test_record_backdated_lesson_rejects_closed_course(
    office_membership, staff_membership, enrollment, vehicle
):
    enrollment.closed_at = timezone.now()
    enrollment.save(update_fields=["closed_at"])
    starts_at = _past_weekday_lesson_start()
    ends_at = starts_at + timedelta(minutes=90)

    with pytest.raises(ValidationError) as exc:
        record_backdated_school_driving_lesson(
            membership=office_membership,
            data=_backdated_payload(enrollment, staff_membership, vehicle, starts_at, ends_at),
            recorded_by=office_membership.user,
        )

    assert exc.value.get_codes() == {"detail": "course_closed"}


def test_record_backdated_lesson_rejects_capacity_exceeded(
    office_membership, staff_membership, enrollment, vehicle
):
    # Only 1 h left bookable; the backdated lesson below asks for 1.5 h.
    enrollment.practice_required = enrollment.practice_done + 1
    enrollment.save(update_fields=["practice_required"])
    starts_at = _past_weekday_lesson_start()
    ends_at = starts_at + timedelta(minutes=90)

    with pytest.raises(ValidationError) as exc:
        record_backdated_school_driving_lesson(
            membership=office_membership,
            data=_backdated_payload(enrollment, staff_membership, vehicle, starts_at, ends_at),
            recorded_by=office_membership.user,
        )

    assert "practiceUnits" in exc.value.detail


def test_record_backdated_lesson_rejects_instructor_conflict(
    school, office_membership, staff_membership, enrollment, vehicle
):
    starts_at = _past_weekday_lesson_start()
    ends_at = starts_at + timedelta(minutes=90)
    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=staff_membership,
        vehicle=vehicle,
        category=vehicle.license_category,
        starts_at=starts_at,
        ends_at=ends_at,
        practice_units=2,
    )

    with pytest.raises(ValidationError) as exc:
        record_backdated_school_driving_lesson(
            membership=office_membership,
            data=_backdated_payload(enrollment, staff_membership, vehicle, starts_at, ends_at),
            recorded_by=office_membership.user,
        )

    assert "conflicts" in exc.value.detail


def test_record_backdated_lesson_success_marks_lesson_and_audit_log(
    office_membership, staff_membership, enrollment, vehicle
):
    starts_at = _past_weekday_lesson_start()
    ends_at = starts_at + timedelta(minutes=90)

    lesson, official_entry = record_backdated_school_driving_lesson(
        membership=office_membership,
        data=_backdated_payload(enrollment, staff_membership, vehicle, starts_at, ends_at),
        recorded_by=office_membership.user,
        completion_note="Jazda odbyła się, wpis dodany później.",
    )

    lesson.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.COMPLETED
    assert lesson.scheduled_backdated_at is not None
    assert lesson.scheduled_backdated_by_id == office_membership.user_id
    assert lesson.completed_by_id == office_membership.user_id

    assert official_entry.status == LessonOfficialEntryStatus.COMPLETED
    assert LessonOfficialEntry.objects.filter(lesson=lesson).count() == 1

    audit_event = LessonDocumentationAuditLog.objects.get(
        lesson=lesson,
        action=LessonDocumentationAuditAction.LESSON_SCHEDULED_BACKDATED,
    )
    assert audit_event.official_entry is None


def test_record_backdated_lesson_rejects_a_start_before_the_course(
    office_membership, staff_membership, enrollment, vehicle
):
    """The same rule an exam follows: nothing in the course happens before it starts."""
    starts_at = _past_weekday_lesson_start()
    enrollment.started_at = timezone.localdate(starts_at) + timedelta(days=1)
    enrollment.save(update_fields=["started_at"])

    with pytest.raises(ValidationError) as exc:
        record_backdated_school_driving_lesson(
            membership=office_membership,
            data=_backdated_payload(
                enrollment, staff_membership, vehicle, starts_at, starts_at + timedelta(minutes=90)
            ),
            recorded_by=office_membership.user,
        )

    assert exc.value.get_codes() == {"startsAt": "backdated_lesson_before_course_start"}
    assert not DrivingLesson.objects.filter(enrollment=enrollment).exists()
