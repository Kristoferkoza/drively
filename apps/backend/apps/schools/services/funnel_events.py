"""Recording funnel steps (L26-FUNNEL-01).

The client sends what happened; this decides whether it is worth a row. Two
things are decided here rather than trusted from the caller: the deduplication
key, and the fact that nothing identifying anybody is ever stored.
"""

import hashlib

from django.utils import timezone

from ..models import DrivingSchool, FunnelEvent

# One row per session, event, subject and minute. A page that re-renders and a
# learner who reloads produce the same step twice within seconds; counting both
# would inflate every rate computed from this table. A minute is coarse enough
# to absorb that and fine enough to keep a genuine second visit.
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

    Returns ``(event, created)``. A repeat is not an error: the caller asked for
    the step to be recorded and it is recorded, once.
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
