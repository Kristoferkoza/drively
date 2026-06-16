import pytest
from django.core.management import call_command
from rest_framework.test import APIClient

from apps.schools.management.commands.seed_school_course_offers import (
    SEED_REGISTRY_PREFIX,
)
from apps.schools.models import (
    CourseExam,
    CourseExamKind,
    CourseExamType,
    DrivingSchool,
    SchoolCourseExtra,
    SchoolCourseOffer,
    SchoolCourseVariant,
    SchoolInstructor,
    SchoolReview,
    SchoolService,
    SchoolServicePurchaseContext,
    SchoolServiceType,
    SchoolVehicle,
    VehicleTransmission,
)

pytestmark = pytest.mark.django_db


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


def test_seed_school_course_offers_creates_warsaw_city_dataset():
    call_command("seed_school_course_offers", verbosity=0)

    active_schools = seeded_schools().filter(is_active=True)
    active_offers = active_seed_offers()

    assert seeded_schools().count() == 15
    assert active_schools.count() == 15
    assert set(active_schools.values_list("city", flat=True)) == {"Warszawa"}
    assert (
        active_schools.filter(
            registry_authority="Prezydent m.st. Warszawy",
        ).count()
        == active_schools.count()
    )
    assert active_offers.count() == 37
    assert SchoolService.objects.filter(
        school__registry_number__startswith=SEED_REGISTRY_PREFIX,
    ).count() >= 18
    assert (
        active_schools.filter(
            latitude__isnull=False,
            longitude__isnull=False,
        ).count()
        == active_schools.count()
    )
    assert active_offers.filter(category__code="B").count() >= 10
    assert active_offers.filter(category__code="D").exists()
    assert SchoolVehicle.objects.filter(
        school__registry_number__startswith=SEED_REGISTRY_PREFIX,
        school__is_active=True,
        is_active=True,
    ).count() >= 30
    assert SchoolReview.objects.filter(
        school__registry_number__startswith=SEED_REGISTRY_PREFIX,
    ).count() == 0
    assert SchoolInstructor.objects.filter(
        school__registry_number__startswith=SEED_REGISTRY_PREFIX,
    ).count() == 0
    assert CourseExam.objects.filter(
        school__registry_number__startswith=SEED_REGISTRY_PREFIX,
    ).count() == 0
    assert all(school.review_count == 0 for school in active_schools)
    assert all(school.pass_rate == 0 for school in active_schools)
    assert not active_schools.filter(is_registry_verified=True).exists()
    assert SchoolCourseVariant.objects.filter(
        course_offer__school__registry_number__startswith=SEED_REGISTRY_PREFIX,
        is_default=True,
        is_active=True,
    ).count() >= active_offers.count()


def test_seed_school_course_offers_deletes_deprecated_seed_schools():
    DrivingSchool.objects.create(
        name="Deprecated regional seed",
        city="Pruszków",
        registry_number=f"{SEED_REGISTRY_PREFIX}-PRUSZKOW-START-PLUS",
        registry_authority="Starosta Pruszkowski",
    )

    call_command("seed_school_course_offers", verbosity=0)

    assert not DrivingSchool.objects.filter(city="Pruszków").exists()
    assert set(
        seeded_schools().filter(is_active=True).values_list("city", flat=True)
    ) == {"Warszawa"}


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


def test_seed_school_course_offers_supports_public_search_variants():
    call_command("seed_school_course_offers", verbosity=0)

    client = APIClient()
    warsaw_response = client.get(
        "/api/v1/schools/search/",
        {"kategoria": "B", "miasto": "Warszawa", "sortowanie": "price"},
    )
    auto_top_response = client.get(
        "/api/v1/schools/search/",
        {"kategoria": "B", "nazwa": "Auto-Top"},
    )
    professional_response = client.get(
        "/api/v1/schools/search/",
        {"kategoria": "D", "sortowanie": "pass_rate"},
    )
    distance_response = client.get(
        "/api/v1/schools/search/",
        {
            "kategoria": "B",
            "latitude": "52.228482",
            "longitude": "20.970629",
            "radiusKm": "2",
            "sortowanie": "distance",
        },
    )
    express_response = client.get(
        "/api/v1/schools/search/",
        {"kategoria": "B", "trybKursu": "EXPRESS"},
    )
    profile_only_response = client.get(
        "/api/v1/schools/search/",
        {"nazwa": "SKILL"},
    )
    inactive_response = client.get(
        "/api/v1/schools/search/",
        {"nazwa": "Archiwalny"},
    )

    assert warsaw_response.status_code == 200
    assert warsaw_response.data["totalCount"] >= 4
    assert all(
        "B" in item["categories"] and item["city"] == "Warszawa"
        for item in warsaw_response.data["items"]
    )

    assert auto_top_response.status_code == 200
    assert auto_top_response.data["totalCount"] == 1
    assert auto_top_response.data["items"][0]["name"] == "Auto-Top"

    assert professional_response.status_code == 200
    assert professional_response.data["totalCount"] >= 1
    assert all(item["city"] == "Warszawa" for item in professional_response.data["items"])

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


