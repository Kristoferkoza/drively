"""Filing a draft written outside the product (L26-DZ-06).

Owner's ruling of 2026-08-01 (decision E1): an agent watches the legal sources
and drafts the entry, a human corrects, accepts or rejects it. The rule that
governs every line here is the last sentence of that ruling: **nothing publishes
without a human**.

That is why this service creates and never publishes. It cannot take a status
from the caller, so no bug in the agent and no stolen key can turn a draft into
a published article; the only path to `PUBLISHED` remains the moderation queue,
which needs a signed-in moderator.
"""

from apps.common.brand import BRAND_NAME
from apps.driver_zone.choices import DriverZonePostKind, DriverZonePostStatus
from apps.driver_zone.models import DriverZonePost

from .status_history import create_post_status_history_entry

# Whose byline a draft carries before a human touches it. Named rather than
# blank: a reader of the moderation queue has to be able to tell an entry
# written by the source watcher from one a person typed.
EDITORIAL_AGENT_AUTHOR_NAME = f"Redakcja {BRAND_NAME} (szkic automatyczny)"


def create_driver_zone_editorial_draft(*, data: dict) -> DriverZonePost:
    post = DriverZonePost.objects.create(
        kind=DriverZonePostKind.LEGAL_UPDATE,
        # Not taken from the payload and not a parameter of this function. The
        # intake has exactly one outcome and that is the point of the row.
        status=DriverZonePostStatus.PENDING,
        title=data["title"],
        excerpt=data["excerpt"],
        content=data["content"],
        author_name=EDITORIAL_AGENT_AUTHOR_NAME,
        source_label=data.get("sourceLabel", ""),
        source_url=data.get("sourceUrl", ""),
        legal_scope=data.get("legalScope", ""),
        legal_impact_level=data.get("legalImpactLevel", ""),
        effective_from=data.get("effectiveFrom"),
        summary_for_learners=data.get("summaryForLearners", ""),
    )

    # The queue shows a history of who moved the entry and when. Without this
    # entry a draft would appear in it with no beginning, as if somebody had
    # forgotten to record the first step.
    create_post_status_history_entry(
        post=post,
        new_status=DriverZonePostStatus.PENDING,
        note="Szkic wpłynął z monitoringu źródeł prawnych.",
    )

    return post
