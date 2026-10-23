"""A learner asks one school a question without enrolling: the intake is open to anyone,
the queue readable only by the addressed school.
"""

from datetime import date

import pytest
from django.core.cache import cache
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    CourseEnrollmentStatus,
    SchoolCourseOffer,
    StudentLead,
    StudentLeadStatus,
)
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    OWNER_WORK_PERMISSIONS,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)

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
    membership = create_membership(
        create_user(f"lead-{slug}-{school.pk}@example.com"),
        school,
        permissions,
    )
    client = authenticated_client(membership.user)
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
        # Minimum data is a schema property, not an intention: a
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
        client, _ = _panel_client(school, "office", OWNER_WORK_PERMISSIONS)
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
        client, _ = _panel_client(school, "office", OWNER_WORK_PERMISSIONS)
        APIClient().post(PUBLIC_URL.format(uuid=other.uuid), _inquiry(), format="json")

        response = client.get(PANEL_URL.format(uuid=school.uuid))

        assert response.data["leads"] == []

    def test_a_foreign_inquiry_cannot_be_touched(self):
        school = create_school("OSK Zapytania Obce")
        other = create_school("OSK Zapytania Sasiad")
        client, _ = _panel_client(school, "office", OWNER_WORK_PERMISSIONS)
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
        client, membership = _panel_client(school, "office", OWNER_WORK_PERMISSIONS)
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

    def test_resending_the_current_status_keeps_the_first_handling(self):
        school = create_school("OSK Zapytania Druga Karta")
        first, membership = _panel_client(school, "office", OWNER_WORK_PERMISSIONS)
        second, _ = _panel_client(school, "office-two", OWNER_WORK_PERMISSIONS)
        APIClient().post(PUBLIC_URL.format(uuid=school.uuid), _inquiry(), format="json")
        lead = StudentLead.objects.get()
        url = PANEL_DETAIL_URL.format(uuid=school.uuid, lead=lead.uuid)
        first.patch(url, {"status": StudentLeadStatus.CONTACTED}, format="json")
        lead.refresh_from_db()
        handled_at = lead.handled_at

        response = second.patch(url, {"status": StudentLeadStatus.CONTACTED}, format="json")
        lead.refresh_from_db()

        assert response.status_code == 200
        assert lead.handled_by == membership.user
        assert lead.handled_at == handled_at

    def test_reopening_clears_the_handled_stamp(self):
        # A "handled by" left behind on a row that is new again would be a
        # false answer to the only question the stamp exists for.
        school = create_school("OSK Zapytania Powrot")
        client, _ = _panel_client(school, "office", OWNER_WORK_PERMISSIONS)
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

    def test_the_person_who_asked_can_have_their_inquiry_erased(self):
        # Deletion on request is independent of the 24-month
        # retention job, so this must work the moment the inquiry exists.
        school = create_school("OSK Zapytania Usun")
        client, _ = _panel_client(school, "office", OWNER_WORK_PERMISSIONS)
        APIClient().post(PUBLIC_URL.format(uuid=school.uuid), _inquiry(), format="json")
        lead = StudentLead.objects.get()

        response = client.delete(PANEL_DETAIL_URL.format(uuid=school.uuid, lead=lead.uuid))

        assert response.status_code == 204
        assert not StudentLead.objects.filter(uuid=lead.uuid).exists()

    def test_a_deleted_inquiry_is_gone_from_both_views(self):
        school = create_school("OSK Zapytania Usun Widoki")
        client, _ = _panel_client(school, "office", OWNER_WORK_PERMISSIONS)
        APIClient().post(PUBLIC_URL.format(uuid=school.uuid), _inquiry(), format="json")
        lead = StudentLead.objects.get()
        client.patch(
            PANEL_DETAIL_URL.format(uuid=school.uuid, lead=lead.uuid),
            {"status": StudentLeadStatus.CLOSED},
            format="json",
        )

        client.delete(PANEL_DETAIL_URL.format(uuid=school.uuid, lead=lead.uuid))

        open_view = client.get(PANEL_URL.format(uuid=school.uuid))
        closed_view = client.get(PANEL_URL.format(uuid=school.uuid), {"includeClosed": "1"})

        assert open_view.data["leads"] == []
        assert closed_view.data["leads"] == []

    def test_an_instructor_cannot_delete_an_inquiry(self):
        school = create_school("OSK Zapytania Usun Instruktor")
        APIClient().post(PUBLIC_URL.format(uuid=school.uuid), _inquiry(), format="json")
        lead = StudentLead.objects.get()
        client, _ = _panel_client(school, "instructor", INSTRUCTOR_WORK_PERMISSIONS)

        response = client.delete(PANEL_DETAIL_URL.format(uuid=school.uuid, lead=lead.uuid))

        assert response.status_code == 403
        assert StudentLead.objects.filter(uuid=lead.uuid).exists()

    def test_a_foreign_inquiry_cannot_be_deleted(self):
        school = create_school("OSK Zapytania Usun Obce")
        other = create_school("OSK Zapytania Usun Sasiad")
        client, _ = _panel_client(school, "office", OWNER_WORK_PERMISSIONS)
        APIClient().post(PUBLIC_URL.format(uuid=other.uuid), _inquiry(), format="json")
        foreign = StudentLead.objects.get()

        response = client.delete(PANEL_DETAIL_URL.format(uuid=school.uuid, lead=foreign.uuid))

        assert response.status_code == 404
        assert StudentLead.objects.filter(uuid=foreign.uuid).exists()

    def test_deleting_an_inquiry_requires_authentication(self):
        school = create_school("OSK Zapytania Usun Anon")
        APIClient().post(PUBLIC_URL.format(uuid=school.uuid), _inquiry(), format="json")
        lead = StudentLead.objects.get()

        response = APIClient().delete(PANEL_DETAIL_URL.format(uuid=school.uuid, lead=lead.uuid))

        assert response.status_code in (401, 403)
        assert StudentLead.objects.filter(uuid=lead.uuid).exists()

    def test_a_closed_inquiry_leaves_the_queue_but_stays_readable(self):
        school = create_school("OSK Zapytania Zamkniete")
        client, _ = _panel_client(school, "office", OWNER_WORK_PERMISSIONS)
        APIClient().post(PUBLIC_URL.format(uuid=school.uuid), _inquiry(), format="json")
        lead = StudentLead.objects.get()
        closed = client.patch(
            PANEL_DETAIL_URL.format(uuid=school.uuid, lead=lead.uuid),
            {"status": StudentLeadStatus.CLOSED},
            format="json",
        )

        assert closed.data["leads"] == []

        with_closed = client.get(PANEL_URL.format(uuid=school.uuid), {"includeClosed": "1"})

        assert len(with_closed.data["leads"]) == 1


