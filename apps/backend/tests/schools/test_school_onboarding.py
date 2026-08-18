"""Turning a qualified lead into a school account (L26-SUPPLY-05).

The subject is not "does it write four rows". It is the two things that were
easy to get wrong when a person typed those rows by hand: the school must come
out unverified, and a half-done conversion must leave nothing behind.
"""

import pytest

from apps.schools.models import (
    DrivingSchool,
    SchoolLead,
    SchoolLeadCity,
    SchoolLeadDeclineReason,
    SchoolLeadInstructorCount,
    SchoolLeadStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from apps.schools.services.school_onboarding import (
    SchoolOnboardingError,
    create_school_account_from_lead,
)
from tests.helpers.api import authenticated_client
from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db


def _lead(**overrides):
    fields = {
        "school_name": "OSK Prawy Pas",
        "city": SchoolLeadCity.TORUN,
        "contact_name": "Anna Kowalska",
        "phone": "600100200",
        "email": "anna@prawypas.pl",
        "instructor_count": SchoolLeadInstructorCount.SMALL,
        "contact_consent": True,
        "status": SchoolLeadStatus.COMMITTED,
    }
    fields.update(overrides)
    return SchoolLead.objects.create(**fields)


def test_a_committed_lead_becomes_a_school_owned_by_its_contact():
    owner = create_user("anna@prawypas.pl")
    lead = _lead()

    school = create_school_account_from_lead(lead, actor=owner)

    membership = SchoolStaffMembership.objects.get(school=school, user=owner)
    assert membership.status == SchoolStaffMembershipStatus.ACTIVE
    assert membership.permissions["canManageLessons"] is True
    lead.refresh_from_db()
    assert lead.status == SchoolLeadStatus.ONBOARDED
    assert lead.created_school == school


def test_the_new_school_cannot_sell_until_its_register_entry_is_verified():
    """The gate SUPPLY-06 owns, and the field a hand-made school forgot."""
    create_user("anna@prawypas.pl")

    school = create_school_account_from_lead(_lead())

    assert school.is_registry_verified is False
    assert school.registry_verified_at is None


def test_the_city_typed_into_an_other_lead_reaches_the_school():
    create_user("anna@prawypas.pl")
    lead = _lead(city=SchoolLeadCity.OTHER, city_other="Grudziądz")

    school = create_school_account_from_lead(lead)

    assert school.city == "Grudziądz"


def test_a_contact_without_an_account_is_refused_with_what_to_do():
    lead = _lead()

    with pytest.raises(SchoolOnboardingError) as error:
        create_school_account_from_lead(lead)

    assert "anna@prawypas.pl" in str(error.value)
    assert not DrivingSchool.objects.filter(name="OSK Prawy Pas").exists()
    lead.refresh_from_db()
    assert lead.status == SchoolLeadStatus.COMMITTED


def test_a_lead_that_already_has_an_account_is_not_converted_twice():
    create_user("anna@prawypas.pl")
    lead = _lead()
    create_school_account_from_lead(lead)

    with pytest.raises(SchoolOnboardingError):
        create_school_account_from_lead(lead)

    assert DrivingSchool.objects.filter(name="OSK Prawy Pas").count() == 1


@pytest.mark.parametrize(
    ("status", "extra"),
    [
        # A declined lead carries its reason, the model enforces that with a
        # check constraint, so the fixture has to respect it too.
        (SchoolLeadStatus.DECLINED, {"decline_reason": SchoolLeadDeclineReason.COMMISSION}),
        (SchoolLeadStatus.UNRESPONSIVE, {}),
    ],
)
def test_a_closed_lead_is_refused_rather_than_quietly_reopened(status, extra):
    create_user("anna@prawypas.pl")
    lead = _lead(status=status, **extra)

    with pytest.raises(SchoolOnboardingError):
        create_school_account_from_lead(lead)

    assert not DrivingSchool.objects.filter(name="OSK Prawy Pas").exists()


def test_the_owner_reaches_the_panel_without_anyone_touching_the_database():
    """The row's own acceptance criterion, end to end.

    Everything between the enquiry and a working panel happens through the
    product: the contact registers with the ordinary public form, the team runs
    one action, and the school is there when they next ask what they belong to.
    Nothing is typed into a table by hand.
    """
    owner = create_user("anna@prawypas.pl")
    school = create_school_account_from_lead(_lead())

    response = authenticated_client(owner).get("/api/v1/schools/connections/")

    assert response.status_code == 200
    affiliations = response.data["instructorAffiliations"]
    assert [entry["name"] for entry in affiliations] == [school.name]
