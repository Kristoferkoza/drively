import pytest
from django.db import IntegrityError, transaction

from apps.schools.models import DrivingSchool, polish_slugify

pytestmark = pytest.mark.django_db


def create_school(name, **kwargs):
    return DrivingSchool.objects.create(name=name, city="Warszawa", **kwargs)


def test_polish_slugify_handles_polish_characters():
    # django.utils.text.slugify drops "L with stroke" (no NFKD decomposition)
    assert polish_slugify("Łódź") == "lodz"
    assert polish_slugify("Świętochłowice") == "swietochlowice"
    assert polish_slugify("Zielona Góra") == "zielona-gora"
    assert polish_slugify("OSK Żółta Strzała") == "osk-zolta-strzala"


def test_save_generates_slug_from_name():
    school = create_school("Auto Szkoła Kowalski")
    assert school.slug == "auto-szkola-kowalski"


def test_slug_collision_gets_numeric_suffix():
    first = create_school("Auto Szkoła Kowalski")
    second = create_school("Auto Szkoła Kowalski")
    third = create_school("Auto Szkoła Kowalski")
    assert first.slug == "auto-szkola-kowalski"
    assert second.slug == "auto-szkola-kowalski-2"
    assert third.slug == "auto-szkola-kowalski-3"


def test_slug_stable_on_rename():
    school = create_school("Auto Szkoła Kowalski")
    school.name = "Akademia Jazdy Kowalski"
    school.save()
    school.refresh_from_db()
    assert school.slug == "auto-szkola-kowalski"


def test_explicit_slug_is_preserved():
    school = create_school("Auto Szkoła Kowalski", slug="moj-wlasny-slug")
    assert school.slug == "moj-wlasny-slug"


def test_slug_unique_constraint_enforced_by_db():
    create_school("Szkoła A", slug="zajety-slug")
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            create_school("Szkoła B", slug="zajety-slug")


def test_blank_name_falls_back_to_default_slug():
    school = create_school("!!!")
    assert school.slug == "szkola-jazdy"
