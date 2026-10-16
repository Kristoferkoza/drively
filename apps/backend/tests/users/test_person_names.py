"""A first or last name keeps out invisible control characters on every path that types one."""

import pytest
from django.urls import reverse

from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.schools.serializers.student_leads import StudentLeadCreateSerializer
from apps.schools.serializers.students import SchoolStudentEnrollmentCreateSerializer
from apps.users.serializers.auth import RegisterSerializer
from apps.users.serializers.profile import UserSerializer
from apps.users.serializers.social_auth import SocialAuthOnboardingCompleteSerializer
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user

pytestmark = pytest.mark.django_db

REFUSAL = ["Usuń z tego pola niewidoczne znaki sterujące."]
# Right-to-left override, zero-width space, a tab: each invisible in a list of names.
REVERSED = f"CHAOS{chr(0x202E)}abc"
HIDDEN = [REVERSED, f"Nowak{chr(0x200B)}", "Jan\tNowak"]


@pytest.mark.parametrize(
    "serializer",
    [
        SchoolStudentEnrollmentCreateSerializer,
        RegisterSerializer,
        UserSerializer,
        SocialAuthOnboardingCompleteSerializer,
    ],
    ids=["panel", "registration", "profile", "social"],
)
@pytest.mark.parametrize("value", HIDDEN, ids=["rtl-override", "zero-width", "tab"])
def test_every_name_field_refuses_a_hidden_character(serializer, value):
    payload = serializer(data={"firstName": value, "lastName": value})

    assert not payload.is_valid()
    assert payload.errors["firstName"] == REFUSAL
    assert payload.errors["lastName"] == REFUSAL


@pytest.mark.parametrize("value", HIDDEN, ids=["rtl-override", "zero-width", "tab"])
def test_an_anonymous_inquiry_cannot_put_a_hidden_character_in_the_panel(value):
    payload = StudentLeadCreateSerializer(data={"name": value})

    assert not payload.is_valid()
    assert payload.errors["name"] == REFUSAL


def test_a_name_with_letters_from_any_alphabet_passes():
    payload = UserSerializer(
        data={"firstName": "Zoë", "lastName": "O'Neill-Łęcka Шевченко"}, partial=True
    )

    assert payload.is_valid(), payload.errors


def test_the_panel_refuses_a_learner_name_that_reverses_the_list():
    school = create_school("OSK Nazwiska")
    office = create_membership(create_user("biuro@example.com"), school, MANAGER_WORK_PERMISSIONS)

    response = authenticated_client(office.user).post(
        reverse("school-student-enrollment-create", args=[school.uuid]),
        {"email": "kursant@example.com", "firstName": "Jan", "lastName": REVERSED},
        format="json",
    )

    assert response.status_code == 400
    assert response.data["lastName"] == REFUSAL
    assert response.data["codes"]["lastName"] == ["control_character"]
