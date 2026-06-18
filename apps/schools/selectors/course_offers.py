"""Course offer selectors."""

from ..models import SchoolCourseOffer


def active_course_offers():
    """Return active course offers visible in public search and checkout."""

    return (
        SchoolCourseOffer.objects.filter(
            is_active=True,
            accepts_enrollments=True,
            category__is_active=True,
            school__is_active=True,
        )
        .select_related("category", "school")
        .prefetch_related("variants", "theory_options")
    )
