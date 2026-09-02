"""How long a declined school's contact details survive (L26-SUPPLY-08).

`decyzje-2026.md` already decided the window when SUPPLY-01 shipped; this
closes the gap that decision left open: the command to actually run it.

Only the two terminal-negative statuses age out. `NEW` through `COMMITTED`
are still an open conversation, and `ONBOARDED` became a real customer whose
contact details belong to their own account now, not to this funnel row.

Anonymised, not deleted, unlike a student's inquiry: the row's whole purpose
is the funnel metrics in SUPPLY-01 §6 (the split of decline reasons is a live
test of the commission decision in `PAY-01`), and deleting it would erase the
answer along with the contact.

The clock runs from `status_changed_at`, stamped by `SchoolLeadAdmin.save_model`
on every status change including creation, so it is never null. That is the
moment the conversation this data was collected for ended, not the moment the
form was submitted, which may have sat in `NEW` or `CONTACTED` for a while
first.
"""

from django.utils import timezone

from apps.common.db_scope import global_scope
from apps.common.retention import months_before

from ..models import SchoolLead
from ..models.choices import SchoolLeadStatus

SCHOOL_LEAD_RETENTION_MONTHS = 12

ANONYMIZED_CONTACT_NAME = "Kontakt usunięty"

_TERMINAL_STATUSES = (SchoolLeadStatus.DECLINED, SchoolLeadStatus.UNRESPONSIVE)


def get_school_lead_retention_cutoff(now=None):
    return months_before(now or timezone.now(), SCHOOL_LEAD_RETENTION_MONTHS)


def get_expired_school_leads(cutoff):
    """Declined/unresponsive leads whose status has not changed since ``cutoff``.

    Declared global (SEC-07): a lead has no school of its own yet to scope by,
    and this sweep is meant to cross every one of them.
    """
    with global_scope():
        return SchoolLead.objects.filter(
            status__in=_TERMINAL_STATUSES,
            status_changed_at__lt=cutoff,
            anonymized_at__isnull=True,
        )


def anonymize_expired_school_leads(*, now=None) -> int:
    """Strips contact details from expired leads. Returns how many were touched.

    City, instructor count, source and decline reason survive: those are the
    fields SUPPLY-01 §6 measures, and anonymising is only about the contact
    channel a declined school gave for a conversation that is now over.
    """
    cutoff = get_school_lead_retention_cutoff(now)

    with global_scope():
        return get_expired_school_leads(cutoff).update(
            contact_name=ANONYMIZED_CONTACT_NAME,
            phone="",
            email="",
            anonymized_at=timezone.now(),
        )
