from datetime import datetime, timedelta

from django.utils import timezone

from apps.common.db_scope import set_current_school, set_current_user

from ..models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from ..selectors.theory import get_enrollment_theory_sessions
from .calendar import _build_base_event, _local_datetime, build_school_calendar_range
from .lessons import get_bookable_course_practice_units
from .student_calendar import (
    _build_student_bookable_slot_events,
    _build_student_lesson_events,
)
from .student_lesson_booking import get_course_category

ROLE_STUDENT = "Kursant"
ROLE_INSTRUCTOR = "Instruktor"

# Canonical type -> (label, default_hidden). Order here is the legend order.
USER_CALENDAR_LEGEND = (
    ("student_lesson", "Twoje jazdy (kursant)", False),
    ("instructor_lesson", "Jazdy, które prowadzisz", False),
    ("student_theory_session", "Twoje zajęcia teoretyczne", False),
    ("availability_segment", "Dostępność i niedostępność", False),
    ("student_bookable_slot", "Wolne terminy do rezerwacji", True),
    ("instructor_bookable_slot", "Twoje sloty do rezerwacji", True),
)
_STUDENT_TYPE_REMAP = {
    "lesson": "student_lesson",
    "bookable_slot": "student_bookable_slot",
}
_INSTRUCTOR_TYPE_REMAP = {
    "lesson": "instructor_lesson",
    "bookable_slot": "instructor_bookable_slot",
}

# Lessons the school calendar still returns but that no longer occupy the
# instructor's plan; hidden to match the student side's status filter.
_HIDDEN_INSTRUCTOR_LESSON_STATUSES = {"cancelled", "expired"}


def _stamp_event(
    event,
    *,
    source_type,
    school,
    role_label,
    source_label,
    manageable,
    source_context_kind,
    source_context_uuid,
):
    event["type"] = source_type
    event["schoolUuid"] = str(school.uuid)
    event["schoolName"] = school.name
    event["roleLabel"] = role_label
    event["sourceLabel"] = source_label
    event["manageable"] = manageable
    event["sourceContextKind"] = source_context_kind
    event["sourceContextUuid"] = source_context_uuid
    return event


def _theory_session_status(session):
    """(status, label, tone) for a class the learner may not have marked
    attendance for yet: attendance is only ever recorded once the class has
    been held (`set_session_attendance`), so a future class has no register
    row to read a status from."""
    if session.ends_at < timezone.now():
        return "completed", "Zajęcia się odbyły", "muted"
    return "scheduled", "Zaplanowane zajęcia", "info"


def _build_student_theory_session_events(enrollment, start_bound, end_bound):
    sessions = get_enrollment_theory_sessions(enrollment).filter(
        starts_at__lt=end_bound,
        ends_at__gt=start_bound,
    )
    events = []
    for session in sessions:
        status, status_label, tone = _theory_session_status(session)
        events.append(
            _build_base_event(
                event_type="student_theory_session",
                uuid=str(session.uuid),
                title="Zajęcia teoretyczne",
                subtitle=f"{session.topic} · {session.location}",
                starts_at=session.starts_at,
                ends_at=session.ends_at,
                instructor=session.instructor,
                status=status,
                status_label=status_label,
                tone=tone,
                is_blocking=False,
                source="theory_session",
            )
        )
    return events


def _build_student_source_events(enrollment, date_from, date_to):
    start_bound = _local_datetime(date_from, datetime.min.time())
    end_bound = _local_datetime(date_to + timedelta(days=1), datetime.min.time())
    events = _build_student_lesson_events(enrollment, start_bound, end_bound)
    events.extend(_build_student_theory_session_events(enrollment, start_bound, end_bound))
    # Bookable slots need an assigned, active instructor; skip when missing so a
    # learner's own lessons still show even before the school assigns one.
    if (
        enrollment.assigned_instructor_id
        and enrollment.assigned_instructor.status == SchoolStaffMembershipStatus.ACTIVE
    ):
        events.extend(
            _build_student_bookable_slot_events(
                school=enrollment.school,
                instructor=enrollment.assigned_instructor,
                category=get_course_category(enrollment),
                student_user=enrollment.user,
                date_from=date_from,
                date_to=date_to,
                bookable_practice_units=get_bookable_course_practice_units(enrollment),
            )
        )
    source_label = enrollment.course_label or f"Kurs kat. {enrollment.category}"
    for event in events:
        _stamp_event(
            event,
            source_type=_STUDENT_TYPE_REMAP.get(event["type"], event["type"]),
            school=enrollment.school,
            role_label=ROLE_STUDENT,
            source_label=source_label,
            manageable=False,
            source_context_kind="course",
            source_context_uuid=str(enrollment.uuid),
        )
    return events


