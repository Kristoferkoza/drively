"""Retention of training documentation under § 18 of Dz.U. 2018 poz. 1885.

The card lives 24 months from its last entry, the record book 10 years, and § 18 ust. 3 wants the hours in the book before the card goes, so both happen in one transaction. The destruction event also guards the export, which would otherwise rebuild the entry from the surviving lesson.
"""

from django.db import transaction
from django.db.models import F, Max, Sum
from django.utils import timezone

from apps.common.db_scope import global_scope
from apps.common.retention import months_before
from apps.schools.models import CourseEnrollment, DrivingLesson, LessonOfficialEntry
from apps.schools.models.choices import LessonDocumentationAuditAction

from .audit import record_lesson_documentation_audit_event

CARD_RETENTION_MONTHS = 24


def get_card_retention_cutoff(now):
    """Return the moment 24 months before `now`.

    Calendar months, not 730 days, because the deadline is a legal one.
    """
    return months_before(now, CARD_RETENTION_MONTHS)


def get_enrollments_with_expired_cards(cutoff):
    """Return ids of enrollments whose newest official entry predates `cutoff`.

    The clock runs from the card's last entry, and an entry with no enrolment is never destroyed, because there is nowhere to write its hours.
    """
    return [
        row["enrollment"]
        for row in LessonOfficialEntry.objects.filter(enrollment__isnull=False)
        .values("enrollment")
        .annotate(last_entry_at=Max("created_at"))
        .filter(last_entry_at__lt=cutoff)
    ]


def destroy_expired_lesson_cards(*, now=None) -> int:
    """Destroy every expired lesson card, hours first. Returns cards destroyed.

    Idempotent: a destroyed card leaves no entries, so a second run finds nothing.
    """
    now = now or timezone.now()
    cutoff = get_card_retention_cutoff(now)
    destroyed = 0

    for enrollment_id in get_enrollments_with_expired_cards(cutoff):
        with transaction.atomic():
            entries = LessonOfficialEntry.objects.select_for_update().filter(
                enrollment_id=enrollment_id
            )
            minutes = entries.aggregate(total=Sum("duration_minutes"))["total"] or 0
            lessons = list(DrivingLesson.objects.filter(official_entry__in=entries))

            # § 18 ust. 3: the hours reach the record book before the card dies.
            # Wrapped because this runs from destroy_expired_lesson_cards, with
            # no request and no floor to inherit.
            with global_scope():
                CourseEnrollment.objects.filter(pk=enrollment_id).update(
                    record_book_practice_minutes=F("record_book_practice_minutes") + minutes,
                    hours_carried_over_at=now,
                )
            for lesson in lessons:
                record_lesson_documentation_audit_event(
                    action=LessonDocumentationAuditAction.OFFICIAL_ENTRY_DESTROYED,
                    membership=None,
                    lesson=lesson,
                    actor=None,
                    metadata={"retentionMonths": CARD_RETENTION_MONTHS},
                )
            entries.delete()
            destroyed += 1

    return destroyed
