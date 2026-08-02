"""Mass document export (L26-DOC-09).

The office already had a way to see what one course hands over
(``build_completion_package``, L26-DOC-06). What it did not have was a way to
ask the same question about a hundred courses at once: everything closed last
month, everything one instructor taught, everything ready to archive.

Three things this module refuses to do differently from the single-course view,
because a bulk path is exactly where those guarantees usually get lost:

* **It does not widen the scope.** The selection starts from
  ``get_school_student_enrollments(membership)``, the same scoped queryset the
  roster uses, so an instructor exports their own courses and nobody else's.
* **It does not widen the permissions.** Every course goes through
  ``build_completion_package``, which decides per document whether this
  membership may see it. Exporting a hundred courses cannot reveal a field that
  opening one of them would have hidden.
* **It does not promise more than it delivers.** The preview and the export run
  the same code and count the same way, so the number shown before the start is
  the number produced at the end, not an estimate of it.

The ceiling is a course count rather than a clock. In a synchronous endpoint the
two are the same statement, and a count is the one the caller can act on: it
comes back with the number found so the filter can be narrowed. An asynchronous
job is deliberately not built yet; the spec asks for one only when real volume
demands it.
"""

import re

from django.utils.text import slugify
from rest_framework.exceptions import ValidationError

from ..presenters.users import get_user_display_name
from ..selectors.students import get_school_student_enrollments
from .completion_package import build_completion_package

# What one request may cover. Above this the answer is the count and a request
# to narrow the filter, never a truncated export that looks complete.
MAX_COURSES_PER_EXPORT = 200

NOTHING_READY_REASON = "Kurs nie ma ani jednego gotowego dokumentu."

# The document that makes a package an end-of-course handover rather than a
# progress report. `ready_only` skips a course that lacks it, which is what the
# "everyone ready to archive" use case asks for. It is a filter and not the
# default, deliberately: whether an unfinished course belongs in an export is
# the office's call, so the export answers the question it was asked instead of
# quietly imposing one.
COMPLETION_CERTIFICATE_KEY = "completionCertificate"


def _filtered_enrollments(membership, *, closed_from, closed_to, instructor_uuid, only_closed):
    queryset = get_school_student_enrollments(membership)

    if only_closed:
        queryset = queryset.filter(closed_at__isnull=False)
    if closed_from:
        queryset = queryset.filter(closed_at__date__gte=closed_from)
    if closed_to:
        queryset = queryset.filter(closed_at__date__lte=closed_to)
    if instructor_uuid:
        queryset = queryset.filter(assigned_instructor__user__uuid=instructor_uuid)

    return queryset.order_by("closed_at", "id")


def _document(package, key):
    return next((item for item in package["documents"] if item["key"] == key), None)


def _skip_reason(package, *, ready_only) -> str | None:
    """Why a selected course is not in the export, or ``None`` if it is.

    The package already explains each missing document in the office's own
    words, so the report repeats that sentence rather than inventing a second
    vocabulary for the same fact.
    """
    if package["readyCount"] == 0:
        return NOTHING_READY_REASON

    if ready_only:
        certificate = _document(package, COMPLETION_CERTIFICATE_KEY)
        if certificate is not None and not certificate["available"]:
            return certificate["reason"] or NOTHING_READY_REASON

    return None


def build_export_file_name(school, *, closed_from=None, closed_to=None) -> str:
    """A file name safe to write to disk and free of anybody's name.

    Built from the school slug and the requested period only. Student names
    never enter it: a directory listing is a place where a file name is read by
    people who were never given the file.
    """
    parts = ["dokumenty", slugify(school.slug or school.name) or "szkola"]
    if closed_from:
        parts.append(closed_from.isoformat())
    if closed_to:
        parts.append(closed_to.isoformat())

    return re.sub(r"[^a-z0-9-]", "", "-".join(parts))


def build_bulk_document_export(
    membership,
    *,
    closed_from=None,
    closed_to=None,
    instructor_uuid=None,
    only_closed=True,
    ready_only=False,
    preview=False,
) -> dict:
    """Everything the selection hands over, plus what it could not.

    With ``preview=True`` the per-course document lists are left out and only
    the counts and the skipped report come back. The work is identical either
    way on purpose: a preview that counted differently from the export would be
    worse than no preview at all.
    """
    enrollments = _filtered_enrollments(
        membership,
        closed_from=closed_from,
        closed_to=closed_to,
        instructor_uuid=instructor_uuid,
        only_closed=only_closed,
    )

    found = enrollments.count()
    if found > MAX_COURSES_PER_EXPORT:
        raise ValidationError(
            {
                "detail": (
                    f"Wybrano {found} kursów, a jeden eksport obejmuje "
                    f"najwyżej {MAX_COURSES_PER_EXPORT}. Zawęź zakres dat "
                    "albo wybierz instruktora."
                )
            }
        )

    courses = []
    skipped = []
    document_count = 0

    for enrollment in enrollments:
        package = build_completion_package(enrollment, membership)
        reason = _skip_reason(package, ready_only=ready_only)
        if reason:
            skipped.append(
                {
                    "enrollmentUuid": enrollment.uuid,
                    "studentName": get_user_display_name(enrollment.user),
                    "reason": reason,
                }
            )
            continue

        document_count += package["readyCount"]
        course = {
            "enrollmentUuid": enrollment.uuid,
            "studentName": get_user_display_name(enrollment.user),
            "closedAt": enrollment.closed_at,
            "documentCount": package["readyCount"],
        }
        if not preview:
            course["documents"] = [
                document for document in package["documents"] if document["available"]
            ]
        courses.append(course)

    return {
        "fileName": build_export_file_name(
            membership.school, closed_from=closed_from, closed_to=closed_to
        ),
        "courseCount": len(courses),
        "documentCount": document_count,
        "skippedCount": len(skipped),
        "maxCourses": MAX_COURSES_PER_EXPORT,
        "courses": courses,
        "skipped": skipped,
    }
