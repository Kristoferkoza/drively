from ..models import StudentLead, StudentLeadStatus
from ..presenters.users import get_user_display_name
from .branch_scope import apply_branch_scope_or_unfiled


def get_student_leads(membership):
    """The inquiries ``membership`` may read and handle: one queryset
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
