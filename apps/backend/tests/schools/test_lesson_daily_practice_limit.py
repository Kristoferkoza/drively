"""Daily cap on practical driving hours (PANEL-05, § 11 ust. 1 of the
training regulation).

Covers `validate_daily_practice_limit` (services/lesson_daily_limit.py) where
it is wired, in `resolve_scheduled_lesson_payload`, so every planning path
(office create, backdated entry, office reschedule, student booking and
reschedule) is behind it:
- 2 hours a day during the first 8 hours of training, 3 afterwards, 4 only for
  the truck and bus categories, 4-hour introductory phase for motorcycles;
- lessons already on the calendar before the day count as training done;
- cancelled and no-show lessons count for nothing;
- a lesson being moved does not count against its own new slot;
- the refusal names the regulation, at the API boundary too.
"""

from datetime import date, datetime, time, timedelta
from decimal import Decimal

import pytest
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.schools.models import CourseEnrollment, DrivingLesson, DrivingLessonStatus
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.schools.services.lesson_daily_limit import (
    format_hours_with_unit_pl,
    get_daily_practice_limit,
)
from apps.schools.services.lesson_mutations import (
    create_school_driving_lesson,
    record_backdated_school_driving_lesson,
    reschedule_school_driving_lesson,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_bookable_lesson_slot,
    create_membership,
    create_user,
    create_vehicle,
    create_weekly_availability,
    get_category,
)

pytestmark = pytest.mark.django_db

REGULATION = "§ 11"


# ---------------------------------------------------------------------------
# Pure rule
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("category_code", "hours_before", "expected_limit"),
    [
        ("B", Decimal("0.00"), Decimal("2.00")),
        ("B", Decimal("7.99"), Decimal("2.00")),
        ("B", Decimal("8.00"), Decimal("3.00")),
        ("B+E", Decimal("8.00"), Decimal("3.00")),
        ("T", Decimal("8.00"), Decimal("3.00")),
        ("A", Decimal("3.99"), Decimal("2.00")),
        ("A", Decimal("4.00"), Decimal("3.00")),
        ("AM", Decimal("4.00"), Decimal("3.00")),
        ("C", Decimal("7.99"), Decimal("2.00")),
        ("C", Decimal("8.00"), Decimal("4.00")),
        ("C+E", Decimal("8.00"), Decimal("4.00")),
        ("D1", Decimal("8.00"), Decimal("4.00")),
        ("D+E", Decimal("8.00"), Decimal("4.00")),
    ],
)
def test_daily_limit_follows_the_training_phase_and_category(
    category_code, hours_before, expected_limit
):
    assert get_daily_practice_limit(category_code, hours_before) == expected_limit


@pytest.mark.parametrize(
    ("value", "expected"),
    [
        (Decimal("0.00"), "0 godzin"),
        (Decimal("1.00"), "1 godzina"),
        (Decimal("1.50"), "1,5 godziny"),
        (Decimal("2.00"), "2 godziny"),
        (Decimal("4.00"), "4 godziny"),
        (Decimal("5.00"), "5 godzin"),
        (Decimal("12.00"), "12 godzin"),
        (Decimal("22.00"), "22 godziny"),
    ],
)
def test_hours_with_unit_follow_polish_declension(value, expected):
    assert format_hours_with_unit_pl(value) == expected


# ---------------------------------------------------------------------------
# Planning paths
# ---------------------------------------------------------------------------


def _next_monday_at_ten(days_ahead=2):
    """10:00 on the first Monday at least `days_ahead` days out, so that a
    series of consecutive days stays inside Monday-Friday availability."""
    target = timezone.localdate() + timedelta(days=days_ahead)
    while target.weekday() != 0:
        target += timedelta(days=1)
    return timezone.make_aware(datetime.combine(target, time(10, 0)))


