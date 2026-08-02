"""The per-course theory schedule document (L26-TEO-03).

Art. 27 ust. 1 pkt 2a ustawy o kierujących pojazdami: the school manager keeps,
for each course, a schedule of the theory classes carrying their dates, the
place they are held and the start and end hours of each class.

The schedule is derived from the attendance record rather than from a separate
plan: a class a student was marked at (present or not) is a class of their
course. That keeps one source of truth — a plan that nobody attends and an
attendance list that nobody planned are exactly the two documents an inspection
finds contradicting each other.

Attendance share is reported, not judged: the statutory 80% gate lives with the
certificate (L26-DOC-07), and this document only says what happened.
"""

from decimal import Decimal

from ..models import TheoryAttendanceStatus
from ..presenters.users import get_user_display_name
from .document_templates import (
    THEORY_SCHEDULE,
    assert_required_fields,
    describe_template,
    get_template,
)


def build_theory_schedule(enrollment, *, attendance) -> dict:
    entries = []
    present_count = 0
    total_minutes = 0

    for record in attendance:
        session = record.session
        minutes = int((session.ends_at - session.starts_at).total_seconds() // 60)
        total_minutes += minutes
        if record.status == TheoryAttendanceStatus.PRESENT:
            present_count += 1
        entries.append(
            {
                "sessionUuid": session.uuid,
                "topic": session.topic,
                "location": session.location,
                "startsAt": session.starts_at,
                "endsAt": session.ends_at,
                "durationMinutes": minutes,
                "status": record.status,
            }
        )

    entries.sort(key=lambda entry: entry["startsAt"])
    total_count = len(entries)
    attendance_percent = (
        int(Decimal(present_count) / Decimal(total_count) * 100) if total_count else 0
    )

    student = enrollment.user
    template = get_template(THEORY_SCHEDULE)
    payload = {
        "studentName": get_user_display_name(student),
        "category": enrollment.category,
        "courseLabel": enrollment.course_label,
        "schoolName": enrollment.school.name,
        "startedAt": enrollment.started_at,
        "template": describe_template(template),
        "templateVersion": template.version_label,
        "entries": entries,
        "summary": {
            "totalCount": total_count,
            "presentCount": present_count,
            "attendancePercent": attendance_percent,
            "totalMinutes": total_minutes,
        },
    }

    assert_required_fields(template, payload)
    return payload
