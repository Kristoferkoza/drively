"""Recording funnel steps: the client sends what happened, this decides the row.

The deduplication key and the rule that nothing identifying is stored are decided here rather than trusted from the caller.
"""

import hashlib

from django.utils import timezone

from ..models import DrivingSchool, FunnelEvent

# One row per session, event, subject and minute: a re-render and a reload
# produce the same step twice, and a minute still keeps a genuine second visit.
DEDUPE_WINDOW = "%Y-%m-%dT%H:%M"


def build_dedupe_key(*, session_key, event_type, school_uuid, occurred_at):
    raw = "|".join(
        [
            session_key,
            event_type,
            str(school_uuid or ""),
            occurred_at.strftime(DEDUPE_WINDOW),
        ]
    )
    # Hashed to bound the column, not to protect anything: none of the parts is
    # personal data in the first place.
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def record_funnel_event(
    *,
    event_type,
    session_key,
    is_authenticated,
    school_uuid=None,
    category="",
    occurred_at=None,
):
    """Store one funnel step, or recognise it as one already stored.

    A repeat is not an error: the step is recorded, once.
    """
    occurred_at = occurred_at or timezone.now()
    school = DrivingSchool.objects.filter(uuid=school_uuid).first() if school_uuid else None

    # An unknown school uuid records the step without a subject rather than
    # failing: losing the whole step because one identifier went stale would
    # bias the funnel towards the paths that happen to be well-formed.
    event, created = FunnelEvent.objects.get_or_create(
        dedupe_key=build_dedupe_key(
            session_key=session_key,
            event_type=event_type,
            school_uuid=school.uuid if school else None,
            occurred_at=occurred_at,
        ),
        defaults={
            "event_type": event_type,
            "occurred_at": occurred_at,
            "is_authenticated": is_authenticated,
            "session_key": session_key,
            "school": school,
            "category": category,
        },
    )
    return event, created