def _create_lesson(enrollment, instructor, vehicle, starts_at, hours, *, status=None):
    return DrivingLesson.objects.create(
        enrollment=enrollment,
        school=enrollment.school,
        instructor=instructor,
        vehicle=vehicle,
        category=get_category(enrollment.category),
        status=status or DrivingLessonStatus.SCHEDULED,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(hours=hours),
        practice_units=Decimal(hours),
    )


def _fill_day(enrollment, instructor, vehicle, day_start, hours_each, count):
    """`count` back-to-back scheduled lessons of `hours_each` from `day_start`;
    returns the moment the last one ends."""
    starts_at = day_start
    for _ in range(count):
        _create_lesson(enrollment, instructor, vehicle, starts_at, hours_each)
        starts_at += timedelta(hours=hours_each)
    return starts_at


def _payload(enrollment, instructor, vehicle, starts_at, hours):
    return {
        "enrollmentUuid": str(enrollment.uuid),
        "instructorUuid": str(instructor.user.uuid),
        "vehicleUuid": str(vehicle.uuid),
        "category": enrollment.category,
        "startsAt": starts_at,
        "endsAt": starts_at + timedelta(hours=hours),
    }


def _refusal(exc_info):
    return str(exc_info.value.detail["startsAt"])


def _set_practice_done(enrollment, hours):
    enrollment.practice_done = Decimal(hours)
    enrollment.save(update_fields=["practice_done"])


def _past_weekday_at_ten(days_ago=3):
    target = timezone.localdate() - timedelta(days=days_ago)
    while target.weekday() >= 5:
        target -= timedelta(days=1)
    return timezone.make_aware(datetime.combine(target, time(10, 0)))


def _create_office_user(school):
    office_user = create_user("daily-limit-office@example.com")
    return office_user, create_membership(office_user, school, MANAGER_WORK_PERMISSIONS)


def test_fourth_hour_of_category_b_on_one_day_is_rejected_naming_the_regulation(
    staff_membership, enrollment, vehicle
):
    _set_practice_done(enrollment, 10)
    fourth_start = _fill_day(enrollment, staff_membership, vehicle, _next_monday_at_ten(), 1, 3)

    with pytest.raises(ValidationError) as exc_info:
        create_school_driving_lesson(
            membership=staff_membership,
            data=_payload(enrollment, staff_membership, vehicle, fourth_start, 1),
        )

    message = _refusal(exc_info)
    assert REGULATION in message
    assert message.startswith("Po pierwszych 8 godzinach szkolenia praktycznego")
    assert "najwyżej 3 godziny jazd dziennie" in message
    assert "Zaplanowane tego dnia: 3 godziny, razem z tą jazdą: 4 godziny." in message
    assert enrollment.driving_lessons.count() == 3


def test_third_hour_is_allowed_after_the_introductory_phase(staff_membership, enrollment, vehicle):
    _set_practice_done(enrollment, 10)
    third_start = _fill_day(enrollment, staff_membership, vehicle, _next_monday_at_ten(), 1, 2)

    lesson = create_school_driving_lesson(
        membership=staff_membership,
        data=_payload(enrollment, staff_membership, vehicle, third_start, 1),
    )

    assert lesson.status == DrivingLessonStatus.SCHEDULED
    assert enrollment.driving_lessons.count() == 3


def test_third_hour_is_rejected_during_the_introductory_phase(
    staff_membership, enrollment, vehicle
):
    _set_practice_done(enrollment, 0)
    third_start = _fill_day(enrollment, staff_membership, vehicle, _next_monday_at_ten(), 1, 2)

    with pytest.raises(ValidationError) as exc_info:
        create_school_driving_lesson(
            membership=staff_membership,
            data=_payload(enrollment, staff_membership, vehicle, third_start, 1),
        )

    message = _refusal(exc_info)
    assert message.startswith("Przez pierwsze 8 godzin szkolenia praktycznego")
    assert "najwyżej 2 godziny jazd dziennie" in message
    assert REGULATION in message


