import pytest

from apps.schools.models import SchoolCourseOffer
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
    get_category,
)

pytestmark = pytest.mark.django_db


def test_school_course_offers_can_be_listed_by_pricing_staff():
    user = create_user("pricing-view@example.com")
    school = create_school("OSK Cennik")
    category = get_category("B")
    create_membership(user, school, {"canViewPricing": True})
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category,
        name="Kurs podstawowy",
        base_price=3200,
    )

    client = authenticated_client(user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/course-offers/")

    assert response.status_code == 200
    assert len(response.data) == 1
    assert response.data[0]["uuid"] == str(offer.uuid)
    assert response.data[0]["category"] == "B"
    assert response.data[0]["basePrice"] == 3200


def test_school_course_offer_crud_requires_management_permission():
    manager = create_user("pricing-manager@example.com")
    viewer = create_user("pricing-viewer@example.com")
    school = create_school("OSK CRUD Cennika")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    create_membership(viewer, school, {"canViewPricing": True})

    client = authenticated_client(viewer)
    forbidden_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/course-offers/",
        {
            "category": "B",
            "name": "Kurs podstawowy",
            "basePrice": 3300,
            "theoryHours": 30,
            "practiceHours": 30,
        },
        format="json",
    )
    assert forbidden_response.status_code == 403

    client = authenticated_client(manager)
    create_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/course-offers/",
        {
            "category": "B",
            "name": "Kurs podstawowy",
            "basePrice": 3300,
            "theoryHours": 30,
            "practiceHours": 30,
            "installmentsAvailable": True,
            "acceptsEnrollments": True,
        },
        format="json",
    )
    assert create_response.status_code == 201
    offer_uuid = create_response.data["uuid"]

    update_response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/course-offers/{offer_uuid}/",
        {
            "basePrice": 3500,
        },
        format="json",
    )
    assert update_response.status_code == 200
    assert update_response.data["basePrice"] == 3500

    deactivate_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/course-offers/{offer_uuid}/deactivate/"
    )
    assert deactivate_response.status_code == 200
    assert deactivate_response.data["isActive"] is False
    assert deactivate_response.data["acceptsEnrollments"] is False


def test_each_part_of_an_offer_saves_without_touching_the_others():
    """The offer page saves sales flags, variants and price scope as separate forms."""
    manager = create_user("pricing-parts@example.com")
    school = create_school("OSK Czesci Oferty")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    client = authenticated_client(manager)
    created = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/course-offers/",
        {
            "category": "B",
            "name": "Kurs podstawowy",
            "basePrice": 3300,
            "theoryHours": 30,
            "practiceHours": 30,
            "variants": [
                {
                    "variantType": "STANDARD",
                    "name": "Kurs standardowy",
                    "price": 3300,
                    "theoryHours": 30,
                    "practiceHours": 30,
                    "isDefault": True,
                    "isActive": True,
                    "acceptsEnrollments": True,
                }
            ],
            "scopeItems": [{"item": "INTERNAL_EXAM", "isIncluded": True, "note": ""}],
        },
        format="json",
    )
    assert created.status_code == 201
    url = f"/api/v1/schools/memberships/{school.uuid}/course-offers/{created.data['uuid']}/"

    flags = client.patch(url, {"installmentsAvailable": False}, format="json")
    assert flags.status_code == 200
    assert [variant["name"] for variant in flags.data["variants"]] == ["Kurs standardowy"]
    assert [scope["item"] for scope in flags.data["scopeItems"]] == ["INTERNAL_EXAM"]

    variants = client.patch(
        url,
        {
            "variants": [
                {
                    "uuid": flags.data["variants"][0]["uuid"],
                    "variantType": "STANDARD",
                    "name": "Kurs standardowy",
                    "price": 3400,
                    "theoryHours": 30,
                    "practiceHours": 30,
                    "isDefault": True,
                    "isActive": True,
                    "acceptsEnrollments": True,
                }
            ]
        },
        format="json",
    )
    assert variants.status_code == 200
    assert variants.data["installmentsAvailable"] is False
    assert variants.data["variants"][0]["price"] == 3400
    assert [scope["item"] for scope in variants.data["scopeItems"]] == ["INTERNAL_EXAM"]


def test_an_offer_is_not_saved_without_a_name():
    """A blank name on an edit would rename a live course to nothing."""
    manager = create_user("pricing-name-manager@example.com")
    school = create_school("OSK Nazwa Oferty")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    client = authenticated_client(manager)
    url = f"/api/v1/schools/memberships/{school.uuid}/course-offers/"
    offer = {"category": "B", "basePrice": 3300, "theoryHours": 30, "practiceHours": 30}

    missing = client.post(url, offer, format="json")
    blank = client.post(url, {**offer, "name": "  "}, format="json")
    created = client.post(url, {**offer, "name": "Kurs podstawowy"}, format="json")
    detail = f"{url}{created.data['uuid']}/"
    renamed_to_nothing = client.patch(detail, {"name": ""}, format="json")
    kept = client.patch(detail, {"basePrice": 3400}, format="json")

    assert missing.status_code == 400
    assert blank.status_code == 400
    assert renamed_to_nothing.status_code == 400
    assert kept.status_code == 200
    assert kept.data["name"] == "Kurs podstawowy"


def _pricing_manager(slug):
    manager = create_user(f"pricing-{slug}@example.com")
    school = create_school(f"OSK {slug}")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    return (
        authenticated_client(manager),
        f"/api/v1/schools/memberships/{school.uuid}/course-offers/",
    )


