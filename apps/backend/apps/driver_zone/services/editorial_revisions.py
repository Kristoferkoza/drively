"""Correcting a draft before it is published.

"Request changes" sends an entry back to an author with no account who never reads it, so a draft needing a comma had to be rejected; a moderator now edits the same fields the agent may file, and the correction is recorded in the status history rather than applied silently.
"""

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.driver_zone.choices import DriverZonePostStatus
from apps.driver_zone.models import DriverZonePost

from .editorial_drafts import EDITORIAL_AGENT_AUTHOR_NAME
from .status_history import create_post_status_history_entry
from .submissions import lock_pending_submission_or_refuse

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


def is_editorial_draft(post: DriverZonePost) -> bool:
    # Derived rather than stored: no account plus the agent byline already say it.
    # A second automation is what turns this into a field.
    return post.author_id is None and post.author_name == EDITORIAL_AGENT_AUTHOR_NAME


@transaction.atomic
def revise_driver_zone_draft(
    *,
    moderator,
    post: DriverZonePost,
    data: dict,
    note: str = "",
) -> DriverZonePost:
    post = lock_pending_submission_or_refuse(post)
    if not is_editorial_draft(post):
        # A person's entry goes back to them with a request for changes, not rewritten.
        raise ValidationError(
            "Poprawić można tylko szkic automatyczny. Wpis autora odeślij z prośbą o zmiany.",
            code="submission_not_revisable",
        )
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
