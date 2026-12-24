"""An offer says who verified it, when and what it covers: the platform awards the badge,
editing a compared field removes it, and an unanswered scope question is not a "no".
"""

import pytest
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    CourseOfferPriceSource,
    CourseOfferScopeItem,
    SchoolCourseOffer,
    SchoolCourseOfferScope,
    SchoolCourseVariant,
)
from apps.schools.permissions import OWNER_WORK_PERMISSIONS
from apps.schools.services.offer_verification import is_offer_comparable, verify_offer
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

SEARCH_URL = "/api/v1/schools/search/"


def _offer(school, **overrides):
    # One offer per school and category, so a test needing two of them has to say
    # which category the second one is for.
    code = overrides.pop("category_code", "B")
    return SchoolCourseOffer.objects.create(
        school=school,
        category=LicenseCategory.objects.get(code=code),
        base_price=overrides.pop("base_price", 3900),
        **overrides,
    )


def _scope(offer, item=CourseOfferScopeItem.INTERNAL_EXAM, is_included=True):
    return SchoolCourseOfferScope.objects.create(
        course_offer=offer,
        item=item,
        is_included=is_included,
    )


def _offer_url(school, offer=None):
    base = f"/api/v1/schools/memberships/{school.uuid}/course-offers/"
    return base if offer is None else f"{base}{offer.uuid}/"


def _manager_client(school, email):
    user = create_user(email)
    create_membership(user, school, OWNER_WORK_PERMISSIONS)
    return authenticated_client(user)


def test_editing_a_compared_field_withdraws_the_verification():
    school = create_school("OSK Weryfikacja")
    offer = _offer(school, price_source=CourseOfferPriceSource.PHONE_CONFIRMED)
    _scope(offer)
    reviewer = create_user("offer-reviewer@example.com", is_staff=True)
    verify_offer(offer=offer, verified_by=reviewer)

    client = _manager_client(school, "offer-edit-manager@example.com")
    response = client.patch(
        _offer_url(school, offer),
        {"category": "B", "basePrice": 4200},
        format="json",
    )

    assert response.status_code == 200
    offer.refresh_from_db()
    # The price changed, so nobody has checked this offer any more.
    assert offer.verified_at is None
    assert offer.verified_by is None
    assert response.data["isVerified"] is False


def test_renaming_an_offer_keeps_the_verification():
    # A rename does not make a checked price or scope untrue, and dropping the
    # badge for it would train schools never to tidy their own copy.
    school = create_school("OSK Nazwa")
    offer = _offer(school, price_source=CourseOfferPriceSource.PRICE_LIST)
    _scope(offer)
    reviewer = create_user("offer-rename-reviewer@example.com", is_staff=True)
    verify_offer(offer=offer, verified_by=reviewer)

    client = _manager_client(school, "offer-rename-manager@example.com")
    response = client.patch(
        _offer_url(school, offer),
        {"category": "B", "name": "Kurs weekendowy"},
        format="json",
    )

    assert response.status_code == 200
    offer.refresh_from_db()
    assert offer.verified_at is not None
    assert response.data["isVerified"] is True


def test_answering_a_scope_question_withdraws_the_verification():
    # The scope lives in another table but it is a compared field, so changing
    # it invalidates the check exactly like a price change does.
    school = create_school("OSK Zakres")
    offer = _offer(school, price_source=CourseOfferPriceSource.PRICE_LIST)
    _scope(offer)
    reviewer = create_user("offer-scope-reviewer@example.com", is_staff=True)
    verify_offer(offer=offer, verified_by=reviewer)

    client = _manager_client(school, "offer-scope-manager@example.com")
    response = client.patch(
        _offer_url(school, offer),
        {
            "category": "B",
            "scopeItems": [
                {"item": CourseOfferScopeItem.STATE_EXAM_FEE, "isIncluded": False},
            ],
        },
        format="json",
    )

    assert response.status_code == 200
    offer.refresh_from_db()
    assert offer.verified_at is None
    # The previous answer is gone rather than kept alongside: a scope the school
    # rewrote is the new scope, and a stale row would be compared as current.
    assert [scope.item for scope in offer.scope_items.all()] == [
        CourseOfferScopeItem.STATE_EXAM_FEE
    ]


def test_school_cannot_award_itself_the_verification():
    school = create_school("OSK Samozwaniec")
    client = _manager_client(school, "offer-self-manager@example.com")

    response = client.post(
        _offer_url(school),
        {
            "category": "B",
            "name": "Kurs podstawowy",
            "basePrice": 3900,
            "priceSource": CourseOfferPriceSource.SCHOOL_PANEL,
            "verifiedAt": "2026-07-30T10:00:00+02:00",
            "isVerified": True,
        },
        format="json",
    )

    assert response.status_code == 201
    offer = SchoolCourseOffer.objects.get(uuid=response.data["uuid"])
    # The write serializer has no such fields, so the payload is ignored rather
    # than honoured - which is the whole point of the badge.
    assert offer.verified_at is None
    assert response.data["isVerified"] is False


