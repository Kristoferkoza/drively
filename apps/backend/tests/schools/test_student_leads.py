"""L26-MKT-01 - a learner asks one school a question without enrolling.

Two halves that must not blur into one another: the intake is open to a person
with no account, and the queue is readable only by the school the question was
addressed to.
"""

import pytest
from django.core.cache import cache
from rest_framework.test import APIClient

from apps.schools.models import SchoolStaffMembership, StudentLead, StudentLeadStatus
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db

PUBLIC_URL = "/api/v1/schools/public/{uuid}/leads/"
PANEL_URL = "/api/v1/schools/memberships/{uuid}/student-leads/"
PANEL_DETAIL_URL = "/api/v1/schools/memberships/{uuid}/student-leads/{lead}/"


@pytest.fixture(autouse=True)
def _clear_throttle_cache():
    cache.clear()
    yield
    cache.clear()


def _panel_client(school, slug, permissions):
    membership = SchoolStaffMembership.objects.create(
        user=create_user(f"lead-{slug}-{school.pk}@example.com"),
        school=school,
        position=slug,
        permissions=permissions,
    )
    client = APIClient()
    client.force_authenticate(user=membership.user)
    return client, membership


def _inquiry(**overrides):
    return {"name": "Ola", "category": "B", "phone": "+48 601 202 303", **overrides}


class TestIntake:
    def test_a_learner_without_an_account_can_ask(self):
        school = create_school("OSK Zapytania")

        response = APIClient().post(
            PUBLIC_URL.format(uuid=school.uuid),
            _inquiry(message="Kiedy startuje kurs wieczorowy?"),
            format="json",
        )

        assert response.status_code == 201
        lead = StudentLead.objects.get()
        assert lead.school == school
        assert lead.status == StudentLeadStatus.NEW

    def test_the_response_carries_nothing_back(self):
        # Write-only: anonymous callers have no business reading the queue,
        # not even the row they just created.
        school = create_school("OSK Zapytania Cisza")

        response = APIClient().post(PUBLIC_URL.format(uuid=school.uuid), _inquiry(), format="json")

        assert response.data is None

    def test_an_e_mail_alone_is_enough(self):
        school = create_school("OSK Zapytania Mail")

        response = APIClient().post(
            PUBLIC_URL.format(uuid=school.uuid),
            {"name": "Ola", "category": "B", "email": "ola@example.com"},
            format="json",
        )

        assert response.status_code == 201

    def test_an_inquiry_nobody_can_answer_is_refused(self):
        school = create_school("OSK Zapytania Bez Kontaktu")

        response = APIClient().post(
            PUBLIC_URL.format(uuid=school.uuid),
            {"name": "Ola", "category": "B"},
            format="json",
        )

        assert response.status_code == 400
        assert StudentLead.objects.count() == 0

    def test_fields_beyond_the_minimum_are_not_stored(self):
        # The ruling of 2026-07-31 is a schema property, not an intention: a
        # client that starts sending a surname changes nothing in the database.
        school = create_school("OSK Zapytania Minimum")

        APIClient().post(
            PUBLIC_URL.format(uuid=school.uuid),
            _inquiry(lastName="Kowalska", pesel="90010112345"),
            format="json",
        )

        lead = StudentLead.objects.get()
        assert not hasattr(lead, "last_name")
        assert lead.name == "Ola"

    def test_an_unknown_category_is_refused(self):
        school = create_school("OSK Zapytania Kategoria")

        response = APIClient().post(
            PUBLIC_URL.format(uuid=school.uuid),
            _inquiry(category="ZZ"),
            format="json",
        )

        assert response.status_code == 400

    def test_a_hidden_school_takes_no_inquiries(self):
        school = create_school("OSK Zapytania Ukryta")
        school.is_active = False
        school.save(update_fields=["is_active"])

        response = APIClient().post(PUBLIC_URL.format(uuid=school.uuid), _inquiry(), format="json")

        assert response.status_code == 404

    def test_the_intake_is_rate_limited(self):
        school = create_school("OSK Zapytania Limit")
        client = APIClient()

        last = None
        for _ in range(21):
            last = client.post(PUBLIC_URL.format(uuid=school.uuid), _inquiry(), format="json")

        assert last.status_code == 429

    def test_the_honeypot_answers_success_and_stores_nothing(self):
        school = create_school("OSK Zapytania Bot")

        response = APIClient().post(
            PUBLIC_URL.format(uuid=school.uuid),
            _inquiry(website="http://spam.example"),
            format="json",
        )

        assert response.status_code == 201
        assert StudentLead.objects.count() == 0


