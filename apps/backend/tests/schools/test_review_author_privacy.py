"""A public review never publishes the author's e-mail address.

The panel-wide display helper falls back to the e-mail when both name fields
are empty. A review snapshots its author name onto a page that is indexable,
cached and listed in the sitemap, so a student who cleared their name for
privacy had their address published under a five-star rating instead.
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
