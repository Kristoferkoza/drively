"""PANEL-04. A school opens theory for its own learner, for a while.

Theory access could only be born from a paid checkout, a promotion code, the
demo seed, or somebody typing it into Django admin. With payments switched off
the school had no way to hand over the thing it had already sold offline.

The grant is temporary and explained on purpose: an entitlement with no end is
a subscription nobody agreed to pay for, and one with no reason is a row a
colleague finds a year later with nothing to go on.
"""

from datetime import date, timedelta

import pytest
from django.urls import reverse
from django.utils import timezone

from apps.payments.choices import (
    PaymentEntitlementGrantSource,
    PaymentEntitlementStatus,
)
from apps.payments.constants import THEORY_ACCESS_ENTITLEMENT
from apps.payments.entitlements import user_has_theory_access
from apps.payments.models import PaymentEntitlement
from apps.schools.models import CourseEnrollment, CourseEnrollmentStatus
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user

pytestmark = pytest.mark.django_db


def _learner(school, email="kursantka@example.com"):
    learner = create_user(email)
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


def _grant(office, school, enrollment, **overrides):
    payload = {
        "expiresAt": (timezone.now() + timedelta(days=30)).isoformat(),
        "reason": "Kurs opłacony gotówką w biurze",
        **overrides,
    }
    return authenticated_client(office.user).post(
        reverse("school-student-theory-access", args=[school.uuid, enrollment.uuid]),
        payload,
        format="json",
    )


def test_the_office_opens_theory_and_the_learner_has_it():
    school = create_school("OSK Teoria")
    learner, enrollment = _learner(school)
    office = _office(school)
    assert not user_has_theory_access(learner)

    response = _grant(office, school, enrollment)

    assert response.status_code == 201
    # The criterion the row states: the action in the panel produces access the
    # learner actually holds, not a row somebody still has to interpret.
    assert user_has_theory_access(learner)


def test_the_grant_says_who_gave_it_and_why():
    school = create_school("OSK Ślad")
    learner, enrollment = _learner(school)
    office = _office(school)

    _grant(office, school, enrollment, reason="Zaliczka wpłacona przelewem")

    entitlement = PaymentEntitlement.objects.get(user=learner, code=THEORY_ACCESS_ENTITLEMENT)
    assert entitlement.grant_source == PaymentEntitlementGrantSource.SCHOOL
    assert entitlement.granted_by_id == office.user.id
    assert entitlement.grant_reason == "Zaliczka wpłacona przelewem"
    assert entitlement.status == PaymentEntitlementStatus.ACTIVE
    # The school outlives the person who clicked, and a deactivated account
    # stops answering "who opened this".
    assert entitlement.metadata["sourceId"] == str(school.uuid)


def test_access_ends_on_the_day_the_office_chose():
    school = create_school("OSK Termin")
    learner, enrollment = _learner(school)
    office = _office(school)
    ends = timezone.now() + timedelta(days=7)

    _grant(office, school, enrollment, expiresAt=ends.isoformat())

    entitlement = PaymentEntitlement.objects.get(user=learner)
    assert entitlement.expires_at is not None
    assert abs((entitlement.expires_at - ends).total_seconds()) < 2


def test_a_grant_without_an_end_or_a_reason_is_refused():
    school = create_school("OSK Bezterminowo")
    _learner_user, enrollment = _learner(school)
    office = _office(school)

    without_end = authenticated_client(office.user).post(
        reverse("school-student-theory-access", args=[school.uuid, enrollment.uuid]),
        {"reason": "bo tak"},
        format="json",
    )
    without_reason = _grant(office, school, enrollment, reason="")

    # Access with no end is a subscription the school never agreed to pay for.
    assert without_end.status_code == 400
    assert without_reason.status_code == 400
    assert not PaymentEntitlement.objects.exists()


def test_a_grant_reaching_past_a_year_is_refused():
    school = create_school("OSK Do Emerytury")
    _learner_user, enrollment = _learner(school)
    office = _office(school)

    response = _grant(
        office,
        school,
        enrollment,
        expiresAt=(timezone.now() + timedelta(days=400)).isoformat(),
    )

    # One keystroke turns 2027 into 2207 in a segmented date field, and nothing
    # downstream would ever question a hundred years of free theory.
    assert response.status_code == 400
    assert not PaymentEntitlement.objects.exists()


def test_reading_the_roster_is_not_enough_to_open_theory():
    school = create_school("OSK Uprawnienia")
    _learner_user, enrollment = _learner(school)
    instructor = _office(school, "instructor@example.com", INSTRUCTOR_WORK_PERMISSIONS)

    response = _grant(instructor, school, enrollment)

    assert response.status_code == 403
    assert not PaymentEntitlement.objects.exists()


def test_a_learner_of_another_school_is_not_found():
    school = create_school("OSK Nasza")
    other = create_school("OSK Obca")
    _learner_user, enrollment = _learner(other)
    office = _office(school)

    response = _grant(office, school, enrollment)

    assert response.status_code == 404
    assert not PaymentEntitlement.objects.exists()
