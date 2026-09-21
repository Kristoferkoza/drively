"""Free-text search on the panel's lists matches word by word.

A full name sits in two columns, so comparing the whole typed string with each
column found "Nowak" and never "Anna Nowak". Every list that searches by name
goes through ``filter_by_words``; the two list tests below show it end to end.
"""

from datetime import date

import pytest

from apps.common.search import filter_by_words
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.users.models import User
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

NAME_FIELDS = ("first_name", "last_name", "email")


def _people():
    return {
        "anna_nowak": create_user("search-a@example.com", first_name="Anna", last_name="Nowak"),
        "anna_kowalska": create_user(
            "search-b@example.com", first_name="Anna", last_name="Kowalska"
        ),
        "piotr_nowak": create_user("search-c@example.com", first_name="Piotr", last_name="Nowak"),
    }


def _found(query):
    return set(
        filter_by_words(User.objects.filter(email__startswith="search-"), query, NAME_FIELDS)
    )


def test_every_typed_word_has_to_match_some_field():
    people = _people()

    assert _found("Anna Nowak") == {people["anna_nowak"]}
    assert _found("Nowak") == {people["anna_nowak"], people["piotr_nowak"]}
    assert _found("Anna Zielinska") == set()


def test_the_order_case_and_spacing_of_the_words_do_not_matter():
    people = _people()

    for query in ("nowak anna", "  ANNA   nowak ", "Anna\tNowak"):
        assert _found(query) == {people["anna_nowak"]}


def test_a_blank_query_filters_nothing():
    people = _people()

    assert _found("") == set(people.values())
    assert _found("   ") == set(people.values())
    assert _found(None) == set(people.values())


def test_the_student_list_finds_a_full_name_as_it_finds_the_surname():
    school = create_school("OSK Szukanie Kursanci")
    manager = create_membership(
        create_user("search-manager@example.com"), school, MANAGER_WORK_PERMISSIONS
    )
    for slug, first_name, last_name in (
        ("a", "Anna", "Nowak"),
        ("b", "Anna", "Kowalska"),
    ):
        create_enrollment(
            user=create_user(
                f"search-student-{slug}@example.com", first_name=first_name, last_name=last_name
            ),
            school=school,
            category="B",
            course_label="Standardowy",
            status="ACTIVE",
            started_at=date(2026, 1, 10),
        )
    client = authenticated_client(manager.user)
    url = f"/api/v1/schools/memberships/{school.uuid}/students/"

    def names(query):
        response = client.get(url, {"search": query})
        assert response.status_code == 200
        return [item["fullName"] for item in response.data["items"]]

    assert names("Anna Nowak") == names("Nowak") == ["Anna Nowak"]


def test_the_staff_list_finds_a_full_name_as_it_finds_the_surname():
    school = create_school("OSK Szukanie Kadra")
    manager = create_membership(
        create_user("search-owner@example.com", first_name="Ewa", last_name="Szef"),
        school,
        MANAGER_WORK_PERMISSIONS,
    )
    for slug, first_name, last_name in (("a", "Jan", "Lis"), ("b", "Jan", "Wilk")):
        create_membership(
            create_user(
                f"search-staff-{slug}@example.com", first_name=first_name, last_name=last_name
            ),
            school,
            INSTRUCTOR_WORK_PERMISSIONS,
        )
    client = authenticated_client(manager.user)
    url = f"/api/v1/schools/memberships/{school.uuid}/staff/"

    def emails(query):
        response = client.get(url, {"search": query})
        assert response.status_code == 200
        return [item["email"] for item in response.data["items"]]

    assert emails("Jan Lis") == emails("Lis") == ["search-staff-a@example.com"]


def test_a_vehicle_is_found_by_make_and_model_together():
    from apps.schools.models import SchoolVehicle
    from apps.schools.selectors.vehicles import apply_school_vehicle_filters
    from tests.helpers.schools import create_vehicle, get_category

    school = create_school("OSK Szukanie Flota")
    category = get_category("B")
    yaris = create_vehicle(school, category, brand="Toyota", model="Yaris")
    create_vehicle(school, category, brand="Toyota", model="Corolla")
    create_vehicle(school, category, brand="Skoda", model="Fabia")
    fleet = SchoolVehicle.objects.filter(school=school)

    def found(query):
        return list(apply_school_vehicle_filters(fleet, {"search": query}))

    assert found("Toyota Yaris") == found("Yaris") == [yaris]


def test_two_words_may_match_two_different_related_rows():
    from django.contrib.auth.models import Group

    user = create_user("search-groups@example.com")
    user.groups.add(Group.objects.create(name="Alfa"), Group.objects.create(name="Beta"))

    found = filter_by_words(User.objects.all(), "Alfa Beta", ("groups__name",)).distinct()

    assert list(found) == [user]
