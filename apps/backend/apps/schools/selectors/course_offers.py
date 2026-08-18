"""Course offer selectors."""

from django.db.models import Count

from apps.common.db_scope import public_scope

from ..models import CourseEnrollment, CourseEnrollmentStatus, SchoolCourseOffer

# A seat is held by a course that has not ended (L26-MKT-04). A suspended
# learner still belongs to the group and still has somewhere to come back to, so
# counting only the active ones would quietly resell their place.
OCCUPIED_ENROLLMENT_STATUSES = (
    CourseEnrollmentStatus.ACTIVE,
    CourseEnrollmentStatus.SUSPENDED,
)


def attach_taken_seats(offers) -> None:
    """Fill ``taken_seats`` on offers already fetched, in one query.

    This was an annotation on the offers queryset until the tenant floor reached
    ``schools_courseenrollment``. An annotation is a join evaluated whenever the
    outer queryset is, which is outside any scope block, so under the policy it
    counted zero and every offer reported a full house. The count has to be its
    own eager query, and this is it.

    Missing a call site costs a query per offer, never a wrong number, because
    ``get_seats_left`` falls back to ``count_taken_seats``. That asymmetry is the
    whole reason for this shape: the seat count gates a sale, and slow is a
    tolerable way to fail while wrong is not.

    Same idiom as ``nearest_availability`` in the school search: attached after
    the page is sliced, so it costs the offers actually shown rather than every
    offer the filters matched.
    """
    offers = [offer for offer in offers if offer is not None]
    if not offers:
        return
    with public_scope():
        counts = dict(
            CourseEnrollment.objects.filter(
                course_offer_id__in=[offer.id for offer in offers],
                status__in=OCCUPIED_ENROLLMENT_STATUSES,
            )
            .values_list("course_offer_id")
            .annotate(total=Count("id"))
        )
    for offer in offers:
        offer.taken_seats = counts.get(offer.id, 0)


def count_taken_seats(offer) -> int:
    """Seats held right now, read straight from the enrollments.

    Runs in ``public_scope``: it counts the enrollments of the school being
    looked at, which under the floor is another tenant's rows for every visitor
    who is not staff there. The school publishes this number itself as "N places
    left", and the same call gates capacity in checkout, so a policy here hides
    nothing and oversells instead.
    """
    with public_scope():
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