class TestSeatQueue:
    """A full offer collects a queue instead of losing it."""

    def _full_offer(self, school, *, seat_capacity=1):
        offer = SchoolCourseOffer.objects.create(
            school=school,
            category=LicenseCategory.objects.get(code="B"),
            base_price=4000,
            seat_capacity=seat_capacity,
        )
        for index in range(seat_capacity):
            create_enrollment(
                user=create_user(f"zajete-{index}-{school.pk}@example.com"),
                school=school,
                course_offer=offer,
                category=offer.category.code,
                course_label="Standardowy",
                status=CourseEnrollmentStatus.ACTIVE,
                started_at=date(2026, 1, 10),
            )
        return offer

    def test_a_learner_can_queue_for_a_full_offer(self):
        school = create_school("OSK Kolejka Pelna")
        offer = self._full_offer(school)

        response = APIClient().post(
            PUBLIC_URL.format(uuid=school.uuid),
            {
                "name": "Ola",
                "phone": "+48 601 202 303",
                "courseOfferUuid": str(offer.uuid),
            },
            format="json",
        )

        assert response.status_code == 201
        lead = StudentLead.objects.get()
        assert lead.course_offer == offer
        # The category comes from the offer, so the two cannot disagree.
        assert lead.category == offer.category

    def test_an_offer_with_room_takes_no_queue(self):
        # Waiting for a place that is already there would be a worse checkout.
        school = create_school("OSK Kolejka Wolne")
        offer = self._full_offer(school, seat_capacity=1)
        offer.seat_capacity = 5
        offer.save(update_fields=["seat_capacity"])

        response = APIClient().post(
            PUBLIC_URL.format(uuid=school.uuid),
            {
                "name": "Ola",
                "phone": "+48 601 202 303",
                "courseOfferUuid": str(offer.uuid),
            },
            format="json",
        )

        assert response.status_code == 400
        assert StudentLead.objects.count() == 0

    def test_an_offer_that_states_no_capacity_takes_no_queue(self):
        school = create_school("OSK Kolejka Bez Limitu")
        offer = SchoolCourseOffer.objects.create(
            school=school,
            category=LicenseCategory.objects.get(code="B"),
            base_price=4000,
        )

        response = APIClient().post(
            PUBLIC_URL.format(uuid=school.uuid),
            {
                "name": "Ola",
                "phone": "+48 601 202 303",
                "courseOfferUuid": str(offer.uuid),
            },
            format="json",
        )

        assert response.status_code == 400

    def test_a_foreign_offer_cannot_be_queued_for(self):
        school = create_school("OSK Kolejka Nasza")
        other = create_school("OSK Kolejka Cudza")
        foreign_offer = self._full_offer(other)

        response = APIClient().post(
            PUBLIC_URL.format(uuid=school.uuid),
            {
                "name": "Ola",
                "phone": "+48 601 202 303",
                "courseOfferUuid": str(foreign_offer.uuid),
            },
            format="json",
        )

        assert response.status_code == 404

    def test_a_plain_question_still_needs_a_category(self):
        school = create_school("OSK Kolejka Kategoria")

        response = APIClient().post(
            PUBLIC_URL.format(uuid=school.uuid),
            {"name": "Ola", "phone": "+48 601 202 303"},
            format="json",
        )

        assert response.status_code == 400

    def test_the_queue_is_worked_oldest_first_and_before_questions(self):
        # A queue that answers the newest arrival is not a queue; a question
        # asked today is still the warm one.
        school = create_school("OSK Kolejka Porzadek")
        offer = self._full_offer(school)
        client, _ = _panel_client(school, "office", OWNER_WORK_PERMISSIONS)

        for name in ("Pierwsza", "Druga"):
            APIClient().post(
                PUBLIC_URL.format(uuid=school.uuid),
                {
                    "name": name,
                    "phone": "+48 601 202 303",
                    "courseOfferUuid": str(offer.uuid),
                },
                format="json",
            )
        APIClient().post(
            PUBLIC_URL.format(uuid=school.uuid), _inquiry(name="Pytajaca"), format="json"
        )

        response = client.get(PANEL_URL.format(uuid=school.uuid))

        assert [row["name"] for row in response.data["leads"]] == [
            "Pierwsza",
            "Druga",
            "Pytajaca",
        ]
        assert response.data["waitingCount"] == 2

    def test_the_panel_names_the_offer_somebody_waits_for(self):
        school = create_school("OSK Kolejka Nazwa")
        offer = self._full_offer(school)
        client, _ = _panel_client(school, "office", OWNER_WORK_PERMISSIONS)
        APIClient().post(
            PUBLIC_URL.format(uuid=school.uuid),
            {
                "name": "Ola",
                "phone": "+48 601 202 303",
                "courseOfferUuid": str(offer.uuid),
            },
            format="json",
        )

        response = client.get(PANEL_URL.format(uuid=school.uuid))
        row = response.data["leads"][0]

        assert row["isWaitingForSeat"] is True
        assert row["offerName"] == offer.display_name
