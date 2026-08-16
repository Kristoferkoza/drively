"""L26-FUNNEL-02: the anonymous half of the funnel reaches the school's report.

Every existing funnel test writes its rows with `record_funnel_event`, which is
the service the API calls. That proves the report reads what the service wrote;
it cannot prove that anonymous traffic can write anything at all. Until this
row, it could not: every step in the web app lived under `(dashboard)`, behind
`redirect('/logowanie')`, so a school's funnel described people who already had
an account and called it "the funnel".

So this file takes the long way round on purpose. Nothing here touches the ORM
to create an event. Each step is posted to the public endpoint by a client that
has never authenticated, exactly as a browser on the city page does, and only
then is the school's own report opened to see whether the number arrived.
"""

import pytest
from django.core.cache import cache
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    FunnelEvent,
    SchoolCourseOffer,
    SchoolStaffMembership,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db

EVENTS_URL = "/api/v1/schools/public/funnel-events/"
REPORT_URL = "/api/v1/schools/memberships/{uuid}/analytics/funnel/"

SESSION = "wizyta-anonimowa-01"


@pytest.fixture(autouse=True)
def _empty_throttle_bucket():
    # The beacon has its own budget per address (SEC-10) and a walk through the
    # funnel spends several of it in one test.
    cache.clear()
    yield
    cache.clear()


@pytest.fixture()
def school():
    school = create_school("OSK Anonimowa")
    SchoolCourseOffer.objects.create(
        school=school,
        category=LicenseCategory.objects.get(code="B"),
        base_price=4000,
    )
    return school


def walk_the_public_funnel(school, session=SESSION):
    """The three steps a stranger produces, sent the way a browser sends them.

    `SCHOOL_LISTED` goes as a list of schools, because the city page counts a
    whole page of results in one request; the other two name one school each.
    """
    anonymous = APIClient()
    return [
        anonymous.post(
            EVENTS_URL,
            {
                "eventType": "SCHOOL_LISTED",
                "sessionKey": session,
                "schoolUuids": [str(school.uuid)],
            },
            format="json",
        ),
        anonymous.post(
            EVENTS_URL,
            {
                "eventType": "SCHOOL_OPENED",
                "sessionKey": session,
                "schoolUuid": str(school.uuid),
            },
            format="json",
        ),
        anonymous.post(
            EVENTS_URL,
            {
                "eventType": "OFFER_OPENED",
                "sessionKey": session,
                "schoolUuid": str(school.uuid),
                "category": "B",
            },
            format="json",
        ),
    ]


def read_report(school):
    membership = SchoolStaffMembership.objects.create(
        user=create_user(f"lejek-{school.pk}@example.com"),
        school=school,
        position="office",
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    client = authenticated_client(membership.user)
    response = client.get(REPORT_URL.format(uuid=school.uuid))
    assert response.status_code == 200
    return {step["step"]: step["people"] for step in response.data["steps"]}


def test_anonymous_traffic_fills_the_first_three_steps(school):
    for response in walk_the_public_funnel(school):
        assert response.status_code in (200, 201), response.data

    steps = read_report(school)

    assert steps["SCHOOL_LISTED"] == 1
    assert steps["SCHOOL_OPENED"] == 1
    # The one that was broken: the web client sent this step with no school, so
    # the row landed with `school=None` and the report counted nothing.
    assert steps["OFFER_OPENED"] == 1


def test_the_offer_step_is_stored_against_the_school(school):
    walk_the_public_funnel(school)

    offer_step = FunnelEvent.objects.get(event_type="OFFER_OPENED")

    assert offer_step.school == school
    assert offer_step.is_authenticated is False


def test_nothing_was_written_behind_the_endpoint(school):
    # The guard on this file's own method: if a future edit reaches for the ORM
    # to set the scene, the walk stops proving that a stranger can be counted.
    assert FunnelEvent.objects.count() == 0

    walk_the_public_funnel(school)

    assert FunnelEvent.objects.count() == 3
    assert not FunnelEvent.objects.filter(is_authenticated=True).exists()
