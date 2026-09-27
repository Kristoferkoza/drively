"""A public review never publishes the author's e-mail, even when both name fields are empty:
the page is indexed, cached and in the sitemap.
"""

import pytest

from apps.schools.presenters.users import get_public_author_name
from tests.helpers.schools import create_user

pytestmark = pytest.mark.django_db


def test_a_full_name_becomes_first_name_and_surname_initial():
    user = create_user("anna@example.com", first_name="Anna", last_name="Kursantka")

    assert get_public_author_name(user) == "Anna K."


def test_an_empty_name_never_falls_back_to_the_email():
    user = create_user("jan.kowalski@gmail.com", first_name="", last_name="")

    name = get_public_author_name(user)

    assert "@" not in name
    assert name == "Kursant"


def test_a_first_name_alone_is_enough():
    user = create_user("solo@example.com", first_name="Marek", last_name="")

    assert get_public_author_name(user) == "Marek"
