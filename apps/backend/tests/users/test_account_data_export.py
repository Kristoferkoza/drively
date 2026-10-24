import json
from datetime import date

import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.common.models import SupportReport
from apps.driver_zone.choices import LearnerDeclarationKind
from apps.driver_zone.models import LearnerDeclaration
from apps.payments.choices import PaymentEntitlementGrantSource
from apps.payments.models import PaymentEntitlement
from apps.schools.models import CandidateProfile
from apps.users.models import UserLoginEvent
from apps.users.services.data_export import (
    NOT_EXPORTED,
    NOT_IN_THE_FILE,
    SECRET_FIELD_MARKERS,
    SECTIONS,
)
from tests.helpers.api import authenticated_client
from tests.helpers.users import create_person
from tests.users.user_keys import keys_to_a_user

pytestmark = pytest.mark.django_db

User = get_user_model()

EXPORT_URL = "/api/v1/auth/account/export/"


def _export(user) -> dict:
    client = authenticated_client(user)
    response = client.get(EXPORT_URL)

    assert response.status_code == 200, response.content
    return response


def test_export_is_one_downloadable_file_covering_every_app():
    person = create_person("eksport@example.com")

    response = _export(person)
    payload = json.loads(response.content)

    assert "attachment" in response["Content-Disposition"]
    assert str(person.uuid) in response["Content-Disposition"]

    # The criterion asks for data from all the apps, so the file has to name a
    # section from each of them rather than only from users.
    sections = {section["nazwa"] for section in payload["sekcje"]}
    assert "historia-logowan" in sections
    assert "strefa-kierowcy-przypomnienia" in sections
    assert "teoria-egzaminy-probne" in sections
    assert "kursy" in sections
    assert "zamowienia" in sections
    assert len(sections) == len(SECTIONS)

    assert payload["konto"]["email"] == "eksport@example.com"
    assert payload["konto"]["first_name"] == "Anna"
    # The person is told what the file leaves out and why, the form leads among it.
    assert payload["czego-plik-nie-zawiera"] == list(NOT_IN_THE_FILE)
    assert any("z formularza" in line for line in NOT_IN_THE_FILE)


def test_export_carries_the_persons_rows_and_nobody_elses():
    person = create_person("moje@example.com")
    other = create_person("obce@example.com")

    UserLoginEvent.objects.create(user=person, ip_address="192.0.2.10")
    UserLoginEvent.objects.create(user=other, ip_address="198.51.100.20")

    payload = json.loads(_export(person).content)
    logins = next(
        section for section in payload["sekcje"] if section["nazwa"] == "historia-logowan"
    )["dane"]

    assert [row["ip_address"] for row in logins] == ["192.0.2.10"]


def test_export_never_carries_a_credential():
    person = create_person("bezhasla@example.com")

    payload = json.loads(_export(person).content)

    # Checked on the keys of the rendered file, so a model that starts storing a secret is caught
    # here; section prose may mention the word.
    exported_keys = set(payload["konto"])
    for section in payload["sekcje"]:
        for row in section["dane"]:
            exported_keys.update(row)

    assert "password" in [field.attname for field in User._meta.concrete_fields]
    for key in exported_keys:
        assert not any(marker in key for marker in SECRET_FIELD_MARKERS), key


def test_export_requires_authentication():
    response = APIClient().get(EXPORT_URL)

    assert response.status_code == 401


def test_every_key_to_a_user_is_exported_or_excluded_with_a_reason():
    exported = {f"{section.model}.{section.owner_field}" for section in SECTIONS}
    keys = keys_to_a_user()

    undecided = sorted(keys - exported - set(NOT_EXPORTED))
    assert undecided == [], "export these or list them in NOT_EXPORTED with why"
    assert sorted(set(NOT_EXPORTED) - keys) == [], "NOT_EXPORTED names a key that is gone"
    assert sorted(exported & set(NOT_EXPORTED)) == []


def test_export_carries_the_candidate_profile_declarations_and_reports():
    person = create_person("kandydat@example.com")
    CandidateProfile.objects.create(user=person, pkk_number="12345678901234567890")
    LearnerDeclaration.objects.create(
        user=person,
        kind=LearnerDeclarationKind.PKK_APPLIED,
        happened_on=date(2026, 9, 1),
        note="Sprawa KK.123",
    )
    SupportReport.objects.create(reporter=person, message="Nie działa kalendarz.")

    sections = {
        section["nazwa"]: section["dane"]
        for section in json.loads(_export(person).content)["sekcje"]
    }

    assert sections["profil-kandydata"][0]["pkk_number"] == "12345678901234567890"
    assert sections["strefa-kierowcy-deklaracje"][0]["note"] == "Sprawa KK.123"
    assert sections["zgloszenia-problemow"][0]["message"] == "Nie działa kalendarz."


def test_export_carries_the_grant_reason_but_not_who_granted_it():
    person = create_person("dostep@example.com")
    clerk = create_person("biuro@example.com")
    PaymentEntitlement.objects.create(
        user=person,
        code="theory_access",
        label="Dostęp do teorii od OSK Test",
        grant_source=PaymentEntitlementGrantSource.SCHOOL,
        granted_by=clerk,
        grant_reason="Kurs opłacony gotówką w biurze",
        metadata={"sourceType": "school", "sourceId": "osk-test"},
    )

    sections = {
        section["nazwa"]: section["dane"]
        for section in json.loads(_export(person).content)["sekcje"]
    }

    [grant] = sections["dostepy"]
    assert grant["grant_reason"] == "Kurs opłacony gotówką w biurze"
    assert {"code", "label", "grant_source", "grant_reference", "expires_at"} <= grant.keys()
    assert "granted_by_id" not in grant
    assert "metadata" not in grant
