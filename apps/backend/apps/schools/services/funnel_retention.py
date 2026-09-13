"""How long the funnel log is kept: thirteen months, and the extra one is the point.

The table names nobody, so this is a growth rule rather than a privacy clock, and twelve months would stop answering "this April against last April" halfway through the month.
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
