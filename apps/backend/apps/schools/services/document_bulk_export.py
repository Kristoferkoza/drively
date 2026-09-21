"""Mass document export, on the single-course path's scope and permissions.

A bulk path is where those guarantees usually get lost, so the selection is the roster's own scoped queryset, every course still goes through ``build_completion_package``, and the preview runs the same code as the export.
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

# The download prints every document inside one request, about 4.2 s a course
# with four renderers (docs/backlog/eksport-dokumentow.md), so ten is what fits.
MAX_COURSES_PER_DOWNLOAD = 10

NOTHING_READY_REASON = "Kurs nie ma ani jednego gotowego dokumentu."

# The document that makes a package a handover rather than a progress report.
# `ready_only` is a filter, not a default: whether an unfinished course belongs
# in an export is the office's call.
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

    Repeats the package's own sentence rather than inventing a second vocabulary.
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

    A directory listing is read by people who were never given the file.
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
    download=False,
) -> dict:
    """Everything the selection hands over, plus what it could not.

    ``preview=True`` drops the document lists and keeps the same work, because a preview that counted differently would be worse than none.
    """
    enrollments = _filtered_enrollments(
        membership,
        closed_from=closed_from,
        closed_to=closed_to,
        instructor_uuid=instructor_uuid,
        only_closed=only_closed,
    )

    found = enrollments.count()
    if download and found > MAX_COURSES_PER_DOWNLOAD:
        raise ValidationError(
            {
                "detail": (
                    f"Jedno pobranie obejmuje najwyżej {MAX_COURSES_PER_DOWNLOAD} "
                    f"kursów, a ten zakres ma ich {found}. Zawęź zakres dat, "
                    "żeby pobrać komplet."
                )
            },
            code="too_many_courses_to_download",
        )
    if found > MAX_COURSES_PER_EXPORT:
        raise ValidationError(
            {
                "detail": (
                    f"Wybrano {found} kursów, a jeden eksport obejmuje "
                    f"najwyżej {MAX_COURSES_PER_EXPORT}. Zawęź zakres dat "
                    "albo wybierz instruktora."
                )
            },
            code="too_many_courses",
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
        if download:
            # The archive's manifest repeats why a document is missing.
            course["documents"] = package["documents"]
        elif not preview:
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
        "maxDownloadCourses": MAX_COURSES_PER_DOWNLOAD,
        "courses": courses,
        "skipped": skipped,
    }