def test_seed_school_course_offers_adds_real_autowera_profile_without_synthetic_metrics():
    call_command("seed_school_course_offers", verbosity=0)

    autowera = DrivingSchool.objects.get(slug="warszawa-autowera")

    assert autowera.name == "AUTOWERA"
    assert autowera.city == "Warszawa"
    assert autowera.street == "ul. Przykładowa 1"
    assert autowera.phone == "+48 500 100 300"
    assert autowera.email == "kontakt@szkola.example"
    assert autowera.website == "https://autowera.example/"
    assert autowera.rating == 0
    assert autowera.review_count == 0
    assert autowera.pass_rate == 0
    assert not autowera.is_registry_verified

    assert set(
        autowera.course_offers.filter(is_active=True).values_list(
            "category__code",
            flat=True,
        )
    ) == {"A1", "A2", "A", "B", "B+E"}
    autowera_b_offer = autowera.course_offers.get(category__code="B")
    assert autowera_b_offer.base_price == 4800
    assert autowera_b_offer.variants.filter(variant_type="STANDARD", price=4800).exists()
    assert autowera_b_offer.variants.filter(variant_type="EXTENDED", price=6200).exists()
    assert autowera_b_offer.variants.filter(variant_type="EXPRESS", price=5300).exists()
    assert autowera_b_offer.variants.filter(variant_type="INDIVIDUAL", price=5500).exists()
    assert autowera_b_offer.variants.filter(variant_type="AUTOMATIC", price=5000).exists()
    assert not autowera_b_offer.variants.filter(variant_type="REFRESHER").exists()
    refresher_extra = autowera_b_offer.extras.get(name="Jazda doszkalająca B")
    assert refresher_extra.price == 160
    assert refresher_extra.unit_label == "godz."
    assert refresher_extra.max_quantity == 50
    assert refresher_extra.discount_rules == [{"minQuantity": 10, "unitPrice": 150}]
    assert refresher_extra.calculate_total_price(10) == 1500
    refresher_service = autowera.services.get(name="Jazda doszkalająca B")
    assert refresher_service.service_type == SchoolServiceType.DRIVING_HOURS
    assert refresher_service.course_addon_price == 160
    assert refresher_service.standalone_price == 190
    assert refresher_service.available_as_course_addon
    assert refresher_service.available_standalone
    assert refresher_service.calculate_total_price(
        10,
        purchase_context=SchoolServicePurchaseContext.COURSE_ADDON,
    ) == 1500
    assert refresher_service.calculate_total_price(
        10,
        purchase_context=SchoolServicePurchaseContext.STANDALONE,
    ) == 1800
    assert autowera.services.get(name="Badania lekarskie u partnera").standalone_price == 250
    assert autowera.course_offers.get(category__code="B+E").practice_hours == 15
    assert set(
        SchoolVehicle.objects.filter(school=autowera, brand="Suzuki").values_list(
            "model",
            flat=True,
        )
    ) == {"Swift", "Swift Hybrid CVT", "SFV650 Gladius ABS"}
    assert set(
        SchoolVehicle.objects.filter(school=autowera, brand="Yamaha").values_list(
            "model",
            flat=True,
        )
    ) == {"MT-07A ABS", "RE29 MT125A"}
    assert SchoolReview.objects.filter(school=autowera).count() == 0
    assert SchoolInstructor.objects.filter(school=autowera).count() == 0
    assert CourseExam.objects.filter(school=autowera).count() == 0


def test_seed_school_course_offers_adds_real_tarvo_profile_without_synthetic_metrics():
    call_command("seed_school_course_offers", verbosity=0)

    tarvo = DrivingSchool.objects.get(slug="warszawa-tarvo")

    assert tarvo.name == "TARVO"
    assert tarvo.city == "Warszawa"
    assert tarvo.street == "ul. Przykładowa 1"
    assert tarvo.postal_code == "01-466"
    assert tarvo.phone == "+48 500 100 300"
    assert tarvo.email == "kontakt@szkola.example"
    assert tarvo.website == "https://www.tarvo.pl/"
    assert tarvo.rating == 0
    assert tarvo.review_count == 0
    assert tarvo.pass_rate == 0
    assert not tarvo.is_registry_verified

    assert set(
        tarvo.course_offers.filter(is_active=True).values_list(
            "category__code",
            flat=True,
        )
    ) == {"AM", "A1", "A2", "A", "B"}

    b_offer = tarvo.course_offers.get(category__code="B")
    assert b_offer.base_price == 5200
    assert b_offer.theory_hours == 30
    assert b_offer.practice_hours == 30
    assert b_offer.installments_available
    assert b_offer.variants.filter(
        name="Kurs B manual",
        price=5200,
        practice_hours=31,
        is_default=True,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="AUTOMATIC",
        name="Kurs B automat",
        price=5200,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="E_LEARNING",
        name="Kurs B z wykładami LIVE",
        price=5200,
    ).exists()
    refresher_extra = b_offer.extras.get(name="Jazda doszkalająca B")
    assert refresher_extra.price == 180
    assert refresher_extra.unit_label == "godz."
    assert refresher_extra.max_quantity == 50
    assert refresher_extra.discount_rules == [{"minQuantity": 10, "unitPrice": 170}]
    assert refresher_extra.calculate_total_price(10) == 1700
    assert b_offer.extras.get(name="Pakiet Wróć do jazdy").price == 1800
    assert b_offer.extras.get(name="Podstawienie auta na egzamin B automat").price == 300
    tarvo_b_refresher = tarvo.services.get(name="Jazda doszkalająca B")
    assert tarvo_b_refresher.course_addon_price == 180
    assert tarvo_b_refresher.standalone_price == 180
    assert tarvo_b_refresher.calculate_total_price(
        10,
        purchase_context=SchoolServicePurchaseContext.STANDALONE,
    ) == 1700
    tarvo_a_refresher = tarvo.services.get(name="Jazda doszkalająca A")
    assert tarvo_a_refresher.course_addon_price == 180
    assert tarvo_a_refresher.standalone_price == 200
    assert tarvo_a_refresher.get_unit_price_for_quantity(
        1,
        purchase_context=SchoolServicePurchaseContext.STANDALONE,
        has_school_course=True,
    ) == 180
    assert tarvo.services.get(name="Pakiet Wróć do jazdy").available_standalone
    assert tarvo.services.get(name="Badania lekarskie TARVO").standalone_price == 0

    a_offer = tarvo.course_offers.get(category__code="A")
    assert a_offer.base_price == 4200
    assert a_offer.variants.filter(name="Kurs A Yamaha MT-07", price=4200).exists()
    assert a_offer.variants.filter(
        variant_type="PRACTICE_ONLY",
        name="Kurs A po A2",
        price=2100,
        practice_hours=11,
    ).exists()

    a2_offer = tarvo.course_offers.get(category__code="A2")
    assert a2_offer.base_price == 4200
    assert a2_offer.variants.filter(name="Kurs A2 Yamaha MT-07", price=4200).exists()
    assert a2_offer.variants.filter(
        variant_type="PRACTICE_ONLY",
        name="Kurs A2 po A1",
        price=2100,
        practice_hours=11,
    ).exists()

    assert tarvo.course_offers.get(category__code="A1").base_price == 4000
    assert tarvo.course_offers.get(category__code="AM").base_price == 2100
    assert set(
        SchoolVehicle.objects.filter(school=tarvo, brand="Toyota").values_list(
            "model",
            "transmission",
        )
    ) == {("Aygo X", VehicleTransmission.AUTOMATIC)}
    assert SchoolVehicle.objects.filter(
        school=tarvo,
        brand="Suzuki",
        model="Swift",
    ).exists()
    assert SchoolVehicle.objects.filter(
        school=tarvo,
        brand="Hyundai",
        model="i20",
    ).exists()
    assert set(
        SchoolVehicle.objects.filter(school=tarvo, brand="Yamaha").values_list(
            "model",
            flat=True,
        )
    ) == {"MT-07 ABS"}
    assert SchoolVehicle.objects.filter(school=tarvo, brand="Romet").exists()
    assert SchoolVehicle.objects.filter(school=tarvo, brand="Kymco").exists()
    assert SchoolReview.objects.filter(school=tarvo).count() == 0
    assert SchoolInstructor.objects.filter(school=tarvo).count() == 0
    assert CourseExam.objects.filter(school=tarvo).count() == 0


