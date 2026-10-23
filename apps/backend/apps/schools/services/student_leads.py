"""Learner inquiries to a school and seat queues."""

from django.utils import timezone
from rest_framework.exceptions import ValidationError as DRFValidationError

from apps.common.db_scope import set_current_school
from apps.licensing.models import LicenseCategory

from ..models import StudentLead, StudentLeadStatus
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

    The category is resolved from its code, or read off the offer when there is one, because asking twice would let the two disagree.
    """
    if course_offer is not None:
        _assert_offer_has_no_seats(course_offer)
        category = course_offer.category
    else:
        category = LicenseCategory.objects.filter(code__iexact=category_code).first()
        if category is None:
            raise DRFValidationError(
                {"category": "Nie znamy takiej kategorii prawa jazdy."}, code="unknown_category"
            )

    # Written from a public page, so the request has proved nothing but which
    # school it writes to. Declaring that school is what the row level security
    # policy needs, and is also the truth: one school, one inquiry.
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


def _assert_offer_has_no_seats(offer):
    """Refuse a queue entry for an offer somebody can simply buy.

    A waiting list with room is the learner waiting for a place already there.
    """
    seats_left = get_seats_left(offer)
    if seats_left is None or seats_left > 0:
        raise DRFValidationError(
            {
                "courseOfferUuid": (
                    "W tej ofercie są jeszcze wolne miejsca, więc możesz zapisać się od razu."
                )
            },
            code="offer_has_free_places",
        )


def set_student_lead_status(lead, *, status, actor):
    if status not in StudentLeadStatus.values:
        raise DRFValidationError(
            {"status": "Nieznany status zapytania."}, code="unknown_lead_status"
        )
    # A stale second tab resending the current state must not take over the first handling.
    if lead.status == status:
        return lead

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
    """Erase one inquiry at the request of the person who left it.

    The retention window answers how long we may keep this if nobody asks, which says nothing about somebody who does.
    """
    lead.delete()
