import json
from datetime import date

import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.users.models import UserLoginEvent
from apps.users.services.data_export import SECRET_FIELD_MARKERS, SECTIONS
from tests.helpers.api import authenticated_client
from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db

User = get_user_model()

EXPORT_URL = "/api/v1/auth/account/export/"


def _create_person(email: str):
    return create_user(
        email=email,
        password="StrongPass123!",
        first_name="Anna",
        last_name="Kowalska",
        phone="+48 500 100 200",
        birth_date=date(1998, 4, 12),
    )


def _export(user) -> dict:
    client = authenticated_client(user)
    response = client.get(EXPORT_URL)

    assert response.status_code == 200, response.content
    return response


def test_export_is_one_downloadable_file_covering_every_app():
    person = _create_person("eksport@example.com")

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


def test_export_carries_the_persons_rows_and_nobody_elses():
    person = _create_person("moje@example.com")
    other = _create_person("obce@example.com")

    UserLoginEvent.objects.create(user=person, ip_address="192.0.2.10")
    UserLoginEvent.objects.create(user=other, ip_address="198.51.100.20")

    payload = json.loads(_export(person).content)
    logins = next(
        section for section in payload["sekcje"] if section["nazwa"] == "historia-logowan"
    )["dane"]

    assert [row["ip_address"] for row in logins] == ["192.0.2.10"]


def test_export_never_carries_a_credential():
    person = _create_person("bezhasla@example.com")

    payload = json.loads(_export(person).content)

    # Checked on the keys of the rendered file, not on the field list the
    # service builds, so a model that starts storing a secret is caught here
    # rather than in review. The prose of a section description may of course
    # mention the word.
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