def test_seed_school_course_offers_adds_real_auto_kurs_profile_without_synthetic_metrics():
    call_command("seed_school_course_offers", verbosity=0)

    auto_kurs = DrivingSchool.objects.get(slug="warszawa-auto-kurs")

    assert auto_kurs.name == "Auto Kurs"
    assert auto_kurs.city == "Warszawa"
    assert auto_kurs.street == "ul. Przykładowa 1"
    assert auto_kurs.phone == "+48 +48 500 100 300"
    assert auto_kurs.email == "kontakt@szkola.example"
    assert auto_kurs.website == "https://szkola.example/"
    assert auto_kurs.rating == 0
    assert auto_kurs.review_count == 0
    assert auto_kurs.pass_rate == 0
    assert not auto_kurs.is_registry_verified

    assert set(
        auto_kurs.course_offers.filter(is_active=True).values_list(
            "category__code",
            flat=True,
        )
    ) == {"A1", "A2", "A", "B", "B+E", "C", "C+E", "D"}

    b_offer = auto_kurs.course_offers.get(category__code="B")
    assert b_offer.base_price == 4200
    assert b_offer.practice_hours == 30
    assert b_offer.variants.filter(name="Kurs B stacjonarny", price=4200).exists()
    assert b_offer.variants.filter(variant_type="E_LEARNING", price=4200).exists()
    assert b_offer.variants.filter(
        name="Kurs B po B1",
        price=3300,
        theory_hours=0,
        practice_hours=20,
    ).exists()
    refresher_extra = b_offer.extras.get(name="Jazda doszkalająca B")
    assert refresher_extra.price == 150
    assert refresher_extra.unit_label == "godz."
    assert refresher_extra.max_quantity == 50
    assert refresher_extra.discount_rules == [{"minQuantity": 10, "unitPrice": 140}]
    assert refresher_extra.calculate_total_price(10) == 1400

    c_plus_e_offer = auto_kurs.course_offers.get(category__code="C+E")
    assert c_plus_e_offer.base_price == 6500
    assert c_plus_e_offer.variants.filter(name="Kurs E do C", price=6500).exists()
    assert c_plus_e_offer.variants.filter(
        name="Kurs zintegrowany C+E do C",
        price=9500,
        theory_hours=20,
        practice_hours=45,
    ).exists()

    assert set(
        SchoolVehicle.objects.filter(school=auto_kurs, brand="Suzuki").values_list(
            "model",
            flat=True,
        )
    ) == {"Swift", "Gladius"}
    assert SchoolVehicle.objects.filter(
        school=auto_kurs,
        brand="Hyundai",
        model="i20",
    ).exists()
    assert SchoolVehicle.objects.filter(
        school=auto_kurs,
        brand="Yamaha",
        model="MT-07",
    ).exists()
    assert SchoolReview.objects.filter(school=auto_kurs).count() == 0
    assert SchoolInstructor.objects.filter(school=auto_kurs).count() == 0
    assert CourseExam.objects.filter(school=auto_kurs).count() == 0


