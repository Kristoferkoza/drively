from datetime import datetime, timedelta

from django.utils import timezone

from apps.common.db_scope import set_current_user

from ..models import DrivingLesson, DrivingLessonStatus
from ..presenters.users import get_user_display_name
from ..presenters.vehicles import get_vehicle_display_name
from ..selectors.lessons import lesson_awaits_settlement
from .calendar import (
    CALENDAR_LESSON_STATUS_LABELS,
    CALENDAR_LESSON_STATUS_TONES,
    _build_base_event,
    _local_datetime,
)
from .lesson_practice_units import MINUTES_PER_PRACTICE_UNIT, get_bookable_course_practice_units
from .lesson_statuses import ACTIVE_LESSON_PROPOSAL_STATUSES
from .lessons import expire_unconfirmed_lesson_proposals
from .student_bookable_slots import (
    iter_student_bookable_slots_for_date,
    resolve_student_bookable_slot_context,
)
from .student_lesson_booking import (
    get_course_assigned_instructor_or_none,
    get_course_category,
    get_user_active_course_or_404,
)
from .student_lesson_changes import describe_student_lesson_changes

# Lessons the learner should see on the calendar. Cancelled and expired lessons
# released their slot, so they are intentionally hidden to keep the booking view
# focused on what still occupies the learner's plan.
STUDENT_CALENDAR_LESSON_STATUSES = (
    DrivingLessonStatus.SCHEDULED,
    DrivingLessonStatus.PROPOSED,
    DrivingLessonStatus.COMPLETED,
    DrivingLessonStatus.NO_SHOW,
)

# A confirmed lesson whose time passed without the school closing it is no
# longer "scheduled and confirmed": that label describes a future the calendar
# no longer has, so the learner gets a state of their own here.
STUDENT_LESSON_AWAITING_SCHOOL_CONFIRMATION_STATUS = "awaiting_school_confirmation"
STUDENT_LESSON_AWAITING_SCHOOL_CONFIRMATION_LABEL = "Czeka na wpis"
STUDENT_LESSON_AWAITING_SCHOOL_CONFIRMATION_TONE = "warning"


def _vehicle_label(vehicle):
    return get_vehicle_display_name(vehicle)


def _student_lesson_status(lesson):
    """Resolves the (status, label, tone) triple the learner's calendar shows.

    A scheduled lesson whose end has passed awaits the record of whether it happened rather than being a future appointment, so only it leaves the shared mapping.
    """
    if lesson_awaits_settlement(lesson):
        return (
            STUDENT_LESSON_AWAITING_SCHOOL_CONFIRMATION_STATUS,
            STUDENT_LESSON_AWAITING_SCHOOL_CONFIRMATION_LABEL,
            STUDENT_LESSON_AWAITING_SCHOOL_CONFIRMATION_TONE,
        )
    return (
        lesson.status.lower(),
        CALENDAR_LESSON_STATUS_LABELS.get(lesson.status, lesson.get_status_display()),
        CALENDAR_LESSON_STATUS_TONES.get(lesson.status, "muted"),
    )


def _build_student_lesson_event(lesson):
    vehicle_name = _vehicle_label(lesson.vehicle) if lesson.vehicle_id else "Pojazd nieprzypisany"
    instructor_name = (
        get_user_display_name(lesson.instructor.user)
        if lesson.instructor_id
        else "Instruktor nieprzypisany"
    )
    status = lesson.status
    display_status, status_label, tone = _student_lesson_status(lesson)
    return {
        **_build_base_event(
            event_type="lesson",
            uuid=str(lesson.uuid),
            title="Twoja jazda",
            subtitle=f"{instructor_name} · {vehicle_name}",
            starts_at=lesson.starts_at,
            ends_at=lesson.ends_at,
            instructor=lesson.instructor,
            status=display_status,
            status_label=status_label,
            tone=tone,
            note=lesson.start_location,
            is_blocking=status in ACTIVE_LESSON_PROPOSAL_STATUSES,
            source="lesson",
        ),
        "vehicleName": vehicle_name,
        "category": lesson.category.code,
        "isOwnLesson": True,
        "proposalActionable": status == DrivingLessonStatus.PROPOSED,
        **describe_student_lesson_changes(lesson),
    }


