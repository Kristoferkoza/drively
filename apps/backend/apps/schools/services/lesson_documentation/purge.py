"""Deliberate destruction of training documentation.

`LessonOfficialEntry` and `LessonDocumentationAuditLog` are `PROTECT`-guarded so
that no cascade can destroy a training record as a side effect of removing a
user, a school or a lesson. Destroying them is therefore always an explicit act,
and this is the one place that performs it.

Today the only caller is demo/seed teardown, which fabricates synthetic records
and must be able to remove them again. The legally governed destruction of an
expired lesson card (§ 18 of Dz.U. 2018 poz. 1885) reuses this function, but
only after the hours it carries have been written into the record book.
"""

from apps.schools.models import LessonDocumentationAuditLog, LessonOfficialEntry


def purge_lesson_documentation(*, lessons) -> int:
    """Delete all training documentation attached to `lessons`.

    Takes a `DrivingLesson` queryset. The audit log goes first because it
    references the official entry, and both are removed before the caller may
    delete the lessons themselves. Amendments and reminders hang off the entry
    and follow by cascade; teaching notes hang off the lesson, so they go with
    it rather than with the entry. Returns the number of rows removed.
    """
    removed, _ = LessonDocumentationAuditLog.objects.filter(lesson__in=lessons).delete()
    entries_removed, _ = LessonOfficialEntry.objects.filter(lesson__in=lessons).delete()
    return removed + entries_removed