def test_seed_school_course_offers_adds_real_dobra_auto_szkola_profile_without_synthetic_metrics():
    call_command("seed_school_course_offers", verbosity=0)

    dobra = DrivingSchool.objects.get(slug="warszawa-dobra-auto-szkola")

    assert dobra.name == "Zielona Auto Szkoła"
    assert dobra.city == "Warszawa"
    assert dobra.street == "ul. Przykładowa 1"
    assert dobra.phone == "+48 500 100 300"
    assert dobra.email == "kontakt@szkola.example"
    assert dobra.website == "https://szkola.example/"
    assert dobra.rating == 0
    assert dobra.review_count == 0
    assert dobra.pass_rate == 0
    assert not dobra.is_registry_verified

    assert set(
        dobra.course_offers.filter(is_active=True).values_list(
            "category__code",
            flat=True,
        )
    ) == {"B"}

    b_offer = dobra.course_offers.get(category__code="B")
    assert b_offer.base_price == 3500
    assert b_offer.practice_hours == 30
    assert b_offer.variants.filter(
        name="Kurs B standardowy",
        price=3500,
        practice_hours=30,
        is_default=True,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="AUTOMATIC",
        name="Kurs B automat",
        price=4000,
    ).exists()
    assert b_offer.variants.filter(
        name="Kurs B Suzuki Swift 1.2",
        price=3800,
    ).exists()
    assert b_offer.extras.get(name="Badania lekarskie").price == 240
    assert b_offer.extras.get(name="E-learning").price == 50

    assert set(
        SchoolVehicle.objects.filter(school=dobra).values_list(
            "brand",
            "model",
        )
    ) == {("Hyundai", "i20"), ("Suzuki", "Swift 1.2")}
    assert SchoolReview.objects.filter(school=dobra).count() == 0
    assert SchoolInstructor.objects.filter(school=dobra).count() == 0
    assert CourseExam.objects.filter(school=dobra).count() == 0


def test_seed_school_course_offers_adds_real_osk_test_profile_without_synthetic_metrics():
    call_command("seed_school_course_offers", verbosity=0)

    osk_test = DrivingSchool.objects.get(slug="warszawa-osk-test")

    assert osk_test.name == "OSK ALEJA"
    assert osk_test.city == "Warszawa"
    assert osk_test.street == "ul. Przykładowa 1"
    assert osk_test.phone == "+48 500 100 300"
    assert osk_test.email == ""
    assert osk_test.website == "https://szkola.example/"
    assert osk_test.rating == 0
    assert osk_test.review_count == 0
    assert osk_test.pass_rate == 0
    assert not osk_test.is_registry_verified

    assert set(
        osk_test.course_offers.filter(is_active=True).values_list(
            "category__code",
            flat=True,
        )
    ) == {"B"}

    b_offer = osk_test.course_offers.get(category__code="B")
    assert b_offer.base_price == 4200
    assert b_offer.theory_hours == 30
    assert b_offer.practice_hours == 30
    assert b_offer.installments_available
    assert b_offer.variants.filter(
        name="Kurs B stacjonarny",
        price=4200,
        practice_hours=30,
        is_default=True,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="E_LEARNING",
        name="Kurs B z teorią online",
        price=4200,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="EXPRESS",
        name="Kurs indywidualny B ekspres",
        price=6000,
    ).exists()
    assert b_offer.extras.get(name="Badania lekarskie").price == 200
    refresher_extra = b_offer.extras.get(name="Jazda doszkalająca B")
    assert refresher_extra.price == 130
    assert refresher_extra.unit_label == "godz."
    assert refresher_extra.max_quantity == 50
    assert (
        b_offer.extras.get(
            name="Jazda doszkalająca B dla osób z prawem jazdy",
        ).price
        == 170
    )

    assert SchoolVehicle.objects.filter(
        school=osk_test,
        brand="Suzuki",
        model="Swift",
    ).count() == 2
    assert SchoolReview.objects.filter(school=osk_test).count() == 0
    assert SchoolInstructor.objects.filter(school=osk_test).count() == 0
    assert CourseExam.objects.filter(school=osk_test).count() == 0


def test_seed_school_course_offers_adds_real_bulwar_profile_without_synthetic_metrics():
    call_command("seed_school_course_offers", verbosity=0)

    bulwar = DrivingSchool.objects.get(slug="warszawa-osk-bulwar")

    assert bulwar.name == "OSK Bulwar"
    assert bulwar.city == "Warszawa"
    assert bulwar.street == "ul. Przykładowa 1"
    assert bulwar.postal_code == "03-176"
    assert bulwar.phone == "+48 500 100 300"
    assert bulwar.email == "kontakt@szkola.example"
    assert bulwar.website == "https://oskbulwar.pl/"
    assert bulwar.rating == 0
    assert bulwar.review_count == 0
    assert bulwar.pass_rate == 0
    assert not bulwar.is_registry_verified

    assert set(
        bulwar.course_offers.filter(is_active=True).values_list(
            "category__code",
            flat=True,
        )
    ) == {"B"}

    b_offer = bulwar.course_offers.get(category__code="B")
    assert b_offer.base_price == 4500
    assert b_offer.theory_hours == 30
    assert b_offer.practice_hours == 30
    assert b_offer.installments_available
    assert b_offer.variants.filter(
        name="Kurs B podstawowy",
        price=4500,
        practice_hours=30,
        is_default=True,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="AUTOMATIC",
        name="Kurs B automat",
        price=4500,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="EXPRESS",
        name="Kurs B expressowy",
        price=5500,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="LANGUAGE",
        name="Driving course in English kat. B standard",
        price=4800,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="LANGUAGE",
        name="Driving course in English kat. B express",
        price=5800,
    ).exists()

    assert (
        b_offer.extras.get(name="Szkolenie teoretyczne stacjonarne").price
        == 200
    )
    assert b_offer.extras.get(name="Badania lekarskie").price == 200
    assert (
        b_offer.extras.get(
            name="Podstawienie auta automatycznego na egzamin",
        ).price
        == 300
    )
    refresher_extra = b_offer.extras.get(name="Jazda doszkalająca B")
    assert refresher_extra.price == 160
    assert refresher_extra.unit_label == "godz."
    assert refresher_extra.min_quantity == 2
    assert refresher_extra.max_quantity == 50
    assert refresher_extra.discount_rules == [{"minQuantity": 10, "unitPrice": 150}]
    assert refresher_extra.calculate_total_price(10) == 1500
    english_refresher_extra = b_offer.extras.get(name="Extra lesson B in English")
    assert english_refresher_extra.price == 170
    assert english_refresher_extra.discount_rules == [
        {"minQuantity": 10, "unitPrice": 160},
    ]
    assert english_refresher_extra.calculate_total_price(10) == 1600

    assert set(
        SchoolVehicle.objects.filter(school=bulwar).values_list(
            "brand",
            "model",
            "transmission",
        )
    ) == {
        ("Suzuki", "Swift", "MANUAL"),
        ("Hyundai", "i20", "MANUAL"),
        ("Toyota", "Yaris Cross", "AUTOMATIC"),
    }
    assert SchoolReview.objects.filter(school=bulwar).count() == 0
    assert SchoolInstructor.objects.filter(school=bulwar).count() == 0
    assert CourseExam.objects.filter(school=bulwar).count() == 0


