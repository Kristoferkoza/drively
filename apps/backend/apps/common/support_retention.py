"""How long a support report is kept (L26-OPER-05).

A report can carry a name and a contact e-mail of someone who wrote in and,
once resolved, has no reason to be reachable indefinitely. Twelve months,
decided by the owner on 2026-09-02 - the same "keep something about a person
for a bounded time" answer the product already gives for a school's learner
inquiries (``student_lead_retention.py``), just a shorter window.

Deleted, not anonymised, for the same reason inquiries are: a report stripped
of its contact channel cannot be answered and is not evidence of anything
either.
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

    Declared global (SEC-07): a report is not school data, and scoping this
    query would quietly stop it from deleting anything.
    """
    with global_scope():
        return SupportReport.objects.filter(created_at__lt=cutoff)


def purge_expired_support_reports(*, now=None) -> int:
    """Delete reports past the window. Returns how many were removed.

    The clock runs from submission, not from resolution: a report nobody ever
    answered is exactly the one with no reason to survive the longest.
    """
    cutoff = get_support_report_retention_cutoff(now)

    with global_scope():
        deleted, _ = get_expired_support_reports(cutoff).delete()
    return deleted
