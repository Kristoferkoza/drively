"""Deliberate destruction of training documentation, and the one place doing it.

Both models are `PROTECT`-guarded so no cascade destroys a training record as a side effect; the § 18 destruction reuses this only after the hours are in the book.
"""

from apps.schools.models import LessonDocumentationAuditLog, LessonOfficialEntry


def purge_lesson_documentation(*, lessons) -> int:
    """Delete all training documentation attached to `lessons`, returning the count.

    The audit log goes first because it references the entry, and both go before the caller may delete the lessons themselves.
    """
    removed, _ = LessonDocumentationAuditLog.objects.filter(lesson__in=lessons).delete()
    entries_removed, _ = LessonOfficialEntry.objects.filter(lesson__in=lessons).delete()
    return removed + entries_removed