def test_seed_school_course_offers_adds_real_warsaw_driving_school_profile_without_synthetic_metrics():
    call_command("seed_school_course_offers", verbosity=0)

    school = DrivingSchool.objects.get(slug="warszawa-warsaw-driving-school")

    assert school.name == "Vistula Driving School"
    assert school.city == "Warszawa"
    assert school.street == "ul. Przykładowa 1"
    assert school.postal_code == "02-972"
    assert school.phone == "+48 500 100 300"
    assert school.email == "kontakt@szkola.example"
    assert school.website == "https://szkola.example/"
    assert school.rating == 0
    assert school.review_count == 0
    assert school.pass_rate == 0
    assert not school.is_registry_verified

    assert set(
        school.course_offers.filter(is_active=True).values_list(
            "category__code",
            flat=True,
        )
    ) == {"B"}

    b_offer = school.course_offers.get(category__code="B")
    assert b_offer.base_price == 5500
    assert b_offer.theory_hours == 30
    assert b_offer.practice_hours == 30
    assert b_offer.installments_available
    assert b_offer.variants.filter(
        variant_type="LANGUAGE",
        name="Driving course in English kat. B manual",
        price=5500,
        is_default=True,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="AUTOMATIC",
        name="Driving course in English kat. B automatic",
        price=5500,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="EXPRESS",
        name="Driving course in English kat. B manual express",
        price=6300,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="INDIVIDUAL",
        name="Convenient Driving Course kat. B",
        price=7600,
    ).exists()

    assert b_offer.extras.get(name="Badania lekarskie").price == 250
    assert (
        b_offer.extras.get(name="Gwarancja jazd po 17:00 i w weekendy").price
        == 500
    )
    assert (
        b_offer.extras.get(name="Podstawienie auta automatycznego na egzamin").price
        == 350
    )
    refresher_extra = b_offer.extras.get(name="Jazda doszkalająca B")
    assert refresher_extra.price == 190
    assert refresher_extra.unit_label == "godz."
    assert refresher_extra.max_quantity == 50
    assert refresher_extra.discount_rules == [{"minQuantity": 10, "unitPrice": 180}]
    assert refresher_extra.calculate_total_price(10) == 1800

    assert set(
        SchoolVehicle.objects.filter(school=school).values_list(
            "brand",
            "model",
            "transmission",
        )
    ) == {
        ("Suzuki", "Swift", "MANUAL"),
        ("Hyundai", "i20", "MANUAL"),
        ("Toyota", "Yaris Hybrid", "AUTOMATIC"),
        ("Hyundai", "i20 Automatic", "AUTOMATIC"),
    }
    assert SchoolReview.objects.filter(school=school).count() == 0
    assert SchoolInstructor.objects.filter(school=school).count() == 0
    assert CourseExam.objects.filter(school=school).count() == 0



def test_seed_school_course_offers_adds_real_osk_max_prawko_profile_without_synthetic_metrics():
    call_command("seed_school_course_offers", verbosity=0)

    school = DrivingSchool.objects.get(slug="warszawa-osk-max-prawko")

    assert school.name == "OSK Dobry Bieg"
    assert school.city == "Warszawa"
    assert school.street == "ul. Przykładowa 1"
    assert school.postal_code == "01-111"
    assert school.phone == "+48 500 100 300"
    assert school.email == "kontakt@szkola.example"
    assert school.website == "https://szkola.example/"
    assert school.rating == 0
    assert school.review_count == 0
    assert school.pass_rate == 0
    assert not school.is_registry_verified

    assert set(
        school.course_offers.filter(is_active=True).values_list(
            "category__code",
            flat=True,
        )
    ) == {"B"}

    b_offer = school.course_offers.get(category__code="B")
    assert b_offer.base_price == 4690
    assert b_offer.theory_hours == 30
    assert b_offer.practice_hours == 30
    assert b_offer.installments_available
    assert b_offer.variants.filter(
        variant_type="STANDARD",
        name="Kurs B standardowy online manual",
        price=4690,
        practice_hours=30,
        is_default=True,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="STANDARD",
        name="Kurs B standardowy stacjonarny manual",
        price=4790,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="EXTENDED",
        name="Kurs B rozszerzony online",
        price=6190,
        practice_hours=40,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="EXTENDED",
        name="Kurs B rozszerzony stacjonarny",
        price=6290,
        practice_hours=40,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="INDIVIDUAL",
        name="Kurs B VIP online manual",
        price=5790,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="INDIVIDUAL",
        name="Kurs B VIP stacjonarny manual",
        price=5890,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="AUTOMATIC",
        name="Kurs B standardowy online automat",
        price=4790,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="AUTOMATIC",
        name="Kurs B standardowy stacjonarny automat",
        price=4890,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="AUTOMATIC",
        name="Kurs B VIP online automat",
        price=5700,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="AUTOMATIC",
        name="Kurs B VIP stacjonarny automat",
        price=6000,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="EVENING",
        name='Kurs B "jazdy nocne"',
        price=4990,
    ).exists()
    assert b_offer.extras.get(name="Powrót za kółko").price == 2190

    assert SchoolVehicle.objects.filter(school=school).count() == 0
    assert SchoolReview.objects.filter(school=school).count() == 0
    assert SchoolInstructor.objects.filter(school=school).count() == 0
    assert CourseExam.objects.filter(school=school).count() == 0


