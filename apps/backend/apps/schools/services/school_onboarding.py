"""Turning a qualified school lead into an account somebody can log into.

Until now this was four objects hand-crafted in Django admin: the school, the
user, the membership, and the lead's own status. Four is enough to forget one,
and the one people forget is ``is_registry_verified``, which is the gate that
keeps an unverified school out of search and out of selling (SUPPLY-06). So it
becomes one action that either does all of it or none of it.

**It deliberately does not create the user account.** Owner's ruling of
2026-08-18: the form takes an enquiry and the team creates the account, and the
team has no way to deliver a password, because buying a transactional mail
provider was deferred with ``L26-ONB-02``. Inventing one here would mean either
mailing a secret through a channel we do not have, or printing a password in an
admin page for someone to copy by hand. Both are worse than the alternative,
which already works: the person registers through the ordinary public form, and
this action attaches the school to the account they already have. Nothing new
touches authentication.

The school is created unverified on purpose. Verification of the OSK register
entry is ``L26-SUPPLY-06`` and belongs to a different pair of eyes than the one
that qualified the lead.
"""

from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone

from apps.common.db_scope import global_scope

from ..models import (
    DrivingSchool,
    SchoolLeadStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from ..models.choices import SchoolStaffDataScope
from ..permissions import OWNER_WORK_PERMISSIONS


class SchoolOnboardingError(Exception):
    """The lead cannot become an account yet, and the message says what to do."""


def _find_owner(email):
    return get_user_model().objects.filter(email__iexact=email).first()


@transaction.atomic
def create_school_account_from_lead(lead, *, actor=None):
    """Create the school for ``lead`` and make its contact the owner.

    Returns the school. Raises ``SchoolOnboardingError`` with a sentence the
    person running it can act on, rather than leaving half of it behind.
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
    # writes a membership before any school scope exists (L26-SEC-09).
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