def test_lessons_booked_on_earlier_days_end_the_introductory_phase(
    staff_membership, enrollment, vehicle
):
    _set_practice_done(enrollment, 0)
    monday = _next_monday_at_ten()
    # Monday to Thursday, two hours each: the eight introductory hours are on
    # the calendar before Friday, so Friday may carry three.
    for offset in range(4):
        _create_lesson(enrollment, staff_membership, vehicle, monday + timedelta(days=offset), 2)
    friday = monday + timedelta(days=4)
    third_start = _fill_day(enrollment, staff_membership, vehicle, friday, 1, 2)

    lesson = create_school_driving_lesson(
        membership=staff_membership,
        data=_payload(enrollment, staff_membership, vehicle, third_start, 1),
    )

    assert lesson.status == DrivingLessonStatus.SCHEDULED


def test_cancelled_and_no_show_lessons_do_not_count_towards_the_day(
    staff_membership, enrollment, vehicle
):
    _set_practice_done(enrollment, 10)
    day_start = _next_monday_at_ten()
    _create_lesson(
        enrollment,
        staff_membership,
        vehicle,
        day_start,
        1,
        status=DrivingLessonStatus.CANCELLED,
    )
    _create_lesson(
        enrollment,
        staff_membership,
        vehicle,
        day_start + timedelta(hours=1),
        1,
        status=DrivingLessonStatus.NO_SHOW,
    )
    _create_lesson(enrollment, staff_membership, vehicle, day_start + timedelta(hours=2), 1)

    lesson = create_school_driving_lesson(
        membership=staff_membership,
        data=_payload(enrollment, staff_membership, vehicle, day_start + timedelta(hours=3), 2),
    )

    assert lesson.status == DrivingLessonStatus.SCHEDULED


def test_a_moved_lesson_does_not_count_against_its_own_new_slot(
    staff_membership, enrollment, vehicle
):
    _set_practice_done(enrollment, 10)
    day_start = _next_monday_at_ten()
    moved = _create_lesson(enrollment, staff_membership, vehicle, day_start, 2)
    _create_lesson(enrollment, staff_membership, vehicle, day_start + timedelta(hours=2), 1)
    new_start = day_start + timedelta(hours=3)

    replacement = reschedule_school_driving_lesson(
        membership=staff_membership,
        lesson_uuid=moved.uuid,
        data={"startsAt": new_start, "endsAt": new_start + timedelta(hours=2)},
        cancelled_by=staff_membership.user,
    )

    assert replacement.starts_at == new_start
    moved.refresh_from_db()
    assert moved.status == DrivingLessonStatus.CANCELLED


def test_heavy_category_allows_four_hours_a_day_after_the_introductory_phase(school, student_user):
    category = get_category("C")
    instructor_user = create_user("truck-instructor@example.com")
    instructor = create_membership(
        instructor_user,
        school,
        MANAGER_WORK_PERMISSIONS | INSTRUCTOR_WORK_PERMISSIONS,
        categories=["C"],
    )
    create_weekly_availability(school, instructor)
    vehicle = create_vehicle(school, category, brand="MAN", model="TGX")
    enrollment = CourseEnrollment.objects.create(
        user=student_user,
        school=school,
        category="C",
        course_label="Ciężarowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        practice_done=10,
        practice_required=30,
    )
    fourth_start = _fill_day(enrollment, instructor, vehicle, _next_monday_at_ten(), 1, 3)

    fourth = create_school_driving_lesson(
        membership=instructor,
        data=_payload(enrollment, instructor, vehicle, fourth_start, 1),
    )
    assert fourth.status == DrivingLessonStatus.SCHEDULED

    with pytest.raises(ValidationError) as exc_info:
        create_school_driving_lesson(
            membership=instructor,
            data=_payload(enrollment, instructor, vehicle, fourth_start + timedelta(hours=1), 1),
        )
    assert "najwyżej 4 godziny jazd dziennie" in _refusal(exc_info)


