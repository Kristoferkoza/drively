"""PANEL-03. From a school's invitation to a learner who can sign in.

Two locks stand between a school-entered account and its owner: no usable
password, and no verified address. A password reset removes only the first, and
sign-in refuses on the second, which is why an invitation is its own thing
rather than a reset with different wording.
"""

from datetime import date

import pytest
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from apps.schools.models import CourseEnrollment, CourseEnrollmentStatus
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from apps.schools.services.student_enrollment import ensure_learner_account
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user

pytestmark = pytest.mark.django_db

PASSWORD = "PierwszeHaslo123!"


def _entered_learner(school, email="wprowadzona@example.com"):
    """A learner the school entered: no password, no verified address."""
    learner = ensure_learner_account(email=email, first_name="Lena", last_name="Wprowadzona")
    enrollment = CourseEnrollment.objects.create(
        user=learner,
        school=school,
        category="B",
        status=CourseEnrollmentStatus.ACTIVE,
        started_at=date(2026, 1, 10),
    )
    return learner, enrollment


def _office(school, email="office@example.com", permissions=None):
    return create_membership(
        create_user(email),
        school,
        permissions if permissions is not None else MANAGER_WORK_PERMISSIONS,
    )


def _invite(office, school, enrollment):
    return authenticated_client(office.user).post(
        reverse("school-student-invitation", args=[school.uuid, enrollment.uuid])
    )


def test_the_invitation_carries_an_account_all_the_way_to_signed_in(settings):
    settings.EMAIL_DEBUG_LINKS = True
    school = create_school("OSK Zaproszenie")
    learner, enrollment = _entered_learner(school)
    office = _office(school)

    invited = _invite(office, school, enrollment)
    assert invited.status_code == 200

    uid, token = invited.data["debugInvitationUrl"].rstrip("/").split("/")[-2:]
    client = APIClient()
    accepted = client.post(
        reverse("auth-school-invitation-accept"),
        {
            "uid": uid,
            "token": token,
            "newPassword": PASSWORD,
            "confirmPassword": PASSWORD,
        },
        format="json",
    )
    assert accepted.status_code == 204

    # The criterion the row states, and the part a password reset alone never
    # reached: the account signs in, with nobody having touched Django admin.
    signed_in = client.post(
        reverse("token-obtain-pair"),
        {"email": learner.email, "password": PASSWORD},
        format="json",
    )
    assert signed_in.status_code == 200
    assert signed_in.data.get("access")

    learner.refresh_from_db()
    assert learner.email_verified_at is not None


def test_a_school_cannot_send_a_link_for_an_account_somebody_already_uses(settings):
    settings.EMAIL_DEBUG_LINKS = True
    school = create_school("OSK Cudze konto")
    learner, enrollment = _entered_learner(school)
    office = _office(school)
    learner.set_password(PASSWORD)
    learner.save(update_fields=["password"])

    response = _invite(office, school, enrollment)

    # Once the account is somebody's, "my learner" must stop being a lever on
    # their login. From here the ordinary reset belongs to them, not to us.
    assert response.status_code == 400
    assert "debugInvitationUrl" not in response.data


def test_an_account_used_only_through_google_is_protected_too(settings):
    settings.EMAIL_DEBUG_LINKS = True
    school = create_school("OSK Google")
    learner, enrollment = _entered_learner(school)
    office = _office(school)
    # Signing in with Google leaves no usable password, so the guard cannot
    # rest on that alone. Social sign-up marks the address verified instead
    # (`social_auth.py`), and that is the half this leans on. If the two ever
    # come apart, a school could send a password link to somebody who has been
    # using the account for months.
    learner.email_verified_at = timezone.now()
    learner.save(update_fields=["email_verified_at"])
    assert not learner.has_usable_password()

    response = _invite(office, school, enrollment)

    assert response.status_code == 400


def test_reading_the_roster_is_not_enough_to_invite():
    school = create_school("OSK Uprawnienia")
    _learner, enrollment = _entered_learner(school)
    instructor = _office(school, "instructor@example.com", INSTRUCTOR_WORK_PERMISSIONS)

    response = _invite(instructor, school, enrollment)

    assert response.status_code == 403


def test_a_learner_of_another_school_is_not_found():
    school = create_school("OSK Nasza")
    other = create_school("OSK Obca")
    _learner, enrollment = _entered_learner(other)
    office = _office(school)

    response = _invite(office, school, enrollment)

    assert response.status_code == 404