def test_seed_school_course_offers_adds_real_osk_lambo_profile_without_synthetic_metrics():
    call_command("seed_school_course_offers", verbosity=0)

    school = DrivingSchool.objects.get(slug="warszawa-osk-lambo")

    assert school.name == "OSK Topola"
    assert school.city == "Warszawa"
    assert school.street == "ul. Przykładowa 1"
    assert school.postal_code == "02-174"
    assert school.phone == "+48 500 100 300"
    assert school.email == "kontakt@szkola.example"
    assert school.website == "https://szkola.example/"
    assert school.rating == 0
    assert school.review_count == 0
    assert school.pass_rate == 0
    assert not school.is_registry_verified

    assert set(
        school.course_offers.filter(is_active=True).values_list(
            "category__code",
            flat=True,
        )
    ) == {"B"}

    b_offer = school.course_offers.get(category__code="B")
    assert b_offer.base_price == 4800
    assert b_offer.theory_hours == 30
    assert b_offer.practice_hours == 30
    assert b_offer.installments_available
    assert b_offer.variants.filter(
        variant_type="STANDARD",
        name="Kurs B podstawowy manual",
        price=4800,
        practice_hours=30,
        is_default=True,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="EXPRESS",
        name="Kurs B ekspresowy manual",
        price=5800,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="INDIVIDUAL",
        name="Kurs B indywidualny manual",
        price=5400,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="EXTENDED",
        name="Kurs B rozszerzony manual",
        price=6200,
        practice_hours=40,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="PRACTICE_ONLY",
        name="Kurs B po zdanej teorii w WORD",
        price=4700,
        theory_hours=0,
        practice_hours=30,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="PRACTICE_ONLY",
        name="Kurs B mając kat. B1",
        price=3500,
        theory_hours=0,
        practice_hours=20,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="AUTOMATIC",
        name="Kurs B podstawowy automat",
        price=4800,
    ).exists()
    assert b_offer.extras.filter(is_active=True).count() == 0

    assert set(
        SchoolVehicle.objects.filter(school=school).values_list(
            "brand",
            "model",
            "transmission",
        )
    ) == {
        ("Hyundai", "i20", "MANUAL"),
        ("Toyota", "AYGO X", "AUTOMATIC"),
    }
    assert SchoolReview.objects.filter(school=school).count() == 0
    assert SchoolInstructor.objects.filter(school=school).count() == 0
    assert CourseExam.objects.filter(school=school).count() == 0


def test_seed_school_course_offers_adds_real_moto_start_offers():
    call_command("seed_school_course_offers", verbosity=0)

    school = DrivingSchool.objects.get(slug="warszawa-moto-start")

    assert school.name == "Moto Start Warszawa"
    assert school.city == "Warszawa"
    assert school.street == "ul. Przykładowa 1"
    assert school.postal_code == "02-601"
    assert school.phone == "+48 +48 500 100 300"
    assert school.email == ""
    assert school.website == ""
    assert school.rating == 0
    assert school.review_count == 0
    assert school.pass_rate == 0
    assert not school.is_registry_verified

    assert school.course_offers.count() == 2

    b_offer = school.course_offers.get(category__code="B")
    assert b_offer.name == "Kurs B Moto Start"
    assert b_offer.base_price == 4990
    assert b_offer.theory_hours == 30
    assert b_offer.practice_hours == 30
    assert b_offer.installments_available

    assert b_offer.variants.count() == 6
    assert b_offer.variants.filter(
        variant_type="STANDARD",
        name="Kurs stacjonarny kat. B",
        price=4990,
        is_default=True,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="E_LEARNING",
        name="Kurs e-learning kat. B",
        price=4990,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="STANDARD",
        name="Kurs stacjonarny kat. B - uczniowie i studenci",
        price=4890,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="E_LEARNING",
        name="Kurs e-learning kat. B - uczniowie i studenci",
        price=4890,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="AUTOMATIC",
        name="Kurs kat. B automat",
        price=4990,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="LANGUAGE",
        name="Course in English kat. B",
        price=5290,
    ).exists()

    assert b_offer.extras.filter(is_active=True).count() == 5
    standard_refresher = b_offer.extras.get(name="Jazda doszkalająca B")
    assert standard_refresher.price == 170
    assert standard_refresher.unit_label == "godz."
    assert standard_refresher.max_quantity == 50
    assert standard_refresher.discount_rules == [
        {"minQuantity": 10, "unitPrice": 160},
    ]

    automatic_refresher = b_offer.extras.get(name="Jazda doszkalająca B automat")
    assert automatic_refresher.price == 170
    assert automatic_refresher.unit_label == "godz."
    assert automatic_refresher.max_quantity == 50
    assert automatic_refresher.discount_rules == [
        {"minQuantity": 10, "unitPrice": 160},
    ]

    assert b_offer.extras.filter(
        name="Single driving lesson B in English",
        price=180,
        unit_label="godz.",
        max_quantity=50,
    ).exists()
    assert b_offer.extras.filter(
        name="Single driving lesson B in English automatic",
        price=190,
        unit_label="godz.",
        max_quantity=50,
    ).exists()
    assert b_offer.extras.filter(
        name="Powrót za kierownicę",
        price=1750,
        unit_label="szt.",
        max_quantity=1,
    ).exists()

    a_offer = school.course_offers.get(category__code="A")
    assert a_offer.name == "Kurs A Moto Start"
    assert a_offer.base_price == 3500
    assert a_offer.practice_hours == 20
    assert a_offer.variants.filter(
        variant_type="STANDARD",
        name="Kurs kat. A",
        price=3500,
        practice_hours=20,
        is_default=True,
    ).exists()
    assert a_offer.extras.filter(is_active=True).count() == 0

    assert SchoolVehicle.objects.filter(school=school).count() == 0
    assert SchoolReview.objects.filter(school=school).count() == 0
    assert SchoolInstructor.objects.filter(school=school).count() == 0
    assert CourseExam.objects.filter(school=school).count() == 0


