from datetime import datetime, timedelta

from django.utils import timezone

from ..models import (
    DrivingLesson,
    InstructorAvailabilitySlot,
    InstructorBookableLessonSlot,
)
from ..presenters.users import get_user_display_name
from ..presenters.vehicles import get_vehicle_display_name
from ..selectors.lessons import lesson_awaits_settlement
from ..selectors.staff import get_school_teaching_instructors
from .availability_conflicts import OUT_OF_REACH_STUDENT_NAME, lessons_named_to
from .availability_segments import build_resolved_availability_segments
from .lesson_statuses import ACTIVE_LESSON_PROPOSAL_STATUSES, lesson_status_display
from .lessons import can_complete_driving_lesson
from .teaching_instructors import can_manage_instructor_slots


def local_datetime(day, value):
    return timezone.make_aware(
        datetime.combine(day, value),
        timezone.get_current_timezone(),
    )


def _format_local_datetime(value):
    return timezone.localtime(value).isoformat()


def _format_user(user):
    if user is None:
        return "Nieprzypisany"
    return get_user_display_name(user)


def _format_instructor(instructor):
    if instructor is None:
        return "Szkoła"
    return _format_user(instructor.user)


def build_calendar_event(
    *,
    event_type,
    title,
    starts_at,
    ends_at,
    tone,
    subtitle="",
    uuid="",
    instructor=None,
    status="",
    status_label="",
    note="",
    is_blocking=False,
    source="",
):
    local_start = timezone.localtime(starts_at)
    local_end = timezone.localtime(ends_at)
    return {
        "type": event_type,
        "uuid": uuid,
        "date": local_start.date().isoformat(),
        "startsAt": _format_local_datetime(starts_at),
        "endsAt": _format_local_datetime(ends_at),
        "startTime": local_start.strftime("%H:%M"),
        "endTime": local_end.strftime("%H:%M"),
        "durationMinutes": int(ends_at.timestamp() - starts_at.timestamp()) // 60,  # not wall-clock
        "title": title,
        "subtitle": subtitle,
        "status": status,
        "statusLabel": status_label,
        "tone": tone,
        "note": note,
        "isBlocking": is_blocking,
        "source": source,
        "instructorUuid": str(instructor.user.uuid) if instructor else None,
        "instructorName": _format_instructor(instructor) if instructor else "Szkoła",
    }


def _lesson_student_name(lesson):
    student = lesson.get_student()
    return _format_user(student)


def _lesson_source_label(lesson):
    if lesson.enrollment_id:
        return lesson.enrollment.course_label or f"Kurs kat. {lesson.category.code}"
    if lesson.driving_hour_balance_id:
        return lesson.driving_hour_balance.service.name
    return "Jazda"


def _build_lesson_event(lesson, membership, *, named=True):
    vehicle_name = (
        get_vehicle_display_name(lesson.vehicle) if lesson.vehicle_id else "Pojazd nieprzypisany"
    )
    # A lesson outside the reader's scope stays a busy block, with no learner, pickup or course.
    if named:
        student_name = _lesson_student_name(lesson)
        subtitle = f"{_lesson_source_label(lesson)} · {vehicle_name}"
        note = lesson.start_location or lesson.cancellation_reason
    else:
        student_name = OUT_OF_REACH_STUDENT_NAME
        subtitle = vehicle_name
        note = ""
    status = lesson.status
    display_status, status_label, tone = lesson_status_display(lesson)
    return {
        **build_calendar_event(
            event_type="lesson",
            uuid=str(lesson.uuid),
            title=student_name,
            subtitle=subtitle,
            starts_at=lesson.starts_at,
            ends_at=lesson.ends_at,
            instructor=lesson.instructor,
            status=display_status,
            status_label=status_label,
            tone=tone,
            note=note,
            is_blocking=status in ACTIVE_LESSON_PROPOSAL_STATUSES,
            source="lesson",
        ),
        "studentName": student_name,
        "vehicleName": vehicle_name,
        # The same rule as the lessons list's `canComplete`, offered only once the lesson is due.
        "canComplete": named
        and lesson_awaits_settlement(lesson)
        and can_complete_driving_lesson(membership, lesson),
        "category": lesson.category.code,
        "courseEnrollmentUuid": (
            str(lesson.enrollment.uuid) if named and lesson.enrollment_id else None
        ),
        "drivingHourBalanceUuid": (
            str(lesson.driving_hour_balance.uuid)
            if named and lesson.driving_hour_balance_id
            else None
        ),
    }


