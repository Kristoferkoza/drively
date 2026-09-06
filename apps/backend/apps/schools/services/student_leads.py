"""Learner inquiries to a school (L26-MKT-01) and seat queues (L26-MKT-04)."""

from django.utils import timezone
from rest_framework.exceptions import ValidationError as DRFValidationError

from apps.common.db_scope import set_current_school
from apps.licensing.models import LicenseCategory

from ..models import StudentLead, StudentLeadStatus
from ..presenters.users import get_user_display_name
from ..selectors.branch_scope import apply_branch_scope_or_unfiled
from ..selectors.course_offers import get_seats_left


def create_student_lead(
    school,
    *,
    name,
    category_code="",
    phone="",
    email="",
    message="",
    course_offer=None,
):
    """Store one inquiry, or one place in the queue for a full offer.

    The category is resolved from its code rather than trusted as text: the
    panel groups inquiries by it and a free-form "kat b" would quietly become
    its own group. When the learner is queueing for an offer the category is
    read from that offer instead - asking again would let the two disagree.
    """
    if course_offer is not None:
        category = course_offer.category
    else:
        category = LicenseCategory.objects.filter(code__iexact=category_code).first()
        if category is None:
            raise DRFValidationError({"category": "Nie znamy takiej kategorii prawa jazdy."})

    # The inquiry is written from a public page, so the request has proved
    # nothing except which school it is writing to. Declaring that school is what
    # lets the row level security policy on this table (migration 0101) accept the
    # insert, and it is also the truth about the scope: this request may write one
    # school one inquiry, and nothing else.
    set_current_school(school.id)

    return StudentLead.objects.create(
        school=school,
        category=category,
        course_offer=course_offer,
        name=name,
        phone=phone or "",
        email=email or "",
        message=message or "",
    )


def get_student_leads(membership):
    """The inquiries ``membership`` may read and handle (QA-28): one queryset
    for the list and the single-inquiry routes."""
    return apply_branch_scope_or_unfiled(
        StudentLead.objects.filter(school=membership.school), membership
    )


def build_student_lead_list(membership, *, include_closed=False) -> dict:
    leads = get_student_leads(membership).select_related(
        "category", "handled_by", "course_offer", "course_offer__category"
    )
    if not include_closed:
        leads = leads.exclude(status=StudentLeadStatus.CLOSED)

    rows = [
        {
            "uuid": lead.uuid,
            "name": lead.name,
            "phone": lead.phone,
            "email": lead.email,
            "category": lead.category.code,
            "message": lead.message,
            "status": lead.status,
            "statusLabel": lead.get_status_display(),
            "createdAt": lead.created_at,
            "handledAt": lead.handled_at,
            "handledByName": (get_user_display_name(lead.handled_by) if lead.handled_by else ""),
            "offerName": (lead.course_offer.display_name if lead.course_offer else ""),
            "isWaitingForSeat": lead.is_waiting_for_seat,
        }
        for lead in leads
    ]

    # People waiting for a seat come first and oldest first: a queue that
    # answers the newest arrival is not a queue. Ordinary questions keep the
    # newest-first order, because there the latest one is the one still warm.
    waiting = sorted(
        (row for row in rows if row["isWaitingForSeat"]),
        key=lambda row: row["createdAt"],
    )
    asking = [row for row in rows if not row["isWaitingForSeat"]]

    return {
        "leads": waiting + asking,
        "newCount": sum(1 for row in rows if row["status"] == StudentLeadStatus.NEW),
        "waitingCount": sum(1 for row in waiting if row["status"] != StudentLeadStatus.CLOSED),
    }


def assert_offer_has_no_seats(offer):
    """Refuse a queue entry for an offer somebody can simply buy.

    A waiting list on an offer with room would be a worse version of the
    checkout: the learner waits for a place that is already there.
    """
    seats_left = get_seats_left(offer)
    if seats_left is None or seats_left > 0:
        raise DRFValidationError(
            {
                "courseOfferUuid": (
                    "W tej ofercie są jeszcze wolne miejsca - możesz zapisać się od razu."
                )
            }
        )


def set_student_lead_status(lead, *, status, actor):
    if status not in StudentLeadStatus.values:
        raise DRFValidationError({"status": "Nieznany status zapytania."})

    lead.status = status
    # Back to NEW means nobody handled it after all, so the stamp goes with it -
    # a "handled by" left behind on a new row is a false answer to "who called".
    if status == StudentLeadStatus.NEW:
        lead.handled_at = None
        lead.handled_by = None
    else:
        lead.handled_at = timezone.now()
        lead.handled_by = actor
    lead.save(update_fields=["status", "handled_at", "handled_by", "updated_at"])
    return lead


def delete_student_lead(lead):
    """Erase one inquiry at the request of the person who left it (QA-WEB-052).

    The twenty-four-month window in ``student_lead_retention`` is a privacy
    clock: it answers "how long may we keep this if nobody asks". It says
    nothing about somebody who does ask, today, to have their inquiry gone -
    that is a different event and this function is the whole answer to it,
    independent of how much of the window remains.
    """
    lead.delete()