def _build_student_bookable_slot_event(
    bookable_slot,
    start_minutes,
    end_minutes,
    vehicle,
    *,
    bookable_practice_units,
):
    starts_at = _local_datetime(bookable_slot.date, bookable_slot.starts_at)
    ends_at = _local_datetime(bookable_slot.date, bookable_slot.ends_at)
    duration_minutes = end_minutes - start_minutes
    required_units = duration_minutes / MINUTES_PER_PRACTICE_UNIT
    can_reserve = required_units <= float(bookable_practice_units)
    vehicle_name = _vehicle_label(vehicle)
    return {
        **_build_base_event(
            event_type="bookable_slot",
            uuid=str(bookable_slot.uuid),
            title="Wolny termin",
            subtitle=vehicle_name,
            starts_at=starts_at,
            ends_at=ends_at,
            instructor=bookable_slot.instructor,
            status="bookable" if can_reserve else "over_capacity",
            status_label=(
                "Możesz zarezerwować" if can_reserve else "Brak godzin praktyki na ten termin"
            ),
            tone="success" if can_reserve else "muted",
            note=bookable_slot.note,
            is_blocking=False,
            source="bookable_slot",
        ),
        "bookableSlotUuid": str(bookable_slot.uuid),
        "vehicleUuid": str(vehicle.uuid),
        "vehicleName": vehicle_name,
        "durationMinutes": duration_minutes,
        "canReserve": can_reserve,
    }


def _build_student_lesson_events(enrollment, start_bound, end_bound):
    lessons = (
        DrivingLesson.objects.filter(
            enrollment=enrollment,
            status__in=STUDENT_CALENDAR_LESSON_STATUSES,
            starts_at__lt=end_bound,
            ends_at__gt=start_bound,
        )
        .select_related("category", "instructor", "instructor__user", "vehicle")
        .order_by("starts_at", "id")
    )
    return [_build_student_lesson_event(lesson) for lesson in lessons]


def _build_student_bookable_slot_events(
    *,
    school,
    instructor,
    category,
    student_user,
    date_from,
    date_to,
    bookable_practice_units,
):
    context = resolve_student_bookable_slot_context(
        school=school,
        instructor=instructor,
        category=category,
        student_user=student_user,
        date_from=date_from,
        date_to=date_to,
    )
    now = timezone.now()
    events = []
    current = date_from
    while current <= date_to:
        for bookable_slot, start, end, vehicle in iter_student_bookable_slots_for_date(
            context,
            current,
            now=now,
        ):
            events.append(
                _build_student_bookable_slot_event(
                    bookable_slot,
                    start,
                    end,
                    vehicle,
                    bookable_practice_units=bookable_practice_units,
                )
            )
        current += timedelta(days=1)
    return events


def build_student_course_calendar_range(*, student_user, course_uuid, query):
    """Builds the learner-facing calendar read model for one active course.

    Lessons show whether or not the course has an assigned instructor, because each carries its own; bookable slots come only from that instructor's availability, so without one that half stays empty.
    """
    set_current_user(student_user.pk)
    expire_unconfirmed_lesson_proposals()

    enrollment = get_user_active_course_or_404(student_user, course_uuid)
    instructor = get_course_assigned_instructor_or_none(enrollment)

    date_from = query["dateFrom"]
    date_to = query["dateTo"]
    start_bound = _local_datetime(date_from, datetime.min.time())
    end_bound = _local_datetime(date_to + timedelta(days=1), datetime.min.time())
    bookable_practice_units = get_bookable_course_practice_units(enrollment)

    events = _build_student_lesson_events(enrollment, start_bound, end_bound)
    if instructor is not None:
        category = get_course_category(enrollment)
        events.extend(
            _build_student_bookable_slot_events(
                school=enrollment.school,
                instructor=instructor,
                category=category,
                student_user=student_user,
                date_from=date_from,
                date_to=date_to,
                bookable_practice_units=bookable_practice_units,
            )
        )
    events.sort(key=lambda item: (item["startsAt"], item["type"], item["uuid"]))

    return {
        "courseUuid": enrollment.uuid,
        "instructorUuid": instructor.user.uuid if instructor else None,
        "instructorName": get_user_display_name(instructor.user) if instructor else None,
        "category": enrollment.category,
        "dateFrom": date_from,
        "dateTo": date_to,
        "timezone": timezone.get_current_timezone_name(),
        "bookablePracticeUnits": float(bookable_practice_units),
        "cancellationPolicyHours": enrollment.school.cancellation_policy_hours,
        "events": events,
        "legend": [
            {"type": "lesson", "label": "Twoje jazdy"},
            {"type": "bookable_slot", "label": "Wolne terminy do rezerwacji"},
        ],
    }
