"""Course offer selectors."""

from django.db.models import Count, Q

from ..models import CourseEnrollmentStatus, SchoolCourseOffer

# A seat is held by a course that has not ended (L26-MKT-04). A suspended
# learner still belongs to the group and still has somewhere to come back to, so
# counting only the active ones would quietly resell their place.
OCCUPIED_ENROLLMENT_STATUSES = (
    CourseEnrollmentStatus.ACTIVE,
    CourseEnrollmentStatus.SUSPENDED,
)


def annotate_taken_seats(queryset):
    """Annotate ``taken_seats`` so seat arithmetic has one definition."""
    return queryset.annotate(
        taken_seats=Count(
            "course_enrollments",
            filter=Q(course_enrollments__status__in=OCCUPIED_ENROLLMENT_STATUSES),
            distinct=True,
        )
    )


def count_taken_seats(offer) -> int:
    """Seats held right now, read straight from the enrollments."""
    return offer.course_enrollments.filter(status__in=OCCUPIED_ENROLLMENT_STATUSES).count()


def get_seats_left(offer) -> int | None:
    """Seats still on sale, or ``None`` when the school never set a limit.

    ``None`` is not "unlimited" and must not be rendered as a number: an offer
    whose school never answered the question says nothing about seats, and the
    search shows nothing rather than inventing a figure.
    """
    if offer.seat_capacity is None:
        return None
    taken = getattr(offer, "taken_seats", None)
    if taken is None:
        taken = count_taken_seats(offer)
    return max(offer.seat_capacity - taken, 0)


def active_course_offers():
    """Return active course offers visible in public search and checkout."""

    return (
        annotate_taken_seats(
            SchoolCourseOffer.objects.filter(
                is_active=True,
                accepts_enrollments=True,
                category__is_active=True,
                school__is_active=True,
            )
        ).select_related("category", "school", "verified_by")
        # `scope_items` is prefetched here rather than in each consumer: the
        # public list renders it per offer per school, so a missing prefetch is
        # a query per offer on a page of sixty.
        .prefetch_related("variants", "theory_options", "scope_items")
    )
