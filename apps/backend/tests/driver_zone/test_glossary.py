import pytest

from apps.driver_zone.models import DriverZoneGlossaryTerm
from tests.driver_zone.helpers import authenticated_client

pytestmark = pytest.mark.django_db


def test_driver_zone_glossary_returns_only_active_terms_ordered():
    pkk = DriverZoneGlossaryTerm.objects.create(
        slug="pkk",
        term="PKK",
        short_description="Profil kandydata na kierowcę.",
        description="Dłuższy opis profilu kandydata na kierowcę.",
        category="Przed kursem",
        source_label="Drively",
        source_url="https://example.com/pkk",
        order=20,
    )
    word = DriverZoneGlossaryTerm.objects.create(
        slug="word",
        term="WORD",
        short_description="Wojewódzki ośrodek ruchu drogowego.",
        order=10,
    )
    DriverZoneGlossaryTerm.objects.create(
        slug="archiwum",
        term="Archiwum",
        short_description="Nieaktywny wpis słownika.",
        is_active=False,
        order=1,
    )
    client = authenticated_client()

    response = client.get("/api/v1/driver-zone/glossary/")

    assert response.status_code == 200
    assert [item["slug"] for item in response.data["items"]] == ["word", "pkk"]
    assert response.data["items"][0]["uuid"] == str(word.uuid)
    assert response.data["items"][1] == {
        "uuid": str(pkk.uuid),
        "slug": "pkk",
        "term": "PKK",
        "description": "Profil kandydata na kierowcę.",
        "longDescription": "Dłuższy opis profilu kandydata na kierowcę.",
        "category": "Przed kursem",
        "sourceLabel": "Drively",
        "sourceUrl": "https://example.com/pkk",
        "updatedAt": response.data["items"][1]["updatedAt"],
    }


def test_driver_zone_glossary_is_readable_without_an_account():
    # Reversed by the owner's ruling of 2026-08-01 (decision A3, L26-DZ-04):
    # this used to assert 401. A definition reads the same for everyone, and
    # the formalities guide that renders it is now a public page.
    client = authenticated_client()
    client.force_authenticate(user=None)

    response = client.get("/api/v1/driver-zone/glossary/")

    assert response.status_code == 200
