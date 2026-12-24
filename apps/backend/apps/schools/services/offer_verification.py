"""Verification lifecycle of a course offer.

Verification is Drively's statement, so an edit to anything the comparison shows drops the badge: otherwise it degrades into "was true once", which is worse than no badge.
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


# The same rule for a variant, which is what the buyer actually pays for.
_VERIFIED_VARIANT_FIELDS = ("price", "theory_hours", "practice_hours", "is_default", "is_active")


def snapshot_verified_variants(offer):
    """The variant facts a verification vouches for, to compare before and after a write."""
    return set(offer.variants.values_list("uuid", *_VERIFIED_VARIANT_FIELDS))


def drop_verification_if_variants_changed(offer, before):
    """Unverifies and saves the offer when a write changed what its variants cost or contain."""
    if snapshot_verified_variants(offer) == before:
        return
    changed_fields = clear_offer_verification(offer)
    if changed_fields:
        offer.save(update_fields=[*changed_fields, "updated_at"])


def is_offer_comparable(offer):
    """Whether the comparison view may line this offer up against others.

    Verified, priced with a source, and described by at least one answered question, because a price with no context invites the reader to read missing data as value.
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

    Compared before assignment, so a serializer's ``update`` needs no second read.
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

    Re-verifying moves the date on purpose: the question is how stale this is, not whether it was ever checked.
    """
    offer.verified_at = timezone.now()
    offer.verified_by = verified_by
    offer.save(update_fields=["verified_at", "verified_by", "updated_at"])
    return offer


def sync_offer_scope(offer, scope_items):
    """Replaces the offer's answered scope questions with the given ones.

    An absent item stops being an answer rather than becoming a "no", which needs no row at all.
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