def _build_bookable_slot_event(slot):
    starts_at = local_datetime(slot.date, slot.starts_at)
    ends_at = local_datetime(slot.date, slot.ends_at)
    status = "active" if slot.is_active else "hidden"
    status_label = "Dostępny dla kursantów" if slot.is_active else "Ukryty"
    return build_calendar_event(
        event_type="bookable_slot",
        uuid=str(slot.uuid),
        title="Wolny termin do rezerwacji",
        subtitle="Kursant może wybrać dokładnie ten przedział czasu.",
        starts_at=starts_at,
        ends_at=ends_at,
        instructor=slot.instructor,
        status=status,
        status_label=status_label,
        tone="success" if slot.is_active else "muted",
        note=slot.note,
        is_blocking=False,
        source="bookable_slot",
    )


def _availability_title(slot):
    if slot.instructor_id and slot.is_available:
        return "Grafik instruktora"
    if slot.instructor_id:
        return "Niedostępność instruktora"
    if slot.is_available:
        return "Dodatkowa dostępność szkoły"
    return "Szkoła niedostępna"


def _availability_tone(slot):
    if not slot.is_available:
        return "destructive"
    if slot.instructor_id:
        return "secondary"
    return "success"


def _availability_status(slot):
    if slot.date is not None and slot.is_available:
        return "extra_available"
    if slot.date is not None:
        return "unavailable"
    if slot.is_available:
        return "weekly_available"
    return "weekly_unavailable"


def _availability_status_label(slot):
    if slot.date is not None and slot.is_available:
        return "Dodatkowa dostępność"
    if slot.date is not None:
        return "Niedostępność lub urlop"
    if slot.is_available:
        return "Stały grafik"
    return "Stała niedostępność"


def _build_availability_segment_event(segment):
    # `segment.slot` is the record precedence picked, while the boundaries come
    # from the resolved segment, which a partial override can make narrower.
    slot = segment.slot
    starts_at = local_datetime(segment.day, segment.starts_at)
    ends_at = local_datetime(segment.day, segment.ends_at)
    return build_calendar_event(
        event_type="availability_segment",
        uuid=str(slot.uuid),
        title=_availability_title(slot),
        subtitle=(
            "Wyjątek dla tego dnia" if slot.date is not None else "Powtarzalny grafik tygodnia"
        ),
        starts_at=starts_at,
        ends_at=ends_at,
        instructor=slot.instructor,
        status=_availability_status(slot),
        status_label=_availability_status_label(slot),
        tone=_availability_tone(slot),
        note=slot.note,
        is_blocking=not slot.is_available,
        source="availability_exception" if slot.date else "weekly_availability",
    )


def _selected_instructor_ids(instructors):
    return [instructor.id for instructor in instructors]


def _build_instructor_payload(instructor, current_membership):
    return {
        "uuid": str(instructor.user.uuid),
        "name": get_user_display_name(instructor.user),
        "email": instructor.user.email,
        "categories": instructor.categories,
        "isCurrentUser": instructor.id == current_membership.id,
        "canManageSlots": can_manage_instructor_slots(current_membership, instructor),
        "preferredLessonDurationMinutes": instructor.preferred_lesson_duration_minutes,
    }


def get_calendar_teaching_instructors(school, instructor_uuid=None):
    instructors = list(get_school_teaching_instructors(school))
    if instructor_uuid:
        return [
            instructor
            for instructor in instructors
            if str(instructor.user.uuid) == str(instructor_uuid)
        ]
    return instructors


