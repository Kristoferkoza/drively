"""Read model for the aggregated per-enrollment lesson documentation card.

SCH-DOC-001 slice 1/3 built the aggregation. DOC-002 slice 2/2 replaces the
former naive, obvious-gaps-only ``isComplete``/``issues`` projection with the
authoritative ``evaluate_enrollment_documentation_completeness`` validator, so
``completeness`` below is the same domain rule enforced elsewhere for export
readiness.
"""

from decimal import Decimal

from django.shortcuts import get_object_or_404
from rest_framework.exceptions import PermissionDenied

from ...models import CourseEnrollment
from ...presenters.users import get_user_display_name
from ...selectors.lesson_documentation import (
    enrollment_lessons_missing_official_entry,
    enrollment_official_entries,
    entry_uuids_with_pending_amendment,
)
from .access import can_view_enrollment_documentation
from .completeness import evaluate_enrollment_documentation_completeness


def build_enrollment_documentation_card_payload(*, membership, enrollment_uuid):
    enrollment = get_object_or_404(
        CourseEnrollment.objects.select_related("user").filter(school=membership.school),
        uuid=enrollment_uuid,
    )
    if not can_view_enrollment_documentation(membership, enrollment):
        raise PermissionDenied("Nie masz dostępu do dokumentacji tego kursanta.")
    entries = list(enrollment_official_entries(enrollment=enrollment))

    total_duration_minutes = sum(entry.duration_minutes for entry in entries)
    total_practice_units = sum((entry.practice_units for entry in entries), Decimal("0"))
    kilometers_present = [entry.kilometers for entry in entries if entry.kilometers is not None]
    total_kilometers = sum(kilometers_present, Decimal("0")) if kilometers_present else None

    lessons_missing_official_entry = list(
        enrollment_lessons_missing_official_entry(enrollment=enrollment)
    )
    # Amendment pending-state is unambiguous (LessonEntryAmendmentStatus.PENDING),
    # so it is queried directly here rather than left as a documented gap.
    pending_amendment_uuids = entry_uuids_with_pending_amendment(entries=entries)
    completeness = evaluate_enrollment_documentation_completeness(
        enrollment=enrollment,
        entries=entries,
        lessons_missing_official_entry=lessons_missing_official_entry,
        entries_with_pending_amendment=pending_amendment_uuids,
    )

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
            # QA-DATA-003 D5: the record-book sum and the course's live
            # progress counter can legitimately disagree (a completed lesson
            # without an official entry yet is a normal in-progress state,
            # `enrollment_lessons_missing_official_entry` above), so the card
            # names the discrepancy instead of picking one number to show.
            "practiceHoursReconciled": total_practice_units == enrollment.practice_done,
        },
        "completeness": {
            "status": completeness.status,
            "issues": completeness.issues,
        },
    }
