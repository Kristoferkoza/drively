from django.shortcuts import get_object_or_404
from rest_framework.exceptions import PermissionDenied

from ...models import DrivingLesson
from .access import can_view_lesson_documentation


def require_lesson_documentation_access(membership, lesson):
    if not can_view_lesson_documentation(membership, lesson):
        raise PermissionDenied(
            "Nie masz dostępu do dokumentacji tej lekcji.", code="documentation_forbidden"
        )


def get_lesson_for_documentation_write(*, membership, lesson_uuid):
    """Return the lesson locked for this transaction, scoped to the caller's school and access.

    The school filter is tenant isolation: another school's lesson must be a 404 here, never a permission error later.
    """
    lesson = get_object_or_404(
        DrivingLesson.objects.select_for_update(of=("self",))
        .select_related(
            "category",
            "enrollment",
            "enrollment__user",
            "school",
            "instructor",
            "instructor__user",
            "vehicle",
        )
        .filter(school=membership.school),
        uuid=lesson_uuid,
    )
    require_lesson_documentation_access(membership, lesson)
    return lesson