def test_drively_staff_verifies_and_can_withdraw_it():
    school = create_school("OSK Sprawdzona")
    offer = _offer(school, price_source=CourseOfferPriceSource.PHONE_CONFIRMED)
    _scope(offer)
    staff = create_user("offer-staff@example.com", is_staff=True)

    client = authenticated_client(staff)
    url = f"/api/v1/schools/admin/course-offers/{offer.uuid}/verification/"

    verified = client.post(url)
    assert verified.status_code == 200
    assert verified.data["isVerified"] is True
    assert verified.data["verifiedByName"] != ""

    withdrawn = client.delete(url)
    assert withdrawn.status_code == 200
    assert withdrawn.data["isVerified"] is False


def test_a_school_member_cannot_reach_the_verification_endpoint():
    school = create_school("OSK Bez dostępu")
    offer = _offer(school)
    client = _manager_client(school, "offer-outsider-manager@example.com")

    response = client.post(f"/api/v1/schools/admin/course-offers/{offer.uuid}/verification/")

    assert response.status_code == 403


def test_public_search_shows_an_unverified_offer_but_calls_it_incomparable():
    school = create_school("OSK Niesprawdzona")
    _offer(school)

    response = APIClient().get(SEARCH_URL, {"category": "B"})

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    offer_payload = response.data["items"][0]["courses"][0]
    assert offer_payload["isVerified"] is False
    assert offer_payload["isComparable"] is False
    # An unanswered scope question is absent, never false.
    assert offer_payload["scope"] == []


def test_comparability_needs_verification_a_price_source_and_a_described_scope():
    school = create_school("OSK Porownywalna")
    offer = _offer(school)
    reviewer = create_user("offer-comparable-reviewer@example.com", is_staff=True)

    verify_offer(offer=offer, verified_by=reviewer)
    offer.refresh_from_db()
    # Verified, but nobody said where the price came from or what it covers.
    assert is_offer_comparable(offer) is False

    offer.price_source = CourseOfferPriceSource.PRICE_LIST
    offer.save(update_fields=["price_source", "updated_at"])
    offer.refresh_from_db()
    # A price with no described scope is a number with no context; lining it up
    # against a described one invites reading missing data as value.
    assert is_offer_comparable(offer) is False

    _scope(offer)
    offer.refresh_from_db()
    assert is_offer_comparable(offer) is True


def test_the_panel_list_tells_the_school_which_offers_are_comparable():
    """Comparability is sent, not re-derived by each client, which would drift silently
    from the search that decides.
    """
    school = create_school("OSK Lista")
    described = _offer(school, price_source=CourseOfferPriceSource.PRICE_LIST)
    _scope(described)
    verify_offer(offer=described, verified_by=create_user("lista-staff@example.com"))
    bare = _offer(school, category_code="A", base_price=4200)

    client = _manager_client(school, "lista-manager@example.com")
    response = client.get(_offer_url(school))

    assert response.status_code == 200
    by_uuid = {item["uuid"]: item for item in response.data}
    assert by_uuid[str(described.uuid)]["isComparable"] is True
    assert by_uuid[str(described.uuid)]["isVerified"] is True
    assert by_uuid[str(bare.uuid)]["isComparable"] is False
    # The unverified one still appears: invisible and incomparable are different
    # answers, and hiding it would punish the school for Drively's queue.
    assert by_uuid[str(bare.uuid)]["isVerified"] is False


@pytest.mark.parametrize("write", ["add", "reprice", "remove", "nested"])
def test_changing_what_a_variant_costs_withdraws_the_verification(write):
    school = create_school("OSK Wariant")
    offer = _offer(school, price_source=CourseOfferPriceSource.PRICE_LIST)
    variant = SchoolCourseVariant.objects.create(
        course_offer=offer, name="Standard", price=3900, theory_hours=30, practice_hours=30
    )
    verify_offer(
        offer=offer, verified_by=create_user("variant-reviewer@example.com", is_staff=True)
    )
    client = _manager_client(school, "variant-manager@example.com")
    variants_url = f"{_offer_url(school, offer)}variants/"
    new_variant = {"name": "Weekend", "price": 4300, "theoryHours": 30, "practiceHours": 30}

    response = {
        "add": lambda: client.post(variants_url, new_variant, format="json"),
        "reprice": lambda: client.patch(
            f"{variants_url}{variant.uuid}/", {"price": 4500}, format="json"
        ),
        "remove": lambda: client.delete(f"{variants_url}{variant.uuid}/"),
        "nested": lambda: client.patch(
            _offer_url(school, offer),
            {"variants": [{"uuid": str(variant.uuid), "price": 4500}]},
            format="json",
        ),
    }[write]()

    assert response.status_code in (200, 201, 204), response.content
    offer.refresh_from_db()
    assert offer.verified_at is None


def test_renaming_a_variant_keeps_the_verification():
    school = create_school("OSK Nazwa Wariantu")
    offer = _offer(school, price_source=CourseOfferPriceSource.PRICE_LIST)
    variant = SchoolCourseVariant.objects.create(
        course_offer=offer, name="Standard", price=3900, theory_hours=30, practice_hours=30
    )
    verify_offer(offer=offer, verified_by=create_user("rename-variant@example.com", is_staff=True))
    client = _manager_client(school, "rename-variant-manager@example.com")

    response = client.patch(
        f"{_offer_url(school, offer)}variants/{variant.uuid}/",
        {"name": "Kurs podstawowy"},
        format="json",
    )

    assert response.status_code == 200
    offer.refresh_from_db()
    assert offer.verified_at is not None