def test_an_offer_is_not_created_without_a_price_above_zero():
    """An offer at 0 zł read as free and let people enrol for nothing."""
    client, url = _pricing_manager("bez-ceny")
    offer = {"category": "B", "name": "Kurs podstawowy"}

    missing = client.post(url, offer, format="json")
    zero = client.post(url, {**offer, "basePrice": 0}, format="json")
    created = client.post(url, {**offer, "basePrice": 3300}, format="json")
    zero_variant = client.patch(
        f"{url}{created.data['uuid']}/",
        {"variants": [{"name": "Standard", "price": 0, "theoryHours": 30, "practiceHours": 30}]},
        format="json",
    )
    unpriced_variant = client.patch(
        f"{url}{created.data['uuid']}/",
        {"variants": [{"name": "Standard", "theoryHours": 30, "practiceHours": 30}]},
        format="json",
    )

    assert missing.status_code == 400
    assert "większą od 0 zł" in str(missing.data)
    assert zero.status_code == 400
    assert created.status_code == 201
    assert zero_variant.status_code == 400
    assert "większą od 0 zł" in str(zero_variant.data)
    assert unpriced_variant.status_code == 400
    assert "większą od 0 zł" in str(unpriced_variant.data)


@pytest.mark.parametrize(
    ("category", "theory", "practice"),
    [("D", 20, 60), ("B+E", 0, 15), ("AM", 6, 5)],
    ids=["d", "be", "am"],
)
def test_offer_hours_default_to_the_category_minimum(category, theory, practice):
    client, url = _pricing_manager(f"godziny-{category.lower().replace('+', '')}")

    response = client.post(
        url, {"category": category, "name": "Kurs", "basePrice": 4000}, format="json"
    )

    assert response.status_code == 201
    offer = SchoolCourseOffer.objects.get(uuid=response.data["uuid"])
    assert (offer.theory_hours, offer.practice_hours) == (theory, practice)


def _offer_with_two_variants(slug):
    from apps.schools.models import SchoolCourseVariant

    manager = create_user(f"variants-{slug}@example.com")
    school = create_school(f"OSK Warianty {slug}")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    offer = SchoolCourseOffer.objects.create(
        school=school, category=get_category("B"), name="Kurs B", base_price=3200
    )
    standard = SchoolCourseVariant.objects.create(
        course_offer=offer, name="Standardowy", price=3200, is_default=True
    )
    express = SchoolCourseVariant.objects.create(
        course_offer=offer, name="Przyspieszony", price=3900, variant_type="ACCELERATED"
    )
    base = f"/api/v1/schools/memberships/{school.uuid}/course-offers/{offer.uuid}/variants/"
    return manager, school, offer, standard, express, base


def test_one_variant_saves_and_goes_without_touching_the_others():
    manager, _school, offer, standard, express, base = _offer_with_two_variants("osobno")
    client = authenticated_client(manager)

    saved = client.patch(f"{base}{express.uuid}/", {"price": 4100}, format="json")
    added = client.post(
        base,
        {"name": "Automat", "price": 4500, "theoryHours": 30, "practiceHours": 30},
        format="json",
    )
    removed = client.delete(f"{base}{express.uuid}/")

    assert saved.status_code == 200
    assert {row["name"]: row["price"] for row in saved.data["variants"]} == {
        "Standardowy": 3200,
        "Przyspieszony": 4100,
    }
    assert added.status_code == 201
    assert removed.status_code == 204
    assert sorted(offer.variants.values_list("name", flat=True)) == ["Automat", "Standardowy"]
    standard.refresh_from_db()
    assert standard.price == 3200
    assert standard.is_default is True


def test_a_variant_keeps_the_offer_rules_one_at_a_time():
    manager, _school, offer, standard, express, base = _offer_with_two_variants("reguly")
    client = authenticated_client(manager)

    duplicate = client.patch(f"{base}{express.uuid}/", {"name": " standardowy "}, format="json")
    priceless = client.post(
        base, {"name": "Bez ceny", "theoryHours": 30, "practiceHours": 30}, format="json"
    )
    default = client.patch(f"{base}{express.uuid}/", {"isDefault": True}, format="json")

    assert duplicate.status_code == 400
    assert "Nazwy wariantów kursu muszą być unikalne." in str(duplicate.data)
    assert priceless.status_code == 400
    assert "price_required" in str(priceless.data)
    # The default mark moves rather than doubling: one default stays the rule.
    assert default.status_code == 200
    assert list(offer.variants.filter(is_default=True).values_list("name", flat=True)) == [
        "Przyspieszony"
    ]
    standard.refresh_from_db()
    assert standard.is_default is False


def test_a_variant_is_written_only_by_its_own_schools_pricing_managers():
    _manager, school, offer, _standard, express, base = _offer_with_two_variants("dostep")
    viewer = create_user("variants-viewer@example.com")
    create_membership(viewer, school, {"canViewPricing": True})
    stranger = create_user("variants-stranger@example.com")
    other_school = create_school("OSK Obca")
    create_membership(stranger, other_school, MANAGER_WORK_PERMISSIONS)
    foreign = base.replace(str(school.uuid), str(other_school.uuid))

    refused = [
        authenticated_client(viewer).patch(f"{base}{express.uuid}/", {"price": 1}, format="json"),
        authenticated_client(viewer).delete(f"{base}{express.uuid}/"),
        authenticated_client(viewer).post(base, {"name": "X", "price": 100}, format="json"),
    ]
    stranger_client = authenticated_client(stranger)
    unseen = [
        stranger_client.patch(f"{foreign}{express.uuid}/", {"price": 1}, format="json"),
        stranger_client.delete(f"{foreign}{express.uuid}/"),
        stranger_client.post(foreign, {"name": "X", "price": 100}, format="json"),
    ]

    assert [response.status_code for response in refused] == [403, 403, 403]
    assert [response.status_code for response in unseen] == [404, 404, 404]
    express.refresh_from_db()
    assert express.price == 3900
    assert offer.variants.count() == 2
