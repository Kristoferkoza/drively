"""The training contract between the school and the student: never claimed legally verified,
with financial terms from the instalment schedule so the two cannot disagree.
"""

from datetime import date

import pytest

from apps.schools.models import (
    CourseInstallment,
)
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

CONTRACT_URL = "/api/v1/schools/memberships/{uuid}/students/{enrollment}/contract/"


def _client(school, slug, permissions):
    membership = create_membership(
        create_user(f"contract-{slug}-{school.pk}@example.com"),
        school,
        permissions,
        categories=["B"],
    )
    return authenticated_client(membership.user)


def _enrollment(school, slug):
    return create_enrollment(
        user=create_user(
            f"contract-student-{slug}-{school.pk}@example.com",
            first_name="Ola",
            last_name="Kursantka",
            birth_date=date(2003, 4, 2),
        ),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        theory_required=26,
        first_aid_required=4,
        total_price=3300,
    )


def test_the_contract_states_the_parties_the_course_and_the_price():
    school = create_school("OSK Umowa")
    client = _client(school, "manager", MANAGER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "a")

    response = client.get(CONTRACT_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    assert response.status_code == 200
    assert response.data["school"]["name"] == "OSK Umowa"
    assert response.data["student"]["fullName"] == "Ola Kursantka"
    assert response.data["course"]["totalPrice"] == 3300
    # First aid is stated beside theory, not hidden inside it.
    assert response.data["course"]["theoryRequired"] == 26
    assert response.data["course"]["firstAidRequired"] == 4
    # Never claims a legal review nobody has done.
    assert "wzór roboczy v2" in response.data["templateVersion"]
    assert response.data["template"]["sections"][-2]["key"] == "conclusion"


def test_the_payment_terms_come_from_the_agreed_instalments():
    school = create_school("OSK Umowa Raty")
    client = _client(school, "manager", MANAGER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "b")
    CourseInstallment.objects.create(
        enrollment=enrollment, amount=1200, due_on=date(2026, 2, 1), note="Zaliczka"
    )

    response = client.get(CONTRACT_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    assert len(response.data["installments"]) == 1
    assert response.data["installments"][0]["note"] == "Zaliczka"
    # The same coverage the instalment card states, so the two cannot disagree.
    assert response.data["scheduledAmount"] == 1200
    assert response.data["unscheduledAmount"] == 3300 - 1200


def test_without_a_schedule_the_contract_stays_silent_about_instalments():
    """Inventing terms nobody agreed to would be worse than saying nothing."""
    school = create_school("OSK Umowa Bez Rat")
    client = _client(school, "manager", MANAGER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "c")

    response = client.get(CONTRACT_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    assert response.data["installments"] == []


def test_an_instructor_does_not_reach_the_contract():
    school = create_school("OSK Umowa Uprawnienia")
    client = _client(school, "instructor", INSTRUCTOR_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "d")

    response = client.get(CONTRACT_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    assert response.status_code in (403, 404)


def test_the_contract_informs_about_data_processing_instead_of_asking_consent():
    """Not consent: the register and the reports to the starosta are the basis, and consent would
    suggest an erasure right that art. 17 ust. 3 lit. b rules out.
    """
    school = create_school("OSK Umowa RODO")
    client = _client(school, "manager", MANAGER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "e")

    response = client.get(CONTRACT_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    points = " ".join(response.data["privacyNoticePoints"])
    assert "art. 6 ust. 1 lit. c" in points
    assert "art. 17 ust. 3 lit. b" in points
    assert "10 lat" in points
    assert response.data["privacyNoticeVersion"]
