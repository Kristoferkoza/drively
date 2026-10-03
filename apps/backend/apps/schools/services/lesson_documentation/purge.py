"""Deliberate destruction of training documentation, and the one place doing it.

Both models are `PROTECT`-guarded so no cascade destroys a training record as a side effect; the § 18 destruction reuses this only after the hours are in the book.
"""

from django.db.models import Q

from apps.schools.models import LessonDocumentationAuditLog, LessonOfficialEntry


def purge_lesson_documentation(*, lessons, enrollments=()) -> int:
    """Delete all training documentation attached to `lessons`, returning the count.

    The audit log goes first because it references the entry, and both go before the caller may delete the lessons themselves; `enrollments` (ids) takes the course card reads, which hold their course the same way.
    """
    removed, _ = LessonDocumentationAuditLog.objects.filter(
        Q(lesson__in=lessons) | Q(enrollment_id__in=list(enrollments))
    ).delete()
    entries_removed, _ = LessonOfficialEntry.objects.filter(lesson__in=lessons).delete()
    return removed + entries_removed
