"""How long a declined school's contact details survive.

Only the terminal-negative statuses age out, anonymised rather than deleted because the row's purpose is the funnel metrics, and the clock runs from `status_changed_at`, which is when the conversation ended.
"""

from django.utils import timezone

from apps.common.db_scope import global_scope
from apps.common.retention import months_before

from ..models import SchoolLead, SchoolLeadStatus

SCHOOL_LEAD_RETENTION_MONTHS = 12

ANONYMIZED_CONTACT_NAME = "Kontakt usunięty"

_TERMINAL_STATUSES = (SchoolLeadStatus.DECLINED, SchoolLeadStatus.UNRESPONSIVE)


def get_school_lead_retention_cutoff(now=None):
    return months_before(now or timezone.now(), SCHOOL_LEAD_RETENTION_MONTHS)


def get_expired_school_leads(cutoff):
    """Declined/unresponsive leads whose status has not changed since ``cutoff``.

    Declared global, because a lead has no school of its own to scope by.
    """
    with global_scope():
        return SchoolLead.objects.filter(
            status__in=_TERMINAL_STATUSES,
            status_changed_at__lt=cutoff,
            anonymized_at__isnull=True,
        )


def strip_school_lead_contact(leads) -> int:
    """Clears the contact channel of these leads, keeping what the funnel measures."""
    return leads.update(
        contact_name=ANONYMIZED_CONTACT_NAME,
        phone="",
        email="",
        anonymized_at=timezone.now(),
    )


def anonymize_expired_school_leads(*, now=None) -> int:
    """Strips contact details from expired leads. Returns how many were touched."""
    cutoff = get_school_lead_retention_cutoff(now)

    with global_scope():
        return strip_school_lead_contact(get_expired_school_leads(cutoff))
