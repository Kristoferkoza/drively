"""The office enters a learner's birth date, which decides the guardian consent, and only
fills a gap: a date the account already has belongs to its owner."""

from datetime import date

import pytest
from django.urls import reverse
from django.utils import timezone

from apps.schools.models import CourseDocument, CourseDocumentType, SchoolCourseOffer
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    get_category,
)

pytestmark = pytest.mark.django_db


def _born_years_ago(years):
    today = timezone.localdate()
    return date(today.year - years, today.month, min(today.day, 28))


def _office_and_offer(name, permissions=MANAGER_WORK_PERMISSIONS):
    school = create_school(name)
    office = create_membership(
        create_user(f"office-{school.uuid.hex[:8]}@example.com"), school, permissions
    )
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=get_category("B"),
        name="Kurs standardowy",
        base_price=4200,
        theory_hours=30,
        practice_hours=30,
    )
    return school, authenticated_client(office.user), offer


def _enrol(client, school, offer, email="mloda.kursantka@example.com", **fields):
    return client.post(
        reverse("school-student-enrollment-create", args=[school.uuid]),
        {
            "email": email,
            "firstName": "Ola",
            "lastName": "Młoda",
            "offerUuid": str(offer.uuid),
            "totalPrice": 3800,
            **fields,
        },
        format="json",
    )


def _card_url(school, enrollment):
    return f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/"


def _asks_for_guardian_consent(enrollment):
    return CourseDocument.objects.filter(
        enrollment=enrollment, type=CourseDocumentType.GUARDIAN_CONSENT
    ).exists()


def test_a_seventeen_year_old_entered_by_the_office_gets_the_guardian_consent_item():
    school, client, offer = _office_and_offer("OSK Siedemnastolatek")

    response = _enrol(client, school, offer, birthDate=_born_years_ago(17).isoformat())

    assert response.status_code == 201
    card = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/students/{response.data['uuid']}/"
    )
    assert card.data["birthDate"] == _born_years_ago(17).isoformat()
    readiness = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/students/{response.data['uuid']}/readiness/"
    )
    assert readiness.data["guardianConsentRequired"] is True
    assert any(
        document["type"] == CourseDocumentType.GUARDIAN_CONSENT
        for document in readiness.data["documents"]
    )


def test_an_eighteen_year_old_entered_by_the_office_gets_no_guardian_consent_item():
    school, client, offer = _office_and_offer("OSK Osiemnastolatek")

    response = _enrol(client, school, offer, birthDate=_born_years_ago(18).isoformat())

    assert response.status_code == 201
    readiness = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/students/{response.data['uuid']}/readiness/"
    )
    assert readiness.data["guardianConsentRequired"] is False


def test_the_office_cannot_replace_a_birth_date_the_account_already_has():
    school, client, offer = _office_and_offer("OSK Inna Data")
    learner = create_user("znana@example.com", birth_date=date(2001, 5, 5))
    create_enrollment(user=learner, school=school, category="B", started_at=date(2026, 1, 10))

    response = _enrol(client, school, offer, email=learner.email, birthDate="2009-05-05")

    assert response.status_code == 400
    assert "birth_date_conflict" in str(response.data["codes"])
    learner.refresh_from_db()
    assert learner.birth_date == date(2001, 5, 5)
    assert learner.course_enrollments.count() == 1


def test_the_office_fills_a_missing_birth_date_on_a_learner_it_already_has():
    school, client, offer = _office_and_offer("OSK Brak Daty")
    learner = create_user("bez-daty@example.com")
    create_enrollment(user=learner, school=school, category="B", started_at=date(2026, 1, 10))

    response = _enrol(client, school, offer, email=learner.email, birthDate="2001-05-05")

    assert response.status_code == 201
    learner.refresh_from_db()
    assert learner.birth_date == date(2001, 5, 5)


def test_the_card_fills_a_missing_birth_date_and_the_course_gains_guardian_consent():
    school, client, _offer = _office_and_offer("OSK Karta Daty")
    enrollment = create_enrollment(
        user=create_user("karta@example.com"),
        school=school,
        category="B",
        started_at=date(2026, 1, 10),
    )
    assert not _asks_for_guardian_consent(enrollment)

    response = client.patch(
        _card_url(school, enrollment),
        {"birthDate": _born_years_ago(17).isoformat()},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["birthDate"] == _born_years_ago(17).isoformat()
    assert _asks_for_guardian_consent(enrollment)


def test_the_card_refuses_to_replace_a_birth_date():
    school, client, _offer = _office_and_offer("OSK Karta Druga Data")
    enrollment = create_enrollment(
        user=create_user("karta-dwa@example.com"),
        school=school,
        category="B",
        started_at=date(2026, 1, 10),
    )
    client.patch(_card_url(school, enrollment), {"birthDate": "2001-05-05"}, format="json")

    response = client.patch(
        _card_url(school, enrollment), {"birthDate": "2002-06-06"}, format="json"
    )

    assert response.status_code == 400
    assert "birth_date_conflict" in str(response.data["codes"])
    enrollment.user.refresh_from_db()
    assert enrollment.user.birth_date == date(2001, 5, 5)


def test_reading_the_roster_is_not_enough_to_set_a_birth_date():
    school, client, _offer = _office_and_offer(
        "OSK Tylko Odczyt", permissions=INSTRUCTOR_WORK_PERMISSIONS
    )
    enrollment = create_enrollment(
        user=create_user("odczyt@example.com"),
        school=school,
        category="B",
        started_at=date(2026, 1, 10),
    )

    response = client.patch(
        _card_url(school, enrollment), {"birthDate": "2001-05-05"}, format="json"
    )

    assert response.status_code == 403
    enrollment.user.refresh_from_db()
    assert enrollment.user.birth_date is None


def test_another_schools_learner_is_not_found():
    school, client, _offer = _office_and_offer("OSK Własna")
    other_school = create_school("OSK Cudza")
    enrollment = create_enrollment(
        user=create_user("cudzy@example.com"),
        school=other_school,
        category="B",
        started_at=date(2026, 1, 10),
    )

    response = client.patch(
        _card_url(school, enrollment), {"birthDate": "2001-05-05"}, format="json"
    )

    assert response.status_code == 404
    enrollment.user.refresh_from_db()
    assert enrollment.user.birth_date is None
