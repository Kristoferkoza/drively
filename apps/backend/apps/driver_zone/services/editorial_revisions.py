"""Correcting a draft before it is published (L26-DZ-06 slice 2/2).

The queue could already accept and reject. The third verb from the ruling,
**poprawić**, had no path for a draft filed by the source watcher: "request
changes" sends the entry back to its author, and this author has no account and
never reads anything. A draft that only needed a comma was therefore a draft
that had to be rejected.

So a moderator edits it in place. The fields are exactly the ones the agent may
file, which keeps the two sides of the same document describable by one list,
and the correction is recorded in the status history rather than applied
silently: an entry published after a human rewrote half of it is a different
thing from one published as it arrived.
"""

from django.utils import timezone

from apps.driver_zone.choices import DriverZonePostStatus
from apps.driver_zone.models import DriverZonePost

from .status_history import create_post_status_history_entry

# Payload key -> model field. The mapping is explicit rather than derived from
# the serializer, because "which fields may a moderator rewrite" is a decision
# and not a consequence of how a serializer happens to be named.
EDITABLE_DRAFT_FIELDS = {
    "title": "title",
    "excerpt": "excerpt",
    "content": "content",
    "sourceLabel": "source_label",
    "sourceUrl": "source_url",
    "legalScope": "legal_scope",
    "legalImpactLevel": "legal_impact_level",
    "effectiveFrom": "effective_from",
    "summaryForLearners": "summary_for_learners",
}

# Once published, a correction is an edit of a live article and belongs to a
# different conversation than moderation.
EDITABLE_STATUSES = (
    DriverZonePostStatus.PENDING,
    DriverZonePostStatus.CHANGES_REQUESTED,
)


def revise_driver_zone_draft(
    *,
    moderator,
    post: DriverZonePost,
    data: dict,
    note: str = "",
) -> DriverZonePost:
    changed_fields = []
    for payload_key, field_name in EDITABLE_DRAFT_FIELDS.items():
        if payload_key not in data:
            continue
        new_value = data[payload_key]
        if getattr(post, field_name) == new_value:
            continue
        setattr(post, field_name, new_value)
        changed_fields.append(field_name)

    if not changed_fields:
        return post

    post.updated_at = timezone.now()
    post.save(update_fields=(*changed_fields, "updated_at"))

    create_post_status_history_entry(
        post=post,
        old_status=post.status,
        new_status=post.status,
        actor=moderator,
        note=note or f"Poprawiono pola: {', '.join(sorted(changed_fields))}.",
    )

    return post
