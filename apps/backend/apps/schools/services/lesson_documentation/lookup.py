from django.shortcuts import get_object_or_404

from ...models import DrivingLesson


def get_lesson_for_documentation_write(*, membership, lesson_uuid):
    """Return the lesson locked for this transaction, scoped to the caller's school.

    The school filter is tenant isolation: another school's lesson must be a 404 here, never a permission error later.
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
