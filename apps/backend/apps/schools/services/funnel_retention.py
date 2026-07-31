"""How long the funnel log is kept (L26-AN-04).

The table has no privacy clock to obey: `FunnelEvent` cannot name anybody, and
that is a property of its schema rather than a promise (L26-FUNNEL-01). What it
does have is a growth problem - every search by every visitor writes rows, and
nothing was ever deleting them.

**Thirteen months**, and the extra month is the whole point. Demand for driving
courses is seasonal: the question a school asks in April is "how does this April
compare with last April". A twelve-month window answers that on the first day of
the month and stops answering it on the last, because last April has already
fallen out. Thirteen keeps the comparison alive all month.

This is a product default, not a legal finding - a knob with a stated reason,
like the attachment retention window it sits next to.
"""

from datetime import timedelta

from django.utils import timezone

from ..models import FunnelEvent

FUNNEL_EVENT_RETENTION_DAYS = 396  # 13 months


def get_funnel_retention_cutoff(now=None):
    return (now or timezone.now()) - timedelta(days=FUNNEL_EVENT_RETENTION_DAYS)


def get_expired_funnel_events(cutoff):
    return FunnelEvent.objects.filter(occurred_at__lt=cutoff)


def purge_expired_funnel_events() -> int:
    """Delete funnel rows past the window. Returns how many were removed."""
    deleted, _ = get_expired_funnel_events(get_funnel_retention_cutoff()).delete()
    return deleted
