"""How long a support report is kept.

Twelve months, the same bounded answer a school's learner inquiries get with a shorter window, and deleted rather than anonymised: a report stripped of its contact channel cannot be answered and is not evidence of anything either.
"""

from django.utils import timezone

from apps.common.db_scope import global_scope
from apps.common.retention import months_before

from .models import SupportReport

SUPPORT_REPORT_RETENTION_MONTHS = 12


def get_support_report_retention_cutoff(now=None):
    return months_before(now or timezone.now(), SUPPORT_REPORT_RETENTION_MONTHS)


def get_expired_support_reports(cutoff):
    """Reports older than ``cutoff``, regardless of tenant.

    Declared global, a report not being school data, and a scoped query here would quietly stop deleting anything.
    """
    with global_scope():
        return SupportReport.objects.filter(created_at__lt=cutoff)


def purge_expired_support_reports(*, now=None) -> int:
    """Delete reports past the window. Returns how many were removed.

    The clock runs from submission rather than resolution, a report nobody answered having the least reason to survive longest.
    """
    cutoff = get_support_report_retention_cutoff(now)

    with global_scope():
        deleted, _ = get_expired_support_reports(cutoff).delete()
    return deleted