def test_api_refuses_the_fourth_hour_with_the_regulation_in_the_response(
    school, staff_membership, enrollment, vehicle
):
    _set_practice_done(enrollment, 10)
    fourth_start = _fill_day(enrollment, staff_membership, vehicle, _next_monday_at_ten(), 1, 3)
    office_user, _office = _create_office_user(school)

    response = authenticated_client(office_user).post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {
            **_payload(enrollment, staff_membership, vehicle, fourth_start, 1),
            "startsAt": fourth_start.isoformat(),
            "endsAt": (fourth_start + timedelta(hours=1)).isoformat(),
        },
        format="json",
    )

    assert response.status_code == 400
    assert REGULATION in response.data["startsAt"]
    assert enrollment.driving_lessons.count() == 3


def test_backdated_entry_is_refused_over_the_daily_limit(
    school, staff_membership, enrollment, vehicle
):
    # 13 hours on the counter: 10 before the backdated day and the 3 driven on it.
    _set_practice_done(enrollment, 13)
    day_start = _past_weekday_at_ten()
    for offset in range(3):
        _create_lesson(
            enrollment,
            staff_membership,
            vehicle,
            day_start + timedelta(hours=offset),
            1,
            status=DrivingLessonStatus.COMPLETED,
        )
    office_user, office = _create_office_user(school)

    with pytest.raises(ValidationError) as exc_info:
        record_backdated_school_driving_lesson(
            membership=office,
            data=_payload(enrollment, staff_membership, vehicle, day_start + timedelta(hours=3), 1),
            recorded_by=office_user,
        )

    message = _refusal(exc_info)
    assert REGULATION in message
    assert "najwyżej 3 godziny jazd dziennie" in message
    assert enrollment.driving_lessons.count() == 3


def test_student_self_booking_is_refused_over_the_daily_limit(
    school, student_user, staff_membership, enrollment, vehicle
):
    _set_practice_done(enrollment, 10)
    enrollment.assigned_instructor = staff_membership
    enrollment.instructor_name = "Marek Instruktor"
    enrollment.save(update_fields=["assigned_instructor", "instructor_name"])
    day_start = _next_monday_at_ten()
    _fill_day(enrollment, staff_membership, vehicle, day_start, 1, 3)
    slot = create_bookable_lesson_slot(
        school,
        staff_membership,
        date_value=day_start.date(),
        start=time(13, 0),
        end=time(14, 0),
    )

    response = authenticated_client(student_user).post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/",
        {"bookableSlotUuid": str(slot.uuid)},
        format="json",
    )

    assert response.status_code == 400
    assert REGULATION in response.data["startsAt"]
    assert enrollment.driving_lessons.count() == 3


def test_backdated_entry_reads_the_phase_as_of_that_day(
    school, staff_membership, enrollment, vehicle
):
    # Today the learner has 12 hours: 1 before the backdated day, 2 driven on
    # it and 9 on a later day. As of the backdated day the learner was still in
    # the introductory phase, so a third hour on that day is refused even though
    # the counter read today would allow three.
    _set_practice_done(enrollment, 12)
    day_start = _past_weekday_at_ten(days_ago=7)
    for offset in range(2):
        _create_lesson(
            enrollment,
            staff_membership,
            vehicle,
            day_start + timedelta(hours=offset),
            1,
            status=DrivingLessonStatus.COMPLETED,
        )
    _create_lesson(
        enrollment,
        staff_membership,
        vehicle,
        _past_weekday_at_ten(days_ago=3) - timedelta(hours=2),
        9,
        status=DrivingLessonStatus.COMPLETED,
    )
    office_user, office = _create_office_user(school)

    with pytest.raises(ValidationError) as exc_info:
        record_backdated_school_driving_lesson(
            membership=office,
            data=_payload(enrollment, staff_membership, vehicle, day_start + timedelta(hours=2), 1),
            recorded_by=office_user,
        )

    message = _refusal(exc_info)
    assert message.startswith("Przez pierwsze 8 godzin szkolenia praktycznego")
    assert "najwyżej 2 godziny jazd dziennie" in message
