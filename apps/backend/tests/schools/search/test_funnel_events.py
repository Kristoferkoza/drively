"""L26-FUNNEL-01: the discovery funnel event log.

Three properties are asserted here because each is a promise the schema makes
rather than a habit the client is trusted to keep: no personal data, one row per
step, and a traffic split the payload cannot lie about.
"""

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import DrivingSchool, FunnelEvent, SchoolCourseOffer
from apps.schools.services.funnel_events import record_funnel_event
from apps.users.models import User
from tests.helpers.api import authenticated_client

pytestmark = pytest.mark.django_db

ENDPOINT = "/api/v1/schools/public/funnel-events/"
SESSION = "sesja-testowa-1234"


@pytest.fixture()
def school() -> DrivingSchool:
    school = DrivingSchool.objects.create(
        name="OSK Lejek",
        city="Warszawa",
        email="lejek@example.com",
        phone="+48 123 123 123",
        pass_rate=70,
    )
    SchoolCourseOffer.objects.create(
        school=school,
        category=LicenseCategory.objects.get(code="B"),
        base_price=4000,
    )
    return school


def _post(client: APIClient, **overrides):
    payload = {"eventType": "SEARCH_RESULTS", "sessionKey": SESSION, **overrides}
    return client.post(ENDPOINT, payload, format="json")


class TestRecording:
    def test_anonymous_traffic_is_counted(self):
        # The first half of the funnel happens before anyone signs in, so a
        # measurement that starts at login cannot answer where people leave.
        response = _post(APIClient())

        assert response.status_code == 201
        assert FunnelEvent.objects.count() == 1
        assert FunnelEvent.objects.first().is_authenticated is False

    def test_the_payload_cannot_claim_to_be_signed_in(self):
        # is_authenticated comes from the request, never from the body.
        response = _post(APIClient(), isAuthenticated=True)

        assert response.status_code == 201
        assert FunnelEvent.objects.first().is_authenticated is False

    def test_a_signed_in_learner_is_told_apart(self):
        user = User.objects.create_user(
            email="kursant@example.com",
            password="StrongPass123!",
        )
        client = authenticated_client(user)

        assert _post(client).status_code == 201
        assert FunnelEvent.objects.first().is_authenticated is True

    def test_an_unknown_event_type_is_refused(self):
        response = _post(APIClient(), eventType="COS_WYMYSLONEGO")

        assert response.status_code == 400
        assert FunnelEvent.objects.count() == 0


class TestDeduplication:
    def test_the_same_step_twice_is_one_row(self):
        client = APIClient()

        first = _post(client)
        second = _post(client)

        assert first.status_code == 201
        assert second.status_code == 200
        assert second.data["recorded"] is False
        assert FunnelEvent.objects.count() == 1

    def test_different_sessions_are_different_journeys(self):
        client = APIClient()

        _post(client)
        _post(client, sessionKey="sesja-testowa-9999")

        assert FunnelEvent.objects.count() == 2

    def test_a_different_step_in_one_session_is_its_own_row(self):
        client = APIClient()

        _post(client)
        _post(client, eventType="SCHOOL_OPENED")

        assert FunnelEvent.objects.count() == 2

    def test_the_same_step_about_different_schools_is_not_a_duplicate(self, school):
        other = DrivingSchool.objects.create(
            name="OSK Druga",
            city="Warszawa",
            email="druga@example.com",
            phone="+48 123 123 123",
        )
        now = timezone.now()

        record_funnel_event(
            event_type="SCHOOL_OPENED",
            session_key=SESSION,
            is_authenticated=False,
            school_uuid=school.uuid,
            occurred_at=now,
        )
        record_funnel_event(
            event_type="SCHOOL_OPENED",
            session_key=SESSION,
            is_authenticated=False,
            school_uuid=other.uuid,
            occurred_at=now,
        )

        assert FunnelEvent.objects.count() == 2


class TestSubject:
    def test_a_step_carries_the_school_it_was_about(self, school):
        response = _post(APIClient(), eventType="SCHOOL_OPENED", schoolUuid=str(school.uuid))

        assert response.status_code == 201
        assert FunnelEvent.objects.first().school == school

    def test_an_unknown_school_still_records_the_step(self):
        # Dropping the whole step because one identifier went stale would bias
        # the funnel towards the paths that happen to be well-formed.
        response = _post(
            APIClient(),
            eventType="SCHOOL_OPENED",
            schoolUuid="00000000-0000-0000-0000-000000000000",
        )

        assert response.status_code == 201
        assert FunnelEvent.objects.first().school is None

    def test_a_search_with_no_results_has_no_subject(self):
        _post(APIClient(), eventType="SEARCH_NO_RESULTS")

        event = FunnelEvent.objects.first()
        assert event.school is None
        assert event.event_type == "SEARCH_NO_RESULTS"


class TestNoPersonalData:
    def test_the_model_has_no_column_naming_a_person(self):
        # The guard is the schema, not client discipline: the moment a funnel
        # row identifies someone, every question asked of this table becomes a
        # question about that person.
        columns = {field.name for field in FunnelEvent._meta.get_fields()}
        forbidden = {"user", "email", "ip_address", "phone", "name"}

        assert columns & forbidden == set()

    def test_the_payload_rejects_unknown_fields_quietly(self):
        # A serializer with no free-text field cannot carry a leaked address
        # into the log even if a client sends one.
        response = _post(APIClient(), email="kursant@example.com")

        assert response.status_code == 201
        event = FunnelEvent.objects.first()
        assert "kursant@example.com" not in str(event.__dict__)
