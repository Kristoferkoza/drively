from datetime import UTC, date, datetime

import pytest
from django.core.management import call_command
from django.test import override_settings
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.management.commands.seed_school_course_offers import (
    SEED_REGISTRY_PREFIX,
)
from apps.schools.models import (
    Branch,
    CourseEnrollment,
    CourseExam,
    CourseExamKind,
    CourseExamType,
    CourseTheoryMode,
    DrivingSchool,
    SchoolCourseOffer,
    SchoolCourseTheoryOption,
    SchoolCourseVariant,
    SchoolReview,
    SchoolService,
    SchoolServiceFulfillmentType,
    SchoolServicePurchaseContext,
    SchoolServiceType,
    SchoolVehicle,
    TheorySession,
)
from apps.schools.services.seed_course_offers import (
    SCHOOLS as SEEDED_SCHOOLS,
    delete_seed_schools,
)
from tests.helpers.schools import (
    create_enrollment,
    create_user,
    create_vehicle,
)

pytestmark = pytest.mark.django_db


def test_delete_seed_schools_tears_down_branch_scoped_resources():
    # Regression (IDENT-02): a seed reset must delete branch-scoped resources
    # (vehicles, enrollments, lessons, theory sessions) and the branches
    # themselves before the school delete, or the PROTECT ``branch`` FKs block
    # the cascading delete with ProtectedError. Reproduces the seed_demo_data
    # --with-synthetic-school-data failure with the smallest branch + referrers.
    #
    # The theory session is the one this test used to miss. It never broke on
    # seeded data - the scenario registry removes what the seed itself made -
    # so it only surfaced on rows created through the product, where a single
    # e2e run scheduling a class left the demo database unseedable.
    school = DrivingSchool.objects.create(
        name="Seed z oddziałem",
        city="Warszawa",
        registry_number=f"{SEED_REGISTRY_PREFIX}-BRANCH-TEARDOWN",
        registry_authority="Starosta",
    )
    branch = Branch.objects.create(school=school, name="Oddział główny")
    create_vehicle(school, LicenseCategory.objects.get(code="B"), branch=branch)
    create_enrollment(
        user=create_user("seed-branch-teardown-student@example.com"),
        school=school,
        branch=branch,
        category="B",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        practice_done=0,
        practice_required=30,
    )
    TheorySession.objects.create(
        school=school,
        branch=branch,
        topic="Pierwsza pomoc",
        location="Sala 1",
        starts_at=datetime(2026, 9, 15, 15, 0, tzinfo=UTC),
        ends_at=datetime(2026, 9, 15, 17, 0, tzinfo=UTC),
    )

    deleted = delete_seed_schools()

    assert deleted >= 1
    assert not DrivingSchool.objects.filter(pk=school.pk).exists()
    assert not Branch.objects.filter(pk=branch.pk).exists()
    assert not SchoolVehicle.objects.filter(school=school).exists()
    assert not CourseEnrollment.objects.filter(school=school).exists()
    assert not TheorySession.objects.filter(school=school).exists()


def expected_seed_schools():
    return SEEDED_SCHOOLS


def expected_active_seed_schools():
    return [school for school in SEEDED_SCHOOLS if school.get("is_active", True)]


def expected_active_seed_cities():
    return {school["city"] for school in expected_active_seed_schools()}


def expected_active_seed_offer_count():
    return sum(
        1
        for school in expected_active_seed_schools()
        for offer in school["offers"]
        if offer.get("is_active", True) and offer.get("accepts_enrollments", True)
    )


def expected_active_seed_schools_with_location():
    return [
        school
        for school in expected_active_seed_schools()
        if school.get("latitude") is not None and school.get("longitude") is not None
    ]


def expected_active_seed_cities_with_location():
    return {school["city"] for school in expected_active_seed_schools_with_location()}


def seeded_schools():
    return DrivingSchool.objects.filter(
        registry_number__startswith=SEED_REGISTRY_PREFIX,
    )


def active_seed_offers():
    return SchoolCourseOffer.objects.filter(
        school__registry_number__startswith=SEED_REGISTRY_PREFIX,
        school__is_active=True,
        is_active=True,
        accepts_enrollments=True,
    )


