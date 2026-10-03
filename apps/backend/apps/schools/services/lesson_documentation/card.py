"""Read model for the aggregated per-enrollment lesson documentation card.

``completeness`` runs the same validator export readiness enforces, rather than a second, gaps-only projection of it.
"""

from decimal import Decimal

from django.shortcuts import get_object_or_404
from rest_framework.exceptions import PermissionDenied

from ...models import CourseEnrollment
from ...presenters.schools import get_school_documentation_header
from ...presenters.users import get_user_display_name
from ...selectors.lesson_documentation import (
    enrollment_lessons_missing_official_entry,
    enrollment_official_entries,
    entry_uuids_with_pending_amendment,
    lessons_missing_official_entry_by_enrollment,
    official_entries_by_enrollment,
)
from .access import can_view_enrollment_documentation
from .completeness import evaluate_enrollment_documentation_completeness


def evaluate_enrollment_documentation(enrollment, *, entries=None):
    """The card's completeness verdict, loading what the validator needs."""
    if entries is None:
        entries = list(enrollment_official_entries(enrollment=enrollment))
    return evaluate_enrollment_documentation_completeness(
        enrollment=enrollment,
        entries=entries,
        lessons_missing_official_entry=list(
            enrollment_lessons_missing_official_entry(enrollment=enrollment)
        ),
        # Amendment pending-state is unambiguous (LessonEntryAmendmentStatus.PENDING),
        # so it is queried directly here rather than left as a documented gap.
        entries_with_pending_amendment=entry_uuids_with_pending_amendment(entries=entries),
    )


def evaluate_enrollments_documentation(enrollments):
    """``evaluate_enrollment_documentation`` for many enrollments in three queries, keyed by id.

    The export report runs it over every closed course without a certificate, a set that grows with the school's history.
    """
    enrollment_ids = [enrollment.id for enrollment in enrollments]
    entries = official_entries_by_enrollment(enrollment_ids)
    missing = lessons_missing_official_entry_by_enrollment(enrollment_ids)
    # One set for all: the validator only asks whether an entry's uuid is in it.
    pending = entry_uuids_with_pending_amendment(
        entries=[entry for group in entries.values() for entry in group]
    )
    return {
        enrollment.id: evaluate_enrollment_documentation_completeness(
            enrollment=enrollment,
            entries=entries.get(enrollment.id, []),
            lessons_missing_official_entry=missing.get(enrollment.id, []),
            entries_with_pending_amendment=pending,
        )
        for enrollment in enrollments
    }


def build_enrollment_documentation_card_payload(*, membership, enrollment_uuid):
    enrollment = get_object_or_404(
        CourseEnrollment.objects.select_related("user").filter(school=membership.school),
        uuid=enrollment_uuid,
    )
    if not can_view_enrollment_documentation(membership, enrollment):
        raise PermissionDenied(
            "Nie masz dostępu do dokumentacji tego kursanta.", code="documentation_forbidden"
        )
    entries = list(enrollment_official_entries(enrollment=enrollment))

    total_duration_minutes = sum(entry.duration_minutes for entry in entries)
    total_practice_units = sum((entry.practice_units for entry in entries), Decimal(0))
    kilometers_present = [entry.kilometers for entry in entries if entry.kilometers is not None]
    total_kilometers = sum(kilometers_present, Decimal(0)) if kilometers_present else None

    completeness = evaluate_enrollment_documentation(enrollment, entries=entries)

    return {
        # For the access log; the serializer reads only the keys it declares.
        "enrollment": enrollment,
        "school": get_school_documentation_header(membership.school),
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
            # The record-book sum and the live counter can legitimately differ
            # mid-course, so the card names the discrepancy rather than picking one.
            "practiceHoursReconciled": total_practice_units == enrollment.practice_done,
        },
        "completeness": {
            "status": completeness.status,
            "issues": completeness.issues,
        },
    }
