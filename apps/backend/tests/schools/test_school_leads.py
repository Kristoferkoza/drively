"""L26-SUPPLY-01: the public B2B interest form.

The endpoint is anonymous, so every guarantee has to hold server-side: consent
is a hard stop, attribution cannot be poisoned, the response says nothing back,
and there is no way to read a lead through the API at all.

The rate-limit test patches ``SimpleRateThrottle.THROTTLE_RATES`` for the same
reason the document-upload one does, DRF resolves that table at import time,
so ``override_settings`` does not reliably reach it.
"""

from unittest import mock

import pytest
from django.core.cache import cache
from django.db import IntegrityError, transaction
from rest_framework.test import APIClient
from rest_framework.throttling import SimpleRateThrottle

from apps.schools.models import (
    SchoolLead,
    SchoolLeadCity,
    SchoolLeadDeclineReason,
    SchoolLeadInstructorCount,
    SchoolLeadInterest,
    SchoolLeadSource,
    SchoolLeadStatus,
)
from tests.helpers.schools import create_user

pytestmark = pytest.mark.django_db

URL = "/api/v1/schools/public/school-leads/"

VALID = {
    "schoolName": "OSK Prawko Plus",
    "city": SchoolLeadCity.WARSAW,
    "contactName": "Anna Kowalska",
    "phone": "600 700 800",
    "email": "kontakt@prawkoplus.pl",
    "instructorCount": SchoolLeadInstructorCount.SMALL,
    "interests": [SchoolLeadInterest.MORE_STUDENTS, SchoolLeadInterest.ONLINE_PAYMENTS],
    "contactConsent": True,
}


@pytest.fixture(autouse=True)
def _clear_throttle_cache():
    cache.clear()
    yield
    cache.clear()


def _post(payload=None, **overrides):
    return APIClient().post(URL, {**(payload or VALID), **overrides}, format="json")


def test_school_can_submit_an_interest_form():
    response = _post()

    assert response.status_code == 201
    lead = SchoolLead.objects.get()
    assert lead.school_name == "OSK Prawko Plus"
    assert lead.status == SchoolLeadStatus.NEW
    assert lead.source == SchoolLeadSource.ORGANIC
    assert lead.marketing_consent is False
    assert lead.interests == [
        SchoolLeadInterest.MORE_STUDENTS,
        SchoolLeadInterest.ONLINE_PAYMENTS,
    ]


def test_marketing_consent_stamps_which_checkbox_text_was_agreed_to():
    """QA-MAIL-004: the moment is created_at, but the version has to survive too."""
    response = _post(marketingConsent=True)

    assert response.status_code == 201
    lead = SchoolLead.objects.get()
    assert lead.marketing_consent is True
    assert lead.marketing_consent_version == "1.0"


def test_declining_marketing_consent_leaves_no_version_to_misread_as_agreed():
    response = _post()

    assert response.status_code == 201
    lead = SchoolLead.objects.get()
    assert lead.marketing_consent is False
    assert lead.marketing_consent_version == ""


def test_response_carries_no_lead_data_back():
    """An anonymous caller must not be able to read anything it just wrote."""
    response = _post()

    assert response.status_code == 201
    assert not response.data


def test_contact_consent_is_a_hard_stop():
    response = _post(contactConsent=False)

    assert response.status_code == 400
    assert not SchoolLead.objects.exists()


def test_other_city_requires_the_typed_in_name():
    response = _post(city=SchoolLeadCity.OTHER)

    assert response.status_code == 400
    assert "cityOther" in response.data


def test_other_city_is_stored_as_an_expansion_signal():
    response = _post(city=SchoolLeadCity.OTHER, cityOther="Gdańsk")

    assert response.status_code == 201
    lead = SchoolLead.objects.get()
    assert lead.city == SchoolLeadCity.OTHER
    assert lead.city_label == "Gdańsk"


def test_a_named_city_clears_a_leftover_typed_in_one():
    response = _post(city=SchoolLeadCity.TORUN, cityOther="Gdańsk")

    assert response.status_code == 201
    assert SchoolLead.objects.get().city_other == ""


def test_unknown_source_degrades_to_organic():
    """Attribution arrives from the link, so it must not be poisonable."""
    response = _post(source="'; DROP TABLE--")

    assert response.status_code == 201
    assert SchoolLead.objects.get().source == SchoolLeadSource.ORGANIC


def test_known_source_is_kept():
    response = _post(source=SchoolLeadSource.REFERRAL)

    assert response.status_code == 201
    assert SchoolLead.objects.get().source == SchoolLeadSource.REFERRAL


def test_phone_without_enough_digits_is_rejected():
    response = _post(phone="zadzwonimy")

    assert response.status_code == 400
    assert not SchoolLead.objects.exists()


def test_honeypot_submission_looks_accepted_but_stores_nothing():
    """A bot told it failed retries without the trap; one told it worked stops."""
    response = _post(website="http://spam.example")

    assert response.status_code == 201
    assert not SchoolLead.objects.exists()


def test_duplicate_interests_are_collapsed():
    response = _post(interests=[SchoolLeadInterest.MORE_STUDENTS] * 3)

    assert response.status_code == 201
    assert SchoolLead.objects.get().interests == [SchoolLeadInterest.MORE_STUDENTS]


def test_the_form_cannot_be_read_back_through_the_api():
    """Leads are data about the competition: no school may list them (§ 7)."""
    _post()
    client = APIClient()
    client.force_authenticate(user=create_user("school-owner@example.com"))

    assert client.get(URL).status_code == 405


@mock.patch.dict(SimpleRateThrottle.THROTTLE_RATES, {"school_lead_create": "1/min"})
def test_submissions_are_rate_limited_per_address():
    assert _post().status_code == 201

    assert _post(email="druga@example.pl").status_code == 429
    assert SchoolLead.objects.count() == 1


def test_a_refusal_without_a_reason_cannot_be_stored():
    """The share of "because of the commission" is the PAY-01 test (§ 1)."""
    lead = SchoolLead.objects.create(
        school_name="OSK Test",
        city=SchoolLeadCity.WARSAW,
        contact_name="Jan Nowak",
        phone="600100200",
        email="jan@example.pl",
        instructor_count=SchoolLeadInstructorCount.SOLO,
        contact_consent=True,
    )

    lead.status = SchoolLeadStatus.DECLINED
    with pytest.raises(IntegrityError), transaction.atomic():
        lead.save()

    lead.refresh_from_db()
    lead.status = SchoolLeadStatus.DECLINED
    lead.decline_reason = SchoolLeadDeclineReason.COMMISSION
    lead.save()

    assert SchoolLead.objects.get().decline_reason == SchoolLeadDeclineReason.COMMISSION