def test_seed_school_course_offers_has_map_coordinates_for_every_active_city():
    missing_cities = expected_active_seed_cities() - expected_active_seed_cities_with_location()

    assert missing_cities == set(), (
        "Every active city in the school seed must have at least one school with "
        "latitude and longitude so /api/v1/schools/public/cities/ can expose a "
        f"map marker. Missing cities: {', '.join(sorted(missing_cities))}"
    )


def test_seed_school_course_offers_exposes_coordinates_for_seeded_city_markers():
    call_command("seed_school_course_offers", verbosity=0)

    response = APIClient().get("/api/v1/schools/public/cities/")

    assert response.status_code == 200
    city_rows = {row["city"]: row for row in response.data}
    assert set(city_rows) == expected_active_seed_cities()

    missing_coordinate_cities = sorted(
        city for city, row in city_rows.items() if row["lat"] is None or row["lng"] is None
    )
    assert missing_coordinate_cities == [], (
        "Seeded public cities must be mappable. Missing city coordinates for: "
        f"{', '.join(missing_coordinate_cities)}"
    )

    torun = city_rows["Toruń"]
    assert torun["lat"] is not None
    assert torun["lng"] is not None
    assert torun["schoolCount"] >= 1


def test_seed_school_course_offers_creates_seed_dataset():
    call_command("seed_school_course_offers", verbosity=0)

    active_schools = seeded_schools().filter(is_active=True)
    active_offers = active_seed_offers()

    assert seeded_schools().count() == len(expected_seed_schools())
    assert active_schools.count() == len(expected_active_seed_schools())
    assert set(active_schools.values_list("city", flat=True)) == expected_active_seed_cities()
    assert not active_schools.filter(registry_authority="").exists()
    assert active_offers.count() == expected_active_seed_offer_count()
    assert (
        SchoolService.objects.filter(
            school__registry_number__startswith=SEED_REGISTRY_PREFIX,
        ).count()
        >= 40
    )
    assert active_schools.filter(
        latitude__isnull=False,
        longitude__isnull=False,
    ).count() == len(expected_active_seed_schools_with_location())
    assert not active_schools.filter(latitude__isnull=True, longitude__isnull=False).exists()
    assert not active_schools.filter(latitude__isnull=False, longitude__isnull=True).exists()
    assert active_offers.filter(category__code="B").count() >= 10
    assert active_offers.filter(category__code="D").exists()
    assert (
        SchoolVehicle.objects.filter(
            school__registry_number__startswith=SEED_REGISTRY_PREFIX,
            school__is_active=True,
            is_active=True,
        ).count()
        >= 30
    )
    assert (
        SchoolReview.objects.filter(
            school__registry_number__startswith=SEED_REGISTRY_PREFIX,
        ).count()
        == 0
    )
    assert (
        CourseExam.objects.filter(
            school__registry_number__startswith=SEED_REGISTRY_PREFIX,
        ).count()
        == 0
    )
    assert all(school.pass_rate == 0 for school in active_schools)
    assert not active_schools.filter(is_registry_verified=True).exists()
    assert (
        SchoolCourseVariant.objects.filter(
            course_offer__school__registry_number__startswith=SEED_REGISTRY_PREFIX,
            is_default=True,
            is_active=True,
        ).count()
        >= active_offers.count()
    )


def test_seed_school_course_offers_deletes_deprecated_seed_schools():
    DrivingSchool.objects.create(
        name="Deprecated regional seed",
        city="Pruszków",
        registry_number=f"{SEED_REGISTRY_PREFIX}-PRUSZKOW-START-PLUS",
        registry_authority="Starosta Pruszkowski",
    )

    call_command("seed_school_course_offers", verbosity=0)

    assert not DrivingSchool.objects.filter(city="Pruszków").exists()
    assert (
        set(seeded_schools().filter(is_active=True).values_list("city", flat=True))
        == expected_active_seed_cities()
    )