def test_seed_school_course_offers_adds_real_szkola_jazdy_model_offers():
    call_command("seed_school_course_offers", verbosity=0)

    school = DrivingSchool.objects.get(slug="warszawa-szkola-jazdy-model")

    assert school.name == "Szkoła Jazdy Model"
    assert school.city == "Warszawa"
    assert school.street == "ul. Przykładowa 1"
    assert school.postal_code == "01-908"
    assert school.phone == "+48 500 100 300"
    assert school.email == ""
    assert school.website == ""
    assert school.rating == 0
    assert school.review_count == 0
    assert school.pass_rate == 0
    assert not school.is_registry_verified

    assert school.course_offers.count() == 3

    b_offer = school.course_offers.get(category__code="B")
    assert b_offer.name == "Kurs B Szkoła Jazdy Model"
    assert b_offer.base_price == 4900
    assert b_offer.theory_hours == 30
    assert b_offer.practice_hours == 30
    assert b_offer.installments_available
    assert b_offer.variants.count() == 5
    assert b_offer.variants.filter(
        variant_type="STANDARD",
        name="Kurs B z teorią stacjonarną",
        price=4900,
        is_default=True,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="STANDARD",
        name="Kurs B z teorią online",
        price=4800,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="E_LEARNING",
        name="Kurs B z teorią e-learning",
        price=4700,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="AUTOMATIC",
        name="Kurs B automat",
        price=4900,
    ).exists()
    assert b_offer.variants.filter(
        variant_type="PRACTICE_ONLY",
        name="Przejście z B1 na B",
        price=2900,
        theory_hours=0,
        practice_hours=20,
    ).exists()
    assert b_offer.extras.filter(
        name="Dopłata do jazd ekspresowych B",
        price=1000,
    ).exists()
    b_refresher = b_offer.extras.get(name="Jazda doszkalająca B")
    assert b_refresher.price == 170
    assert b_refresher.unit_label == "godz."
    assert b_refresher.max_quantity == 50
    assert b_refresher.discount_rules == [
        {"minQuantity": 10, "unitPrice": 160},
    ]

    a_offer = school.course_offers.get(category__code="A")
    assert a_offer.name == "Kurs A Szkoła Jazdy Model"
    assert a_offer.base_price == 3700
    assert a_offer.practice_hours == 20
    assert a_offer.variants.count() == 5
    assert a_offer.variants.filter(
        variant_type="STANDARD",
        name="Kurs A z teorią stacjonarną",
        price=3700,
        is_default=True,
    ).exists()
    assert a_offer.variants.filter(
        variant_type="PRACTICE_ONLY",
        name="Przejście z A2 na A",
        price=1900,
        theory_hours=0,
        practice_hours=10,
    ).exists()
    assert a_offer.variants.filter(
        variant_type="PRACTICE_ONLY",
        name="Przejście z A1 na A",
        price=3700,
        theory_hours=0,
        practice_hours=20,
    ).exists()
    assert a_offer.extras.filter(
        name="Dopłata do jazd ekspresowych A",
        price=1000,
    ).exists()
    assert a_offer.extras.filter(
        name="Jazda doszkalająca A",
        price=200,
        unit_label="godz.",
        max_quantity=50,
    ).exists()

    a2_offer = school.course_offers.get(category__code="A2")
    assert a2_offer.name == "Kurs A2 Szkoła Jazdy Model"
    assert a2_offer.base_price == 3700
    assert a2_offer.practice_hours == 20
    assert a2_offer.variants.count() == 4
    assert a2_offer.variants.filter(
        variant_type="STANDARD",
        name="Kurs A2 z teorią stacjonarną",
        price=3700,
        is_default=True,
    ).exists()
    assert a2_offer.variants.filter(
        variant_type="PRACTICE_ONLY",
        name="Przejście z A1 na A2",
        price=1900,
        theory_hours=0,
        practice_hours=10,
    ).exists()
    assert a2_offer.extras.filter(
        name="Dopłata do jazd ekspresowych A2",
        price=1000,
    ).exists()

    assert set(
        SchoolVehicle.objects.filter(school=school).values_list(
            "brand",
            "model",
            "transmission",
        )
    ) == {
        ("Suzuki", "Swift", "MANUAL"),
        ("Toyota", "Yaris", "AUTOMATIC"),
        ("Opel", "Mokka", "AUTOMATIC"),
        ("Yamaha", "MT-07", "MANUAL"),
    }
    assert SchoolReview.objects.filter(school=school).count() == 0
    assert SchoolInstructor.objects.filter(school=school).count() == 0
    assert CourseExam.objects.filter(school=school).count() == 0


