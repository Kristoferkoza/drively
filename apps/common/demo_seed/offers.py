from apps.licensing.models import LicenseCategory
from apps.schools.models import SchoolCourseExtra, SchoolCourseOffer


def create_demo_course_offers(*, auto_start, v_max):
    category_b = LicenseCategory.objects.get(code="B")
    category_a = LicenseCategory.objects.get(code="A")
    category_c = LicenseCategory.objects.get(code="C")

    offer_specs = {
        "auto_b": {
            "school": auto_start,
            "category": category_b,
            "name": "Kurs B Standard",
            "base_price": 3900,
            "theory_hours": 30,
            "practice_hours": 30,
            "extras": [
                ("Dodatkowa godzina jazdy", "Jedna dodatkowa godzina praktyki.", 180, True),
                ("Pakiet egzaminacyjny", "Trasa próbna i powtórka manewrów.", 420, True),
            ],
        },
        "vmax_a": {
            "school": v_max,
            "category": category_a,
            "name": "Kurs A Intensywny",
            "base_price": 3800,
            "theory_hours": 30,
            "practice_hours": 20,
            "extras": [
                ("Dodatkowy plac manewrowy", "Sesja manewrów na motocyklu.", 260, True),
            ],
        },
        "vmax_b": {
            "school": v_max,
            "category": category_b,
            "name": "Kurs B Premium",
            "base_price": 4300,
            "theory_hours": 30,
            "practice_hours": 30,
            "extras": [
                ("Jazdy wieczorne", "Pakiet pięciu jazd po zmroku.", 350, True),
                ("Materiały online", "Dostęp do materiałów premium.", 250, True),
            ],
        },
        "vmax_c": {
            "school": v_max,
            "category": category_c,
            "name": "Kurs C Zawodowy",
            "base_price": 6500,
            "theory_hours": 20,
            "practice_hours": 30,
            "extras": [
                ("Jazda z ładunkiem", "Ćwiczenia z masą i gabarytami.", 650, True),
            ],
        },
    }

    offers = {}
    for key, spec in offer_specs.items():
        offer, _ = SchoolCourseOffer.objects.update_or_create(
            school=spec["school"],
            category=spec["category"],
            defaults={
                "name": spec["name"],
                "base_price": spec["base_price"],
                "theory_hours": spec["theory_hours"],
                "practice_hours": spec["practice_hours"],
                "installments_available": True,
                "is_active": True,
                "accepts_enrollments": True,
            },
        )
        for name, description, price, is_active in spec["extras"]:
            SchoolCourseExtra.objects.update_or_create(
                course_offer=offer,
                name=name,
                defaults={
                    "description": description,
                    "price": price,
                    "is_active": is_active,
                },
            )
        SchoolCourseExtra.objects.update_or_create(
            course_offer=offer,
            name="Nieaktywny dodatek demo",
            defaults={
                "description": "Archiwalny dodatek do testowania filtrowania.",
                "price": 1,
                "is_active": False,
            },
        )
        offers[key] = offer
    return offers


def get_active_extra_uuids(offer, *, limit: int) -> list[str]:
    return [
        str(extra.uuid)
        for extra in offer.extras.filter(is_active=True).order_by("name")[:limit]
    ]