def test_seed_school_course_offers_is_idempotent():
    call_command("seed_school_course_offers", verbosity=0)
    first_school_count = seeded_schools().count()
    first_offer_count = SchoolCourseOffer.objects.filter(
        school__registry_number__startswith=SEED_REGISTRY_PREFIX,
    ).count()
    first_vehicle_count = SchoolVehicle.objects.filter(
        school__registry_number__startswith=SEED_REGISTRY_PREFIX,
    ).count()
    first_service_count = SchoolService.objects.filter(
        school__registry_number__startswith=SEED_REGISTRY_PREFIX,
    ).count()
    first_review_count = SchoolReview.objects.filter(
        school__registry_number__startswith=SEED_REGISTRY_PREFIX,
        status="PUBLIC",
    ).count()
    first_practical_attempt_count = CourseExam.objects.filter(
        school__registry_number__startswith=SEED_REGISTRY_PREFIX,
        kind=CourseExamKind.STATE,
        type=CourseExamType.PRACTICAL,
    ).count()

    call_command("seed_school_course_offers", verbosity=0)

    assert seeded_schools().count() == first_school_count
    assert (
        SchoolCourseOffer.objects.filter(
            school__registry_number__startswith=SEED_REGISTRY_PREFIX,
        ).count()
        == first_offer_count
    )
    assert (
        SchoolVehicle.objects.filter(
            school__registry_number__startswith=SEED_REGISTRY_PREFIX,
        ).count()
        == first_vehicle_count
    )
    assert (
        SchoolService.objects.filter(
            school__registry_number__startswith=SEED_REGISTRY_PREFIX,
        ).count()
        == first_service_count
    )
    assert (
        SchoolReview.objects.filter(
            school__registry_number__startswith=SEED_REGISTRY_PREFIX,
            status="PUBLIC",
        ).count()
        == first_review_count
    )
    assert (
        CourseExam.objects.filter(
            school__registry_number__startswith=SEED_REGISTRY_PREFIX,
            kind=CourseExamKind.STATE,
            type=CourseExamType.PRACTICAL,
        ).count()
        == first_practical_attempt_count
    )


def test_seed_school_course_offers_uses_theory_options_without_legacy_variants():
    call_command("seed_school_course_offers", verbosity=0)

    offer = SchoolCourseOffer.objects.get(
        school__slug="warszawa-autowera",
        category__code="B",
    )

    assert not offer.variants.filter(
        variant_type="E_LEARNING",
    ).exists()
    assert not SchoolCourseVariant.objects.filter(
        variant_type="E_LEARNING",
    ).exists()
    assert offer.variants.filter(name="Kurs B programowy").exists()
    assert not offer.variants.filter(name__icontains="e-learning").exists()
    assert offer.theory_options.filter(
        mode=CourseTheoryMode.ON_SITE,
        price_delta=0,
        is_default=True,
    ).exists()
    assert offer.theory_options.filter(
        mode=CourseTheoryMode.ONLINE,
        price_delta=0,
    ).exists()

    # L26-DATA-09: AUTOWERA's own B+E offer was removed, its live pricing page
    # no longer lists that category. Auto-Top's B+E offer is theory_hours=0
    # the same way and still exercises this path.
    none_theory_option = SchoolCourseTheoryOption.objects.filter(
        course_offer__school__slug="warszawa-auto-top",
        course_offer__category__code="B+E",
        mode=CourseTheoryMode.NONE,
    ).get()
    assert none_theory_option.is_default is True


def test_seed_school_course_offers_expands_real_service_catalog():
    call_command("seed_school_course_offers", verbosity=0)

    services = SchoolService.objects.filter(
        school__registry_number__startswith=SEED_REGISTRY_PREFIX,
        is_active=True,
    )

    assert services.count() >= 39
    assert not services.filter(
        available_standalone=True,
        standalone_price=0,
    ).exists()
    for service in services:
        service.full_clean()

    auto_kurs = DrivingSchool.objects.get(slug="warszawa-auto-kurs")
    auto_kurs_b = SchoolService.objects.get(
        school=auto_kurs,
        name="Jazda doszkalająca B",
    )
    assert auto_kurs_b.service_type == SchoolServiceType.DRIVING_HOURS
    assert auto_kurs_b.fulfillment_type == (SchoolServiceFulfillmentType.DRIVING_HOUR_BALANCE)
    assert (
        auto_kurs_b.get_unit_price_for_quantity(
            10,
            purchase_context=SchoolServicePurchaseContext.STANDALONE,
        )
        == 140
    )

    tarvo_medical = SchoolService.objects.get(
        school__slug="warszawa-tarvo",
        name="Badania lekarskie TARVO",
    )
    assert tarvo_medical.available_as_course_addon is True
    assert tarvo_medical.available_standalone is False
    assert tarvo_medical.course_addon_price == 0

    max_prawko_return = SchoolService.objects.get(
        school__slug="warszawa-osk-max-prawko",
        name="Powrót za kółko B",
    )
    assert max_prawko_return.min_quantity == 10
    assert max_prawko_return.max_quantity == 10
    assert (
        max_prawko_return.calculate_total_price(
            10,
            purchase_context=SchoolServicePurchaseContext.STANDALONE,
        )
        == 2190
    )