def _build_instructor_source_events(membership, date_from, date_to):
    payload = build_school_calendar_range(
        membership.school,
        membership,
        date_from,
        date_to,
        [membership],
        event_instructors=[membership],
    )
    events = [
        event
        for event in payload["events"]
        if not (event["type"] == "lesson" and event["status"] in _HIDDEN_INSTRUCTOR_LESSON_STATUSES)
    ]
    for event in events:
        _stamp_event(
            event,
            source_type=_INSTRUCTOR_TYPE_REMAP.get(event["type"], event["type"]),
            school=membership.school,
            role_label=ROLE_INSTRUCTOR,
            source_label="Grafik szkoły",
            manageable=True,
            source_context_kind="school",
            source_context_uuid=str(membership.school.uuid),
        )
    return events


def _build_legend(events):
    present = {event["type"] for event in events}
    return [
        {"type": row[0], "label": row[1], "defaultHidden": row[2]}
        for row in USER_CALENDAR_LEGEND
        if row[0] in present
    ]


def build_user_calendar_range(*, user, date_from, date_to):
    """Aggregate the signed-in user's own calendar events across all roles.

    Learner lessons/slots come from every active enrollment; teaching events
    come from every active membership that may teach lessons. Each event is
    re-typed per role and stamped with its school, role and deep-link source so
    one timeline can mix the user's roles without mixing other people's events.
    """
    events = []

    # Both halves below read tables the floor scopes, keyed on the caller, and
    # nothing upstream has said who that is (L26-SEC-09).
    set_current_user(user.pk)

    enrollments = (
        CourseEnrollment.objects.filter(user=user, status=CourseEnrollmentStatus.ACTIVE)
        .select_related("school", "assigned_instructor", "assigned_instructor__user")
        .order_by("id")
    )
    for enrollment in enrollments:
        events.extend(_build_student_source_events(enrollment, date_from, date_to))

    memberships = (
        SchoolStaffMembership.objects.filter(
            user=user,
            status=SchoolStaffMembershipStatus.ACTIVE,
        )
        .select_related("school")
        .order_by("id")
    )
    for membership in memberships:
        if not membership.permissions.get("canTeachLessons"):
            continue
        # These lessons hang off other people's enrollments, so the floor has to
        # hear this school named before it will show them. Declared inside the
        # loop because the setting holds one school and an instructor can teach
        # at several: this is the one read in the product that needs the school
        # scope to move (L26-SEC-09).
        set_current_school(membership.school_id)
        events.extend(_build_instructor_source_events(membership, date_from, date_to))

    # Leaving the last school named would widen every query after this loop.
    set_current_school(None)

    # Defensive dedupe by (uuid, role, start) before sorting. `startsAt` is part
    # of the key because one availability record can now resolve into several
    # distinct segments sharing its uuid (QA-001: a weekly schedule partially
    # overridden by a date exception splits into more than one range) - an
    # uuid-only key would keep just the first fragment and silently drop the
    # rest.
    seen = set()
    deduped = []
    for event in events:
        key = (event["uuid"], event["roleLabel"], event["startsAt"])
        if key in seen:
            continue
        seen.add(key)
        deduped.append(event)
    deduped.sort(key=lambda item: (item["startsAt"], item["type"], item["uuid"]))

    return {
        "dateFrom": date_from,
        "dateTo": date_to,
        "timezone": timezone.get_current_timezone_name(),
        "events": deduped,
        "legend": _build_legend(deduped),
    }
