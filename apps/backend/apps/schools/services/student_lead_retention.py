"""How long a learner's inquiry is kept (L26-MKT-01, L26-MKT-04).

Unlike the funnel log, this table **does** have a privacy clock. A row holds a
first name and a phone number or an e-mail of somebody who asked a school a
question and, in most cases, never became its student. Keeping that forever
would mean the school accumulates contact details of strangers with no relation
to it and no reason to be reachable.

**Twenty-four months from the inquiry**, decided by the owner on 2026-07-31.
The same window the course paperwork already uses, so the product has one answer
to "how long do we keep something about a person" rather than a different number
per table.

Deleted, not anonymised: an inquiry stripped of its contact channel is a row
that cannot be answered and cannot be counted as a person either - it would only
be litter that looks like data.

The count of inquiries in the operational funnel (L26-AN-07) is read live from
these rows, so a purged month stops being counted. That is the honest
consequence of a retention rule and not a bug: we cannot both delete the data
and report on it.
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

    Declared global (SEC-07): retention is one of the few things that is meant
    to sweep the whole database, and scoping it to a tenant would quietly stop
    it deleting anything.
    """
    with global_scope():
        return StudentLead.objects.filter(created_at__lt=cutoff)


def purge_expired_student_leads(*, now=None) -> int:
    """Delete inquiries past the window. Returns how many were removed.

    The clock runs from when the inquiry arrived, not from when the school
    closed it: an inquiry nobody ever touched is exactly the one with no reason
    to survive, so leaving it out of the sweep would keep the worst rows the
    longest.
    """
    cutoff = get_student_lead_retention_cutoff(now)

    with global_scope():
        deleted, _ = get_expired_student_leads(cutoff).delete()
    return deleted
