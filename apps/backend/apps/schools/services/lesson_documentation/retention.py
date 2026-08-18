"""Retention of training documentation under § 18 of Dz.U. 2018 poz. 1885.

Two regimes, not one. The lesson card (`LessonOfficialEntry` rows of a single
enrollment) is kept for 24 months from its **last** entry and is then destroyed.
The record book (`CourseEnrollment`) is kept for 10 years, so it outlives the
card it summarizes -- and § 18 ust. 3 requires the number of hours to be written
into the book *before* the card is destroyed. That ordering is the whole point
of this module: carrying over and destroying happen in one transaction, so a
card can never disappear without leaving its hours behind.

§ 18 orders the *card* destroyed, not the access journal, so
`LessonDocumentationAuditLog` survives - its FK to the entry is ``SET_NULL``
precisely for this - and each destruction adds an
``OFFICIAL_ENTRY_DESTROYED`` event. That event is also the guard: the lesson
row is operational and outlives its card, so without it any read of the export
payload would rebuild the entry from the surviving lesson and quietly undo the
destruction.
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

    Calendar months, not 730 days: here the deadline is a legal one (§ 18 of
    Dz.U. 2018 poz. 1885), so it has to move with the calendar.
    """
    return months_before(now, CARD_RETENTION_MONTHS)


def get_enrollments_with_expired_cards(cutoff):
    """Return ids of enrollments whose newest official entry predates `cutoff`.

    The clock runs from the last entry of the whole card, so a single recent
    lesson keeps every older entry of that student alive. Entries with no
    enrollment are excluded: there is nowhere to write their hours, so they are
    never destroyed.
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

    Idempotent: a destroyed card leaves no entries behind, so a second run finds
    nothing and cannot double-count the hours.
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
            # no request and no floor to inherit (L26-SEC-09).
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