def test_seed_school_course_offers_exposes_real_standalone_and_free_addon_services():
    call_command("seed_school_course_offers", verbosity=0)

    client = APIClient()
    school = DrivingSchool.objects.get(slug="warszawa-warsaw-driving-school")
    school_response = client.get(f"/api/v1/schools/public/{school.uuid}/")

    assert school_response.status_code == 200
    standalone_service_names = {
        service["name"] for service in school_response.data["standaloneServices"]
    }
    assert {
        "Single driving lesson B",
        "Medical exam",
        "Automatic exam car rental",
    }.issubset(standalone_service_names)

    course_offer = SchoolCourseOffer.objects.get(
        school__slug="warszawa-osk-test",
        category__code="B",
    )
    course_response = client.get(f"/api/v1/schools/course-offers/{course_offer.uuid}/")

    assert course_response.status_code == 200
    free_addon = next(
        service
        for service in course_response.data["serviceAddons"]
        if service["name"] == "Materiały szkoleniowe"
    )
    assert free_addon["price"] == 0
    assert free_addon["availableAsCourseAddon"] is True
    assert free_addon["availableStandalone"] is False


@override_settings(FEATURE_MARKETPLACE=True)
def test_seed_school_course_offers_supports_public_search_variants():
    call_command("seed_school_course_offers", verbosity=0)

    client = APIClient()
    warsaw_response = client.get(
        "/api/v1/schools/search/",
        {"category": "B", "city": "Warszawa", "sort": "price"},
    )
    torun_response = client.get(
        "/api/v1/schools/search/",
        {"category": "B", "city": "Toruń", "sort": "price"},
    )
    auto_top_response = client.get(
        "/api/v1/schools/search/",
        {"category": "B", "query": "Auto-Top"},
    )
    professional_response = client.get(
        "/api/v1/schools/search/",
        {"category": "D", "sort": "pass_rate"},
    )
    distance_response = client.get(
        "/api/v1/schools/search/",
        {
            "category": "B",
            "latitude": "52.228482",
            "longitude": "20.970629",
            "radiusKm": "2",
            "sort": "distance",
        },
    )
    express_response = client.get(
        "/api/v1/schools/search/",
        {"category": "B", "courseMode": "EXPRESS"},
    )
    profile_only_response = client.get(
        "/api/v1/schools/search/",
        {"query": "SKILL"},
    )
    inactive_response = client.get(
        "/api/v1/schools/search/",
        {"query": "Archiwalny"},
    )

    assert warsaw_response.status_code == 200
    assert warsaw_response.data["totalCount"] >= 4
    assert all(
        "B" in item["categories"] and item["city"] == "Warszawa"
        for item in warsaw_response.data["items"]
    )

    if "Toruń" in expected_active_seed_cities():
        assert torun_response.status_code == 200
        assert torun_response.data["totalCount"] >= 1
        assert all(
            "B" in item["categories"] and item["city"] == "Toruń"
            for item in torun_response.data["items"]
        )

    assert auto_top_response.status_code == 200
    assert auto_top_response.data["totalCount"] == 1
    assert auto_top_response.data["items"][0]["name"] == "Auto-Top"

    assert professional_response.status_code == 200
    assert professional_response.data["totalCount"] >= 1
    assert all("D" in item["categories"] for item in professional_response.data["items"])
    assert all(
        item["city"] in expected_active_seed_cities()
        for item in professional_response.data["items"]
    )

    assert distance_response.status_code == 200
    assert distance_response.data["totalCount"] >= 1
    assert distance_response.data["items"][0]["distanceKm"] == 0
    assert distance_response.data["items"][0]["location"]["googleMapsUrl"]

    assert express_response.status_code == 200
    assert express_response.data["totalCount"] >= 1
    assert any(
        variant["variantType"] == "EXPRESS"
        for item in express_response.data["items"]
        for course in item["courses"]
        for variant in course["variants"]
    )

    assert profile_only_response.status_code == 200
    assert profile_only_response.data["totalCount"] == 0

    assert inactive_response.status_code == 200
    assert inactive_response.data["totalCount"] == 0