class TestPanel:
    def test_the_front_desk_sees_new_inquiries(self):
        school = create_school("OSK Zapytania Panel")
        client, _ = _panel_client(school, "office", MANAGER_WORK_PERMISSIONS)
        APIClient().post(PUBLIC_URL.format(uuid=school.uuid), _inquiry(), format="json")

        response = client.get(PANEL_URL.format(uuid=school.uuid))

        assert response.status_code == 200
        assert response.data["newCount"] == 1
        assert response.data["leads"][0]["name"] == "Ola"
        assert response.data["leads"][0]["category"] == "B"

    def test_an_instructor_does_not_reach_the_queue(self):
        school = create_school("OSK Zapytania Instruktor")
        client, _ = _panel_client(school, "instructor", INSTRUCTOR_WORK_PERMISSIONS)

        response = client.get(PANEL_URL.format(uuid=school.uuid))

        assert response.status_code == 403

    def test_inquiries_never_cross_schools(self):
        school = create_school("OSK Zapytania Nasze")
        other = create_school("OSK Zapytania Cudze")
        client, _ = _panel_client(school, "office", MANAGER_WORK_PERMISSIONS)
        APIClient().post(PUBLIC_URL.format(uuid=other.uuid), _inquiry(), format="json")

        response = client.get(PANEL_URL.format(uuid=school.uuid))

        assert response.data["leads"] == []

    def test_a_foreign_inquiry_cannot_be_touched(self):
        school = create_school("OSK Zapytania Obce")
        other = create_school("OSK Zapytania Sasiad")
        client, _ = _panel_client(school, "office", MANAGER_WORK_PERMISSIONS)
        APIClient().post(PUBLIC_URL.format(uuid=other.uuid), _inquiry(), format="json")
        foreign = StudentLead.objects.get()

        response = client.patch(
            PANEL_DETAIL_URL.format(uuid=school.uuid, lead=foreign.uuid),
            {"status": StudentLeadStatus.CONTACTED},
            format="json",
        )

        assert response.status_code == 404

    def test_marking_contacted_records_who_and_when(self):
        school = create_school("OSK Zapytania Kontakt")
        client, membership = _panel_client(school, "office", MANAGER_WORK_PERMISSIONS)
        APIClient().post(PUBLIC_URL.format(uuid=school.uuid), _inquiry(), format="json")
        lead = StudentLead.objects.get()

        response = client.patch(
            PANEL_DETAIL_URL.format(uuid=school.uuid, lead=lead.uuid),
            {"status": StudentLeadStatus.CONTACTED},
            format="json",
        )
        lead.refresh_from_db()

        assert response.data["newCount"] == 0
        assert lead.handled_by == membership.user
        assert lead.handled_at is not None

    def test_reopening_clears_the_handled_stamp(self):
        # A "handled by" left behind on a row that is new again would be a
        # false answer to the only question the stamp exists for.
        school = create_school("OSK Zapytania Powrot")
        client, _ = _panel_client(school, "office", MANAGER_WORK_PERMISSIONS)
        APIClient().post(PUBLIC_URL.format(uuid=school.uuid), _inquiry(), format="json")
        lead = StudentLead.objects.get()
        client.patch(
            PANEL_DETAIL_URL.format(uuid=school.uuid, lead=lead.uuid),
            {"status": StudentLeadStatus.CONTACTED},
            format="json",
        )

        client.patch(
            PANEL_DETAIL_URL.format(uuid=school.uuid, lead=lead.uuid),
            {"status": StudentLeadStatus.NEW},
            format="json",
        )
        lead.refresh_from_db()

        assert lead.handled_by is None
        assert lead.handled_at is None

    def test_a_closed_inquiry_leaves_the_queue_but_stays_readable(self):
        school = create_school("OSK Zapytania Zamkniete")
        client, _ = _panel_client(school, "office", MANAGER_WORK_PERMISSIONS)
        APIClient().post(PUBLIC_URL.format(uuid=school.uuid), _inquiry(), format="json")
        lead = StudentLead.objects.get()
        closed = client.patch(
            PANEL_DETAIL_URL.format(uuid=school.uuid, lead=lead.uuid),
            {"status": StudentLeadStatus.CLOSED},
            format="json",
        )

        assert closed.data["leads"] == []

        with_closed = client.get(PANEL_URL.format(uuid=school.uuid), {"zamkniete": "1"})

        assert len(with_closed.data["leads"]) == 1