def test_seed_school_course_offers_adds_real_skill_profile_only():
    call_command("seed_school_course_offers", verbosity=0)

    school = DrivingSchool.objects.get(slug="warszawa-szkola-nauki-jazdy-skill")

    assert school.name == "Szkoła Nauki Jazdy SKILL"
    assert school.city == "Warszawa"
    assert school.street == "ul. Przykładowa 1"
    assert school.postal_code == "03-310"
    assert school.phone == "+48 500 100 300"
    assert school.email == ""
    assert school.website == ""
    assert school.rating == 0
    assert school.review_count == 0
    assert school.pass_rate == 0
    assert not school.is_registry_verified

    assert school.course_offers.count() == 0
    assert SchoolVehicle.objects.filter(school=school).count() == 0
    assert SchoolReview.objects.filter(school=school).count() == 0
    assert SchoolInstructor.objects.filter(school=school).count() == 0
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
    assert school.website == ""
    assert school.rating == 0
    assert school.review_count == 0
    assert school.pass_rate == 0
    assert not school.is_registry_verified

    assert school.course_offers.count() == 0
    assert SchoolVehicle.objects.filter(school=school).count() == 0
    assert SchoolReview.objects.filter(school=school).count() == 0
    assert SchoolInstructor.objects.filter(school=school).count() == 0
    assert CourseExam.objects.filter(school=school).count() == 0


def test_seed_school_course_offers_adds_real_bosk_profile_only():
    call_command("seed_school_course_offers", verbosity=0)

    school = DrivingSchool.objects.get(
        slug="warszawa-bosk-bialolecki-osrodek-szkolenia-kierowcow"
    )

    assert school.name == "NOSK - Nadrzeczny Ośrodek Szkolenia Kierowców"
    assert school.city == "Warszawa"
    assert school.street == "ul. Przykładowa 1"
    assert school.postal_code == "03-126"
    assert school.phone == "+48 500 100 300"
    assert school.email == ""
    assert school.website == ""
    assert school.rating == 0
    assert school.review_count == 0
    assert school.pass_rate == 0
    assert not school.is_registry_verified

    assert school.course_offers.count() == 0
    assert SchoolVehicle.objects.filter(school=school).count() == 0
    assert SchoolReview.objects.filter(school=school).count() == 0
    assert SchoolInstructor.objects.filter(school=school).count() == 0
    assert CourseExam.objects.filter(school=school).count() == 0


def test_seed_school_course_offers_adds_real_auto_top_offers_from_price_list():
    call_command("seed_school_course_offers", verbosity=0)

    school = DrivingSchool.objects.get(slug="warszawa-auto-top")

    assert school.name == "Auto-Top"
    assert school.city == "Warszawa"
    assert school.street == "ul. Przykładowa 1"
    assert school.postal_code == "03-231"
    assert school.phone == "+48 +48 500 100 300"
    assert school.email == ""
    assert school.website == ""
    assert school.rating == 0
    assert school.review_count == 0
    assert school.pass_rate == 0
    assert not school.is_registry_verified

    offers_by_category = {
        offer.category.code: offer
        for offer in school.course_offers.select_related("category")
    }

    assert set(offers_by_category) >= {"AM", "A", "A1", "A2", "B", "B1", "B+E", "C"}
    assert offers_by_category["AM"].base_price == 1500
    assert offers_by_category["A"].base_price == 3600
    assert offers_by_category["B"].base_price == 4800
    assert offers_by_category["B1"].base_price == 4000
    assert offers_by_category["B+E"].base_price == 3000
    assert offers_by_category["C"].base_price == 4880

    b_variants = {
        variant.name: variant
        for variant in offers_by_category["B"].variants.all()
    }
    assert b_variants["Kurs B manual"].price == 4800
    assert b_variants["Kurs B automat"].price == 4800

    b_extras = {
        extra.name: extra
        for extra in offers_by_category["B"].extras.all()
    }
    assert b_extras["Jazda doszkalająca B manual"].price == 180
    assert b_extras["Jazda doszkalająca B manual"].max_quantity == 50
    assert b_extras["Jazda doszkalająca B automat"].price == 200
    assert b_extras["Wypożyczenie auta automatycznego na egzamin B"].price == 400
    assert b_extras["Teoria - kurs doszkalający"].price == 500

    a2_variants = {
        variant.name: variant
        for variant in offers_by_category["A2"].variants.all()
    }
    assert a2_variants["Przejście z A1 na A2"].price == 2200
    assert a2_variants["Przejście z A1 na A2"].theory_hours == 0
    assert a2_variants["Przejście z A1 na A2"].practice_hours == 10

    a_variants = {
        variant.name: variant
        for variant in offers_by_category["A"].variants.all()
    }
    assert a_variants["Przejście z A2 na A"].price == 2200
    assert a_variants["Przejście z A2 na A"].theory_hours == 0
    assert a_variants["Przejście z A2 na A"].practice_hours == 10

    b1_extras = {
        extra.name: extra
        for extra in offers_by_category["B1"].extras.all()
    }
    assert b1_extras["Jazda doszkalająca B1"].price == 140
    assert b1_extras["Wypożyczenie auta na egzamin B1"].price == 300

    assert SchoolVehicle.objects.filter(school=school).count() == 9
    assert SchoolVehicle.objects.filter(
        school=school,
        license_category__code="B",
        brand="Toyota",
        model="Yaris",
        transmission=VehicleTransmission.AUTOMATIC,
    ).exists()
    assert SchoolVehicle.objects.filter(
        school=school,
        license_category__code="C",
        brand="DAF",
    ).exists()
    assert SchoolReview.objects.filter(school=school).count() == 0
    assert SchoolInstructor.objects.filter(school=school).count() == 0
    assert CourseExam.objects.filter(school=school).count() == 0
