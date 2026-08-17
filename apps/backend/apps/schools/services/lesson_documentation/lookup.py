from django.shortcuts import get_object_or_404

from ...models import DrivingLesson


def get_lesson_for_documentation_write(*, membership, lesson_uuid):
    """Return the lesson locked for this transaction, scoped to the caller's school.

    The `filter(school=...)` is tenant isolation, not a convenience: a lesson from
    another school must be a 404 here, never a permission error later. Callers add
    their own object-level checks on top of it.

    `select_related` covers every relation the documentation payload reads, so the
    callers stay at one query for the lesson.
    """
    return get_object_or_404(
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
