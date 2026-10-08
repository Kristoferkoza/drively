"""A school opens theory for its own learner, for a while and with a reason: an entitlement
with no end is an unpaid subscription, and one with no reason explains nothing later.
"""

from datetime import date, datetime, timedelta

import pytest
from django.urls import reverse
from django.utils import timezone

from apps.payments.choices import (
    PaymentEntitlementGrantSource,
    PaymentEntitlementStatus,
)
from apps.payments.constants import THEORY_ACCESS_ENTITLEMENT
from apps.payments.entitlements import grant_manual_entitlement, user_has_theory_access
from apps.payments.models import PaymentEntitlement
from apps.schools.models import CourseEnrollmentStatus
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_enrollment, create_membership, create_school, create_user

pytestmark = pytest.mark.django_db


def _learner(school, email="kursantka@example.com"):
    learner = create_user(email)
    enrollment = create_enrollment(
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


def test_a_second_grant_moves_the_end_instead_of_adding_a_row():
    school = create_school("OSK Drugie Nadanie")
    learner, enrollment = _learner(school)
    office = _office(school)
    later = timezone.now() + timedelta(days=60)

    first = _grant(office, school, enrollment)
    second = _grant(
        office, school, enrollment, expiresAt=later.isoformat(), reason="Dopłata za drugi miesiąc"
    )

    assert first.status_code == 201
    assert second.status_code == 201
    # `get` is the assertion: a second active row raises instead of passing.
    active = PaymentEntitlement.objects.get(
        user=learner,
        code=THEORY_ACCESS_ENTITLEMENT,
        status=PaymentEntitlementStatus.ACTIVE,
        grant_source=PaymentEntitlementGrantSource.SCHOOL,
        metadata__sourceId=str(school.uuid),
    )
    assert abs((active.expires_at - later).total_seconds()) < 2
    assert active.grant_reason == "Dopłata za drugi miesiąc"


def test_the_learner_card_says_until_when_the_school_opened_theory():
    school = create_school("OSK Karta Teorii")
    _learner_user, enrollment = _learner(school)
    office = _office(school)
    ends = timezone.now() + timedelta(days=14)
    detail_url = reverse("school-student-detail", args=[school.uuid, enrollment.uuid])
    client = authenticated_client(office.user)

    before = client.get(detail_url)
    _grant(office, school, enrollment, expiresAt=ends.isoformat())
    during = client.get(detail_url)
    _revoke(office, school, enrollment)
    after = client.get(detail_url)

    assert before.data["theoryAccessUntil"] is None
    until = datetime.fromisoformat(during.data["theoryAccessUntil"])
    assert abs((until - ends).total_seconds()) < 2
    assert after.data["theoryAccessUntil"] is None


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


@pytest.mark.parametrize(
    ("days_from_today", "status"),
    [(-1, 400), (0, 201), (1, 201)],
    ids=["yesterday", "today", "tomorrow"],
)
def test_access_cannot_end_before_now(days_from_today, status):
    school = create_school("OSK Wczoraj")
    _learner_user, enrollment = _learner(school)
    office = _office(school)
    day = timezone.localdate() + timedelta(days=days_from_today)

    # The panel sends the end of the chosen day, so today still runs until midnight.
    response = _grant(office, school, enrollment, expiresAt=f"{day.isoformat()}T23:59:59")

    assert response.status_code == status
    if status == 400:
        assert response.json()["expiresAt"][0] == (
            "Data końca dostępu minęła. Wybierz dzisiejszy albo późniejszy dzień."
        )
        assert not PaymentEntitlement.objects.exists()


def test_access_ending_a_minute_ago_is_refused():
    school = create_school("OSK Minuta")
    _learner_user, enrollment = _learner(school)
    office = _office(school)

    response = _grant(
        office,
        school,
        enrollment,
        expiresAt=(timezone.now() - timedelta(minutes=1)).isoformat(),
    )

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


def _revoke(office, school, enrollment):
    return authenticated_client(office.user).delete(
        reverse("school-student-theory-access", args=[school.uuid, enrollment.uuid]),
    )


def test_the_office_takes_back_the_access_it_opened():
    """The grant used to be one-way: a mistyped date or a learner who
    walked away needed somebody in Django admin."""
    school = create_school("OSK Cofniecie")
    learner, enrollment = _learner(school)
    office = _office(school)
    _grant(office, school, enrollment)
    assert user_has_theory_access(learner)

    response = _revoke(office, school, enrollment)

    assert response.status_code == 200
    assert response.data["revokedCount"] == 1
    assert not user_has_theory_access(learner)


def test_taking_one_school_s_grant_back_leaves_the_bought_access_alone():
    """The learner may hold the same code from a checkout or a promotion, and a
    school undoing its own act must not reach those."""
    school = create_school("OSK Tylko Swoje")
    learner, enrollment = _learner(school)
    office = _office(school)
    _grant(office, school, enrollment)
    bought = grant_manual_entitlement(
        user=learner,
        code=THEORY_ACCESS_ENTITLEMENT,
        label="Dostęp kupiony",
        expires_at=timezone.now() + timedelta(days=90),
        grant_source=PaymentEntitlementGrantSource.CHECKOUT,
    )

    response = _revoke(office, school, enrollment)

    assert response.status_code == 200
    assert response.data["revokedCount"] == 1
    bought.refresh_from_db()
    assert bought.status == PaymentEntitlementStatus.ACTIVE
    # The one the learner paid for still stands, so access does too.
    assert user_has_theory_access(learner)


def test_another_school_s_grant_is_not_this_school_s_to_take_back():
    """Two schools can open theory for one learner, and each may only undo its
    own row. The grant source alone would not tell them apart."""
    ours = create_school("OSK Nasza Teoria")
    theirs = create_school("OSK Obca Teoria")
    learner, enrollment = _learner(ours)
    their_enrollment = create_enrollment(
        user=learner,
        school=theirs,
        category="B",
        status=CourseEnrollmentStatus.ACTIVE,
        started_at=date(2026, 1, 10),
    )
    our_office = _office(ours, "our-office@example.com")
    their_office = _office(theirs, "their-office@example.com")
    _grant(our_office, ours, enrollment)
    _grant(their_office, theirs, their_enrollment)

    response = _revoke(our_office, ours, enrollment)

    assert response.status_code == 200
    assert response.data["revokedCount"] == 1
    assert user_has_theory_access(learner)
    assert (
        PaymentEntitlement.objects.filter(
            user=learner,
            status=PaymentEntitlementStatus.ACTIVE,
            metadata__sourceId=str(theirs.uuid),
        ).count()
        == 1
    )


def test_nothing_to_take_back_says_so_instead_of_pretending():
    school = create_school("OSK Bez Nadania")
    _learner_user, enrollment = _learner(school)
    office = _office(school)

    response = _revoke(office, school, enrollment)

    assert response.status_code == 200
    assert response.data["revokedCount"] == 0


def test_reading_the_roster_is_not_enough_to_take_theory_back():
    school = create_school("OSK Cofniecie Uprawnienia")
    _learner_user, enrollment = _learner(school)
    office = _office(school)
    _grant(office, school, enrollment)
    instructor = _office(school, "instructor-revoke@example.com", INSTRUCTOR_WORK_PERMISSIONS)

    response = _revoke(instructor, school, enrollment)

    assert response.status_code == 403
    assert PaymentEntitlement.objects.filter(status=PaymentEntitlementStatus.ACTIVE).count() == 1
