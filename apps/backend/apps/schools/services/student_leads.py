"""Learner inquiries to a school (L26-MKT-01)."""

from django.utils import timezone
from rest_framework.exceptions import ValidationError as DRFValidationError

from apps.licensing.models import LicenseCategory

from ..models import StudentLead, StudentLeadStatus
from ..presenters.users import get_user_display_name


def create_student_lead(school, *, name, category_code, phone="", email="", message=""):
    """Store one inquiry for ``school``.

    The category is resolved from its code rather than trusted as text: the
    panel groups inquiries by it and a free-form "kat b" would quietly become
    its own group.
    """
    category = LicenseCategory.objects.filter(code__iexact=category_code).first()
    if category is None:
        raise DRFValidationError({"category": "Nie znamy takiej kategorii prawa jazdy."})

    return StudentLead.objects.create(
        school=school,
        category=category,
        name=name,
        phone=phone or "",
        email=email or "",
        message=message or "",
    )


def build_student_lead_list(membership, *, include_closed=False) -> dict:
    leads = StudentLead.objects.filter(school=membership.school).select_related(
        "category", "handled_by"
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
        }
        for lead in leads
    ]

    return {
        "leads": rows,
        "newCount": sum(1 for row in rows if row["status"] == StudentLeadStatus.NEW),
    }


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
