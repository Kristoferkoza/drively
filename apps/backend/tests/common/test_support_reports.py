"""Filing a problem report from any surface."""

import logging

import pytest
from django.contrib.admin.sites import AdminSite
from django.core.cache import cache
from rest_framework.test import APIClient

from apps.common.admin import SupportReportAdmin
from apps.common.models import SupportReport, SupportReportStatus, SupportSurface
from apps.common.observability import ForbiddenLogField, log_event
from tests.helpers.api import authenticated_client
from tests.helpers.throttling import throttle_rate
from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db

REPORTS = "/api/v1/support/reports/"


def _payload(**overrides):
    payload = {
        "surface": SupportSurface.WEB_PUBLIC,
        "subject": "Nie moge dokonczyc zapisu na kurs",
        "message": "Formularz zapisu zawiesza sie na kroku platnosci.",
    }
    payload.update(overrides)
    return payload


def test_anonymous_submission_with_contact_email_is_accepted():
    client = APIClient()

    response = client.post(REPORTS, _payload(contactEmail="gosc@example.com"), format="json")

    assert response.status_code == 201
    report = SupportReport.objects.get(uuid=response.data["uuid"])
    assert report.reporter is None
    assert report.contact_email == "gosc@example.com"
    assert report.surface == SupportSurface.WEB_PUBLIC
    assert report.status == SupportReportStatus.NEW


def test_anonymous_submission_without_contact_email_is_rejected():
    client = APIClient()

    response = client.post(REPORTS, _payload(), format="json")

    assert response.status_code == 400
    assert "contactEmail" in response.data


def test_a_contact_email_longer_than_its_column_is_refused_not_a_server_error():
    # Valid to EmailValidator up to 320 characters, while the column holds 254.
    email = f"{'a' * 64}@{'b' * 63}.{'c' * 63}.{'d' * 63}.pl"

    response = APIClient().post(REPORTS, _payload(contactEmail=email), format="json")

    assert response.status_code == 400
    assert "contactEmail" in response.data
    assert not SupportReport.objects.exists()


def test_authenticated_submission_takes_the_reporter_from_the_token(user):
    client = authenticated_client(user)

    response = client.post(REPORTS, _payload(surface=SupportSurface.WEB_APP), format="json")

    assert response.status_code == 201
    report = SupportReport.objects.get(uuid=response.data["uuid"])
    assert report.reporter == user
    # No sourceUuid/reporter field exists on the payload at all - the account
    # is read from the session, the same rule FunnelEventView documents.
    assert report.contact_email == ""


def test_auto_attached_context_round_trips(user):
    client = authenticated_client(user)

    response = client.post(
        REPORTS,
        _payload(
            surface=SupportSurface.MOBILE,
            appVersion="1.4.2",
            route="/moje-kursy",
            correlationId="abc123",
        ),
        format="json",
    )

    assert response.status_code == 201
    report = SupportReport.objects.get(uuid=response.data["uuid"])
    assert report.app_version == "1.4.2"
    assert report.route == "/moje-kursy"
    assert report.correlation_id == "abc123"


def test_submission_never_logs_the_report_body():
    """The submission event may carry identifiers only, never the free text."""
    logger = logging.getLogger("drively.test.support")

    with pytest.raises(ForbiddenLogField):
        log_event(logger, "support.report_created", message="cokolwiek napisze uzytkownik")


def test_first_responded_at_is_stamped_once_by_the_admin_action(user):
    report = SupportReport.objects.create(
        surface=SupportSurface.WEB_APP,
        subject="Problem z fakturą",
        message="Nie widzę faktury za ostatni miesiąc.",
        reporter=user,
    )
    staff = create_user(email="wsparcie@example.com", is_staff=True)
    admin_instance = SupportReportAdmin(SupportReport, AdminSite())

    class _Request:
        user = staff

    admin_instance.mark_in_review(_Request(), SupportReport.objects.filter(pk=report.pk))
    report.refresh_from_db()
    first_stamp = report.first_responded_at
    assert first_stamp is not None
    assert report.status == SupportReportStatus.IN_REVIEW

    admin_instance.mark_in_review(_Request(), SupportReport.objects.filter(pk=report.pk))
    report.refresh_from_db()
    assert report.first_responded_at == first_stamp


@throttle_rate("support_report_email", "1/hour")
def test_the_email_throttle_bounds_one_contact_address():
    cache.clear()
    client = APIClient()
    payload = _payload(contactEmail="powtarzalny@example.com")

    first = client.post(REPORTS, payload, format="json")
    second = client.post(REPORTS, payload, format="json")

    assert first.status_code == 201
    assert second.status_code == 429


@throttle_rate("support_report_email", "1/hour")
def test_the_email_throttle_does_not_bound_a_different_address():
    cache.clear()
    client = APIClient()

    client.post(REPORTS, _payload(contactEmail="pierwszy@example.com"), format="json")
    second = client.post(REPORTS, _payload(contactEmail="drugi@example.com"), format="json")

    assert second.status_code == 201


def test_a_non_dict_body_does_not_crash_the_email_throttle():
    """The throttle keys on the request body before validation runs, so a
    malformed body (a bare list, not an object) must not turn into a 500."""
    client = APIClient()

    response = client.post(REPORTS, [], format="json")

    assert response.status_code == 400


@pytest.mark.parametrize(
    "contact_email",
    [123, True, ["gosc@example.com"], {"a": 1}],
    ids=["number", "bool", "list", "object"],
)
def test_a_non_string_contact_email_does_not_crash_the_email_throttle(contact_email):
    response = APIClient().post(REPORTS, _payload(contactEmail=contact_email), format="json")

    assert response.status_code == 400
