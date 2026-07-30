"""Verification lifecycle of a course offer (L26-SUPPLY-03).

Verification is Drively's statement, not the school's. A school may edit its own
offer freely, but an edit to anything the comparison shows drops the offer back
to unverified - otherwise "zweryfikowana" quietly degrades into "was true once",
which is worse than no badge at all because somebody acts on it.
"""

from django.utils import timezone

from ..models import CourseOfferScopeItem, SchoolCourseOfferScope

# Changing any of these invalidates verification. `name`, `is_active` and
# `accepts_enrollments` are deliberately absent: renaming an offer or pausing
# enrolment does not make a verified price or scope untrue.
VERIFIED_OFFER_FIELDS = (
    "base_price",
    "theory_hours",
    "practice_hours",
    "installments_available",
    "price_source",
    "next_course_start",
)


def is_offer_comparable(offer):
    """Whether the comparison view may line this offer up against others.

    Three things have to hold, and the third is the one that is easy to forget:
    the offer is verified, the price says where it came from, and the scope has
    at least one answered question. A verified offer nobody described is a price
    with no context, and putting it beside a described one invites the reader to
    assume the difference is value rather than missing data.

    The discovery spec puts it directly: do not compare fields that are empty or
    unverified as if they were equivalent.
    """
    if not offer.is_verified:
        return False
    if not offer.price_source:
        return False
    # `all()` rather than `exists()` on purpose: a list serializer asks this once
    # per offer, and `all()` reads the prefetch cache the caller already filled
    # while `exists()` would go back to the database for every row.
    return bool(offer.scope_items.all())


def collect_verification_reset_fields(offer, incoming):
    """Model fields whose new value differs from the stored one.

    ``incoming`` maps model field names to the values about to be written.
    Comparing before assignment is what makes this usable from a serializer's
    ``update`` without a second database read.
    """
    changed = []
    for field in VERIFIED_OFFER_FIELDS:
        if field not in incoming:
            continue
        if getattr(offer, field) != incoming[field]:
            changed.append(field)
    return changed


def clear_offer_verification(offer):
    """Drops the offer back to unverified. Returns the fields to save."""
    if offer.verified_at is None and offer.verified_by_id is None:
        return []

    offer.verified_at = None
    offer.verified_by = None
    return ["verified_at", "verified_by"]


def verify_offer(*, offer, verified_by):
    """Stamps the offer as checked by a person, now.

    Deliberately not idempotent in the timestamp: re-verifying an unchanged
    offer moves the date forward, and that is the point - the question the
    comparison answers is "how stale is this", not "was it ever checked".
    """
    offer.verified_at = timezone.now()
    offer.verified_by = verified_by
    offer.save(update_fields=["verified_at", "verified_by", "updated_at"])
    return offer


def sync_offer_scope(offer, scope_items):
    """Replaces the offer's answered scope questions with the given ones.

    ``scope_items`` is a list of ``{"item", "is_included", "note"}``. Anything
    absent from it stops being an answer rather than becoming a "no": the
    discovery spec forbids treating an unanswered field as equivalent to a
    declined one, and the only way to honour that is to have no row.
    """
    if scope_items is None:
        return

    valid_items = set(CourseOfferScopeItem.values)
    seen = []
    for entry in scope_items:
        item = entry["item"]
        if item not in valid_items:
            continue
        SchoolCourseOfferScope.objects.update_or_create(
            course_offer=offer,
            item=item,
            defaults={
                "is_included": entry["is_included"],
                "note": entry.get("note", ""),
            },
        )
        seen.append(item)

    offer.scope_items.exclude(item__in=seen).delete()
