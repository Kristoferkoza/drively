"""L26-AN-04 - the discovery funnel as one school reads it.

The owner's ruling of 2026-07-31 has two halves and both are asserted here: a
school sees its own funnel, and it sees nothing about anybody else's.
"""

from datetime import date, timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    CourseEnrollment,
    CourseEnrollmentSource,
    FunnelEvent,
    FunnelEventType,
    SchoolCourseOffer,
    SchoolStaffMembership,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.schools.services.funnel_events import record_funnel_event
from apps.schools.services.funnel_retention import (
    FUNNEL_EVENT_RETENTION_DAYS,
    purge_expired_funnel_events,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db

FUNNEL_URL = "/api/v1/schools/memberships/{uuid}/analytics/funnel/"
EVENTS_URL = "/api/v1/schools/public/funnel-events/"


def _panel_client(school, slug, permissions):
    membership = SchoolStaffMembership.objects.create(
        user=create_user(f"funnel-{slug}-{school.pk}@example.com"),
        school=school,
        position=slug,
        permissions=permissions,
    )
    client = authenticated_client(membership.user)
    return client, membership


def _record(school, event_type, session_key):
    return record_funnel_event(
        event_type=event_type,
        session_key=session_key,
        is_authenticated=False,
        school_uuid=school.uuid,
    )


def _enroll_from_marketplace(school, email):
    offer = SchoolCourseOffer.objects.filter(school=school).first() or (
        SchoolCourseOffer.objects.create(
            school=school,
            category=LicenseCategory.objects.get(code="B"),
            base_price=4000,
        )
    )
    return CourseEnrollment.objects.create(
        user=create_user(email),
        school=school,
        course_offer=offer,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        source=CourseEnrollmentSource.MARKETPLACE,
        started_at=date(2026, 1, 10),
    )


def _steps(response):
    return {step["step"]: step["people"] for step in response.data["steps"]}


class TestReport:
    def test_the_school_sees_its_four_steps(self):
        school = create_school("OSK Lejek Cztery")
        client, _ = _panel_client(school, "office", MANAGER_WORK_PERMISSIONS)
        _record(school, FunnelEventType.SCHOOL_LISTED, "sesja-widziana-01")
        _record(school, FunnelEventType.SCHOOL_LISTED, "sesja-widziana-02")
        _record(school, FunnelEventType.SCHOOL_OPENED, "sesja-widziana-01")
        _record(school, FunnelEventType.OFFER_OPENED, "sesja-widziana-01")
        _enroll_from_marketplace(school, "kupil@example.com")

        response = client.get(FUNNEL_URL.format(uuid=school.uuid))

        assert response.status_code == 200
        assert _steps(response) == {
            "SCHOOL_LISTED": 2,
            "SCHOOL_OPENED": 1,
            "OFFER_OPENED": 1,
            "PAID": 1,
        }

    def test_a_step_counts_people_not_page_views(self):
        # The same visitor reloading a profile is one person who opened it.
        school = create_school("OSK Lejek Odswiezanie")
        client, _ = _panel_client(school, "office", MANAGER_WORK_PERMISSIONS)
        for minute in range(3):
            record_funnel_event(
                event_type=FunnelEventType.SCHOOL_OPENED,
                session_key="sesja-jedna-osoba",
                is_authenticated=False,
                school_uuid=school.uuid,
                occurred_at=timezone.now() - timedelta(minutes=minute),
            )

        response = client.get(FUNNEL_URL.format(uuid=school.uuid))

        assert _steps(response)["SCHOOL_OPENED"] == 1

    def test_conversion_is_a_share_of_the_step_above(self):
        # "Half the people who opened the offer paid" is actionable; the same
        # number against the top of the funnel hides which step leaks.
        school = create_school("OSK Lejek Konwersja")
        client, _ = _panel_client(school, "office", MANAGER_WORK_PERMISSIONS)
        for index in range(4):
            _record(school, FunnelEventType.SCHOOL_LISTED, f"sesja-lejek-{index}")
        _record(school, FunnelEventType.SCHOOL_OPENED, "sesja-lejek-0")

        response = client.get(FUNNEL_URL.format(uuid=school.uuid))
        steps = {step["step"]: step for step in response.data["steps"]}

        assert steps["SCHOOL_LISTED"]["conversionFromPrevious"] is None
        assert steps["SCHOOL_OPENED"]["conversionFromPrevious"] == 25

    def test_a_step_below_an_empty_one_reports_no_rate(self):
        # Nobody reached the step above, so there is no share to state - and a
        # zero would claim a measured failure where nothing was attempted.
        school = create_school("OSK Lejek Pusty Krok")
        client, _ = _panel_client(school, "office", MANAGER_WORK_PERMISSIONS)
        _record(school, FunnelEventType.SCHOOL_OPENED, "sesja-bez-wynikow")

        response = client.get(FUNNEL_URL.format(uuid=school.uuid))
        steps = {step["step"]: step for step in response.data["steps"]}

        assert steps["SCHOOL_OPENED"]["conversionFromPrevious"] is None

    def test_nothing_recorded_is_told_apart_from_nobody_came(self):
        school = create_school("OSK Lejek Niemierzony")
        client, _ = _panel_client(school, "office", MANAGER_WORK_PERMISSIONS)

        response = client.get(FUNNEL_URL.format(uuid=school.uuid))

        assert response.data["isMeasured"] is False

    def test_a_hand_added_student_is_not_a_funnel_sale(self):
        # Somebody the school entered itself never walked this path; counting
        # them would turn the conversion rate into fiction.
        school = create_school("OSK Lejek Reczny")
        client, _ = _panel_client(school, "office", MANAGER_WORK_PERMISSIONS)
        enrollment = _enroll_from_marketplace(school, "reczny@example.com")
        enrollment.source = CourseEnrollmentSource.SCHOOL_DIRECT
        enrollment.save(update_fields=["source"])

        response = client.get(FUNNEL_URL.format(uuid=school.uuid))

        assert _steps(response)["PAID"] == 0

    def test_the_window_only_counts_what_falls_inside_it(self):
        school = create_school("OSK Lejek Okno")
        client, _ = _panel_client(school, "office", MANAGER_WORK_PERMISSIONS)
        record_funnel_event(
            event_type=FunnelEventType.SCHOOL_OPENED,
            session_key="sesja-dawna",
            is_authenticated=False,
            school_uuid=school.uuid,
            occurred_at=timezone.now() - timedelta(days=90),
        )

        response = client.get(FUNNEL_URL.format(uuid=school.uuid))

        assert _steps(response)["SCHOOL_OPENED"] == 0

        wider = client.get(FUNNEL_URL.format(uuid=school.uuid), {"dni": "120"})

        assert _steps(wider)["SCHOOL_OPENED"] == 1


class TestIsolation:
    def test_a_school_never_sees_another_school_funnel(self):
        school = create_school("OSK Lejek Nasz")
        other = create_school("OSK Lejek Sasiada")
        client, _ = _panel_client(school, "office", MANAGER_WORK_PERMISSIONS)
        _record(other, FunnelEventType.SCHOOL_OPENED, "sesja-u-sasiada")

        response = client.get(FUNNEL_URL.format(uuid=school.uuid))

        assert _steps(response)["SCHOOL_OPENED"] == 0

    def test_the_payload_carries_no_benchmark(self):
        # The ruling is that there is none: with a dozen schools in a city an
        # average is reversible to a single competitor.
        school = create_school("OSK Lejek Bez Benchmarku")
        client, _ = _panel_client(school, "office", MANAGER_WORK_PERMISSIONS)

        response = client.get(FUNNEL_URL.format(uuid=school.uuid))

        assert set(response.data) == {"windowDays", "steps", "isMeasured"}

    def test_somebody_from_outside_the_school_reads_nothing(self):
        # The gate is the analytics one - whoever may read the student list may
        # read this - so an instructor passes and a stranger does not.
        school = create_school("OSK Lejek Obcy")
        other = create_school("OSK Lejek Obcy Sasiad")
        client, _ = _panel_client(other, "instructor", INSTRUCTOR_WORK_PERMISSIONS)

        response = client.get(FUNNEL_URL.format(uuid=school.uuid))

        assert response.status_code in (403, 404)


class TestBatchedImpressions:
    def test_one_request_records_every_school_on_the_page(self):
        first = create_school("OSK Lejek Lista Jeden")
        second = create_school("OSK Lejek Lista Dwa")

        response = APIClient().post(
            EVENTS_URL,
            {
                "eventType": FunnelEventType.SCHOOL_LISTED,
                "sessionKey": "sesja-lista-1234",
                "schoolUuids": [str(first.uuid), str(second.uuid)],
            },
            format="json",
        )

        assert response.status_code == 201
        assert FunnelEvent.objects.filter(event_type=FunnelEventType.SCHOOL_LISTED).count() == 2

    def test_the_same_page_seen_twice_is_counted_once(self):
        school = create_school("OSK Lejek Lista Powtorka")
        payload = {
            "eventType": FunnelEventType.SCHOOL_LISTED,
            "sessionKey": "sesja-lista-9999",
            "schoolUuids": [str(school.uuid)],
        }
        client = APIClient()
        client.post(EVENTS_URL, payload, format="json")

        response = client.post(EVENTS_URL, payload, format="json")

        assert response.status_code == 200
        assert FunnelEvent.objects.count() == 1


class TestRetention:
    def test_rows_past_the_window_are_deleted(self):
        school = create_school("OSK Lejek Retencja")
        record_funnel_event(
            event_type=FunnelEventType.SCHOOL_OPENED,
            session_key="sesja-stara",
            is_authenticated=False,
            school_uuid=school.uuid,
            occurred_at=timezone.now() - timedelta(days=FUNNEL_EVENT_RETENTION_DAYS + 1),
        )
        _record(school, FunnelEventType.SCHOOL_OPENED, "sesja-swieza")

        purged = purge_expired_funnel_events()

        assert purged == 1
        assert FunnelEvent.objects.count() == 1

    def test_a_month_can_still_be_compared_with_the_same_month_a_year_back(self):
        # 13 months, not 12: a twelve-month window drops last April during this
        # April, which is exactly the comparison a seasonal business needs.
        school = create_school("OSK Lejek Rok Wstecz")
        record_funnel_event(
            event_type=FunnelEventType.SCHOOL_OPENED,
            session_key="sesja-rok-temu",
            is_authenticated=False,
            school_uuid=school.uuid,
            occurred_at=timezone.now() - timedelta(days=380),
        )

        purge_expired_funnel_events()

        assert FunnelEvent.objects.count() == 1
