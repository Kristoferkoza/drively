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
        ).select_related("category", "school", "verified_by")
        # `scope_items` is prefetched here rather than in each consumer: the
        # public list renders it per offer per school, so a missing prefetch is
        # a query per offer on a page of sixty.
        .prefetch_related("variants", "theory_options", "scope_items")
    )
