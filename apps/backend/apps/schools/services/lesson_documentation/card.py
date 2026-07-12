"""Read model for the aggregated per-enrollment lesson documentation card.

SCH-DOC-001 slice 1/3: aggregation only. ``isComplete``/``issues`` here are a
naive, obvious-gaps-only projection (missing signature/topic/kilometers) and
are NOT the authoritative completeness validator - that is DOC-002.
"""

from decimal import Decimal

from django.shortcuts import get_object_or_404

from ...models import CourseEnrollment
from ...presenters.users import get_user_display_name
from ...selectors.lesson_documentation import enrollment_official_entries


def _entry_issue_codes(entry):
    codes = []
    if not entry.instructor_signed_at:
        codes.append("MISSING_INSTRUCTOR_SIGNATURE")
    if not entry.student_signed_at:
        codes.append("MISSING_STUDENT_SIGNATURE")
    if not entry.official_topic:
        codes.append("MISSING_TOPIC")
    if entry.kilometers is None:
        codes.append("MISSING_KILOMETERS")
    return codes


def build_enrollment_documentation_card_payload(*, membership, enrollment_uuid):
    enrollment = get_object_or_404(
        CourseEnrollment.objects.select_related("user").filter(school=membership.school),
        uuid=enrollment_uuid,
    )
    entries = list(enrollment_official_entries(enrollment=enrollment))

    total_duration_minutes = sum(entry.duration_minutes for entry in entries)
    total_practice_units = sum(
        (entry.practice_units for entry in entries), Decimal("0")
    )
    kilometers_present = [entry.kilometers for entry in entries if entry.kilometers is not None]
    total_kilometers = sum(kilometers_present, Decimal("0")) if kilometers_present else None

    issues = sorted({code for entry in entries for code in _entry_issue_codes(entry)})

    school = membership.school
    return {
        "school": {
            "uuid": school.uuid,
            "name": school.name,
            "city": school.city,
            "street": school.street,
            "postalCode": school.postal_code,
            "registryNumber": school.registry_number,
            "registryAuthority": school.registry_authority,
        },
        "course": {
            "enrollmentUuid": enrollment.uuid,
            "courseLabel": enrollment.course_label,
            "category": enrollment.category,
            "studentName": get_user_display_name(enrollment.user),
            "startedAt": enrollment.started_at,
            "practiceDone": enrollment.practice_done,
            "practiceRequired": enrollment.practice_required,
        },
        "items": entries,
        "totals": {
            "entryCount": len(entries),
            "totalDurationMinutes": total_duration_minutes,
            "totalPracticeUnits": total_practice_units,
            "totalKilometers": total_kilometers,
        },
        "isComplete": bool(entries) and not issues,
        "issues": issues,
    }