def test_seed_school_course_offers_adds_real_skill_profile_only():
    call_command("seed_school_course_offers", verbosity=0)

    school = DrivingSchool.objects.get(slug="warszawa-szkola-nauki-jazdy-skill")

    assert school.name == "Szkoła Nauki Jazdy SKILL"
    assert school.city == "Warszawa"
    assert school.street == "ul. Przykładowa 1"
    assert school.postal_code == "03-310"
    assert school.phone == "+48 500 100 300"
    assert school.email == ""
    assert school.website == "https://szkola.example/"
    assert school.reviews.count() == 0
    assert school.pass_rate == 0
    assert not school.is_registry_verified

    assert school.course_offers.count() == 0
    assert SchoolVehicle.objects.filter(school=school).count() == 0
    assert SchoolReview.objects.filter(school=school).count() == 0
    assert CourseExam.objects.filter(school=school).count() == 0


def test_seed_school_course_offers_adds_real_mdk_profile_only():
    call_command("seed_school_course_offers", verbosity=0)

    school = DrivingSchool.objects.get(slug="warszawa-nauka-jazdy-mdk")

    assert school.name == "Nauka Jazdy KLON"
    assert school.city == "Warszawa"
    assert school.street == "ul. Przykładowa 1"
    assert school.postal_code == "01-905"
    assert school.phone == "+48 500 100 300"
    assert school.email == ""
    assert school.website == "https://szkola.example/"
    assert school.reviews.count() == 0
    assert school.pass_rate == 0
    assert not school.is_registry_verified

    assert school.course_offers.count() == 0
    assert SchoolVehicle.objects.filter(school=school).count() == 0
    assert SchoolReview.objects.filter(school=school).count() == 0
    assert CourseExam.objects.filter(school=school).count() == 0


def test_seed_school_course_offers_adds_real_bosk_profile_only():
    call_command("seed_school_course_offers", verbosity=0)

    school = DrivingSchool.objects.get(slug="warszawa-bosk-bialolecki-osrodek-szkolenia-kierowcow")

    assert school.name == "NOSK - Nadrzeczny Ośrodek Szkolenia Kierowców"
    assert school.city == "Warszawa"
    assert school.street == "ul. Przykładowa 1"
    assert school.postal_code == "03-126"
    assert school.phone == "+48 500 100 300"
    assert school.email == ""
    assert school.website == ""
    assert school.reviews.count() == 0
    assert school.pass_rate == 0
    assert not school.is_registry_verified

    assert school.course_offers.count() == 0
    assert SchoolVehicle.objects.filter(school=school).count() == 0
    assert SchoolReview.objects.filter(school=school).count() == 0
    assert CourseExam.objects.filter(school=school).count() == 0


@pytest.mark.django_db
def test_seed_school_course_offers_records_public_data_provenance():
    """L26-DATA-08: a real profile carries the public source its identity data
    was confirmed against, plus the day of that confirmation.

    The two always travel together -- a date without a source would be an
    unfalsifiable claim -- and neither is allowed to imply that the school's
    entry in the official OSK register was checked, which is a separate and
    currently unconfirmed fact.
    """
    call_command("seed_school_course_offers", reset=True)

    seeded = DrivingSchool.objects.filter(registry_number__startswith=SEED_REGISTRY_PREFIX)
    assert seeded.exists()

    verified = seeded.filter(data_verified_at__isnull=False)
    assert verified.exists(), "expected at least one profile verified against a public source"
    for school in verified:
        assert school.data_source_url, f"{school.name} carries a date but no source"

    for school in seeded.filter(data_source_url=""):
        assert (
            school.data_verified_at is None
        ), f"{school.name} claims a verification date without a source"

    # Registry verification is deliberately NOT implied by source verification:
    # the official OSK register was not machine-readable, so nothing claims it.
    assert not seeded.filter(is_registry_verified=True).exists()
    assert not seeded.filter(registry_verified_at__isnull=False).exists()