def resolve_default_calendar_instructor(membership, instructors):
    """Pick the instructor whose events load when none is explicitly selected.

    One default keeps the first load scoped to one instructor rather than the whole week's team.
    """
    for instructor in instructors:
        if instructor.id == membership.id:
            return instructor
    return instructors[0] if instructors else None


def build_school_calendar_range(
    school, membership, date_from, date_to, instructors, *, event_instructors=None
):
    # `instructors` populates the picker payload, while `event_instructors` scopes
    # which instructors' events are loaded. Keeping them separate lets managers
    # see the full roster without fetching the whole school's week of events.
    if event_instructors is None:
        event_instructors = instructors
    instructor_ids = _selected_instructor_ids(event_instructors)
    start_bound = local_datetime(date_from, datetime.min.time())
    end_bound = local_datetime(date_to + timedelta(days=1), datetime.min.time())

    events = []

    # Precedence applies within one owner's schedule, so the school's slots and
    # each instructor's are segmented separately and never mixed.
    school_level_slots = [
        slot
        for slot in InstructorAvailabilitySlot.objects.filter(
            school=school,
            instructor__isnull=True,
        ).select_related("instructor", "instructor__user")
        # Weekly school opening hours are a soft signal, not a calendar layer.
        if not (slot.date is None and slot.is_available)
    ]
    events.extend(
        _build_availability_segment_event(segment)
        for segment in build_resolved_availability_segments(school_level_slots, date_from, date_to)
    )

    for instructor_id in instructor_ids:
        instructor_slots = InstructorAvailabilitySlot.objects.filter(
            school=school,
            instructor_id=instructor_id,
        ).select_related("instructor", "instructor__user")
        events.extend(
            _build_availability_segment_event(segment)
            for segment in build_resolved_availability_segments(
                instructor_slots, date_from, date_to
            )
        )

    if instructor_ids:
        bookable_slots = (
            InstructorBookableLessonSlot.objects.filter(
                school=school,
                instructor_id__in=instructor_ids,
                date__gte=date_from,
                date__lte=date_to,
                is_active=True,
            )
            .select_related("instructor", "instructor__user")
            .order_by("date", "starts_at", "id")
        )
        events.extend(_build_bookable_slot_event(slot) for slot in bookable_slots)

    lessons = (
        DrivingLesson.objects.filter(
            school=school,
            starts_at__lt=end_bound,
            ends_at__gt=start_bound,
        )
        .select_related(
            "category",
            "enrollment",
            "enrollment__user",
            "driving_hour_balance",
            "driving_hour_balance__user",
            "driving_hour_balance__service",
            "instructor",
            "instructor__user",
            "vehicle",
        )
        .order_by("starts_at", "id")
    )
    # Always filter, never skip: an empty list is a real case, and skipping it
    # used to mean every lesson in the school, the opposite of an empty roster.
    lessons = list(lessons.filter(instructor_id__in=instructor_ids))
    named = lessons_named_to(lessons, membership)
    events.extend(
        _build_lesson_event(lesson, membership, named=lesson.pk in named) for lesson in lessons
    )

    events.sort(key=lambda item: (item["startsAt"], item["type"], item["uuid"]))
    return {
        "schoolUuid": str(school.uuid),
        "schoolName": school.name,
        "dateFrom": date_from.isoformat(),
        "dateTo": date_to.isoformat(),
        "timezone": timezone.get_current_timezone_name(),
        "instructors": [
            _build_instructor_payload(instructor, membership) for instructor in instructors
        ],
        "events": events,
        "legend": [
            {
                "type": "lesson",
                "label": "Jazdy i propozycje terminów",
            },
            {
                "type": "bookable_slot",
                "label": "Wolne terminy do rezerwacji",
            },
            {
                "type": "availability_segment",
                "label": "Dostępność i niedostępność",
            },
        ],
    }
