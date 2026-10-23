"""Course offer selectors."""

from django.db.models import Count

from apps.common.db_scope import public_scope

from ..models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    SchoolCourseOffer,
    SchoolCourseVariant,
)

# A seat is held by a course that has not ended. A suspended
# learner still belongs to the group and still has somewhere to come back to, so
# counting only the active ones would quietly resell their place.
OCCUPIED_ENROLLMENT_STATUSES = (
    CourseEnrollmentStatus.ACTIVE,
    CourseEnrollmentStatus.SUSPENDED,
)


def attach_taken_seats(offers) -> None:
    """Fill ``taken_seats`` on offers already fetched, in one query.

    An eager query rather than an annotation, which the tenant floor evaluates outside any scope block and counts as zero, and missing a call site then costs a query per offer rather than a wrong seat count.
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

    ``public_scope``, because the school publishes this number itself and the same call gates checkout capacity, so a floor here would hide nothing and oversell instead.
    """
    with public_scope():
        return offer.course_enrollments.filter(status__in=OCCUPIED_ENROLLMENT_STATUSES).count()


def get_seats_left(offer) -> int | None:
    """Seats still on sale, or ``None`` when the school never set a limit.

    ``None`` is not "unlimited" and is shown as nothing rather than invented into a figure.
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


def get_school_course_offers(school):
    """The price list as the panel shows it, in the order it reads, seats counted once for all."""

    offers = list(
        SchoolCourseOffer.objects.filter(school=school)
        .select_related("category", "verified_by")
        .prefetch_related("variants", "scope_items")
        .order_by("category__display_order", "category__code", "base_price")
    )
    attach_taken_seats(offers)
    return offers


def get_school_course_offer(school):
    """One offer of one school, with what the card renders beside it."""

    return (
        SchoolCourseOffer.objects.filter(school=school)
        .select_related("category")
        .prefetch_related("variants")
    )


def lock_school_course_offer(school):
    """The rows a write may claim, locked so two saves settle in order."""

    return SchoolCourseOffer.objects.select_for_update().filter(school=school)


def get_written_course_offer(offer_pk):
    """The offer a write just saved, reloaded the way the response needs it."""

    return (
        SchoolCourseOffer.objects.select_related("category")
        .prefetch_related("variants")
        .get(pk=offer_pk)
    )


def get_offer_for_admin_review(offer_uuid):
    """One offer as the internal reviewer reads it, across every school."""

    return (
        SchoolCourseOffer.objects.select_related("school", "category")
        .prefetch_related("variants", "scope_items")
        .filter(uuid=offer_uuid)
    )


def get_school_offer_for_inquiry(school, offer_uuid):
    """The offer a learner's inquiry names, inside the school it was sent to."""

    return SchoolCourseOffer.objects.select_related("category").filter(
        school=school, uuid=offer_uuid
    )


def get_school_enrollable_offers(school):
    """The offers the office may put a learner on today.

    An offer carries no branch: one price list per school, so the school is the whole scope there is.
    """

    return SchoolCourseOffer.objects.select_related("category").filter(
        school=school,
        is_active=True,
    )


def get_active_offer_variants(offer):
    """The variants still on sale under one offer."""

    return SchoolCourseVariant.objects.filter(course_offer=offer, is_active=True)
