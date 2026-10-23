"""Turning a qualified school lead into an account somebody can log into.

One action rather than four objects by hand, because the one people forget is the verification gate. It does not create the user account: there is no channel to deliver a password, so the person registers publicly and this attaches the school.
"""

from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone

from apps.common.db_scope import global_scope

from ..models import (
    DrivingSchool,
    SchoolLeadStatus,
    SchoolStaffDataScope,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from ..permissions import OWNER_WORK_PERMISSIONS


class SchoolOnboardingError(Exception):
    """The lead cannot become an account yet, and the message says what to do."""


def _find_owner(email):
    User = get_user_model()
    return User.objects.filter(email__iexact=User.objects.normalize_email(email)).first()


@transaction.atomic
def create_school_account_from_lead(lead, *, actor=None):
    """Create the school for ``lead`` and make its contact the owner.

    Raises with a sentence the person running it can act on, rather than leaving half.
    """
    if lead.status == SchoolLeadStatus.ONBOARDED:
        raise SchoolOnboardingError(
            f"Zgłoszenie {lead.school_name} ma już założone konto. " "Nie zakładam drugiego."
        )
    if lead.status in (SchoolLeadStatus.DECLINED, SchoolLeadStatus.UNRESPONSIVE):
        raise SchoolOnboardingError(
            f"Zgłoszenie {lead.school_name} jest zamknięte "
            f"({lead.get_status_display()}). Zmień status, jeśli szkoła wraca."
        )

    # Creating a tenant is an operator action by definition: it reads users and
    # writes a membership before any school scope exists.
    with global_scope():
        owner = _find_owner(lead.email)
        if owner is None:
            raise SchoolOnboardingError(
                f"Nie ma konta na adres {lead.email}. Poproś osobę kontaktową, "
                "żeby najpierw założyła zwykłe konto na stronie, albo popraw "
                "adres w zgłoszeniu. Konta nie zakładam za nią, bo nie ma czym "
                "przekazać hasła."
            )

        school = DrivingSchool.objects.create(
            name=lead.school_name,
            city=lead.city_label,
            phone=lead.phone,
            email=lead.email,
        )
        SchoolStaffMembership.objects.create(
            user=owner,
            school=school,
            permissions=dict(OWNER_WORK_PERMISSIONS),
            # The person who just created the school is the one it belongs to.
            data_scope=SchoolStaffDataScope.SCHOOL,
            status=SchoolStaffMembershipStatus.ACTIVE,
        )

    lead.status = SchoolLeadStatus.ONBOARDED
    lead.status_changed_at = timezone.now()
    lead.status_changed_by = actor
    lead.created_school = school
    lead.save(
        update_fields=[
            "status",
            "status_changed_at",
            "status_changed_by",
            "created_school",
            "updated_at",
        ]
    )
    return school
