"""How long a learner's inquiry is kept: twenty-four months, as the paperwork is.

Deleted rather than anonymised, because an inquiry without its contact channel is litter that looks like data, and the funnel reads these rows live, so a purged month stops being counted.
"""

from django.utils import timezone

from apps.common.db_scope import global_scope
from apps.common.retention import months_before

from ..models import StudentLead

STUDENT_LEAD_RETENTION_MONTHS = 24


def get_student_lead_retention_cutoff(now=None):
    return months_before(now or timezone.now(), STUDENT_LEAD_RETENTION_MONTHS)


def get_expired_student_leads(cutoff):
    """Inquiries older than ``cutoff``, across every school.

    Declared global, because scoping retention to a tenant would stop it deleting.
    """
    with global_scope():
        return StudentLead.objects.filter(created_at__lt=cutoff)


def purge_expired_student_leads(*, now=None) -> int:
    """Delete inquiries past the window. Returns how many were removed.

    The clock runs from arrival, because an inquiry nobody touched is the one with least reason to survive.
    """
    cutoff = get_student_lead_retention_cutoff(now)

    with global_scope():
        deleted, _ = get_expired_student_leads(cutoff).delete()
    return deleted
