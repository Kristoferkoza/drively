from apps.licensing.models import LicenseCategory
from apps.schools.models import SchoolCourseExtra, SchoolCourseOffer


def create_demo_course_offers(*, auto_start, v_max):
    categories = LicenseCategory.objects.in_bulk(
        ["A", "A1", "A2", "B", "B+E", "C", "C+E"],
        field_name="code",
    )

    offer_specs = {
        "auto_a1": {
            "school": auto_start,
            "category": categories["A1"],
            "name": "Kurs A1 Miejski",
            "base_price": 3400,
            "theory_hours": 30,
            "practice_hours": 20,
            "extras": [
                ("Dodatkowy plac manewrowy", "Sesja manewrów motocyklem 125 cm³.", 240, True),
                ("Kask i interkom", "Wypożyczenie sprzętu na czas kursu.", 160, True),
            ],
        },
        "auto_b": {
            "school": auto_start,
            "category": categories["B"],
            "name": "Kurs B Standard",
            "base_price": 3900,
            "theory_hours": 30,
            "practice_hours": 30,
            "extras": [
                ("Dodatkowa godzina jazdy", "Jedna dodatkowa godzina praktyki.", 180, True),
                ("Pakiet egzaminacyjny", "Trasa próbna i powtórka manewrów.", 420, True),
                ("Jazdy po zmroku", "Trzy jazdy wieczorne w ruchu miejskim.", 360, True),
            ],
        },
        "auto_be": {
            "school": auto_start,
            "category": categories["B+E"],
            "name": "Kurs B+E z przyczepą",
            "base_price": 3200,
            "theory_hours": 0,
            "practice_hours": 15,
            "extras": [
                ("Dodatkowe manewry z przyczepą", "Powtórka cofania i parkowania zestawem.", 320, True),
                ("Egzamin próbny B+E", "Przejazd kontrolny z omówieniem błędów.", 280, True),
            ],
        },
        "vmax_a": {
            "school": v_max,
            "category": categories["A"],
            "name": "Kurs A Intensywny",
            "base_price": 3800,
            "theory_hours": 30,
            "practice_hours": 20,
            "extras": [
                ("Dodatkowy plac manewrowy", "Sesja manewrów na motocyklu.", 260, True),
                ("Jazda defensywna motocyklem", "Ćwiczenia hamowania i obserwacji ruchu.", 420, True),
            ],
        },
        "vmax_a2": {
            "school": v_max,
            "category": categories["A2"],
            "name": "Kurs A2 Dynamiczny",
            "base_price": 3600,
            "theory_hours": 30,
            "practice_hours": 20,
            "extras": [
                ("Dodatkowa jazda w ruchu miejskim", "Jedna godzina jazdy motocyklem A2.", 240, True),
                ("Pakiet sprzętu ochronnego", "Kask, ochraniacze i interkom na czas kursu.", 220, True),
            ],
        },
        "vmax_b": {
            "school": v_max,
            "category": categories["B"],
            "name": "Kurs B Premium",
            "base_price": 4300,
            "theory_hours": 30,
            "practice_hours": 30,
            "extras": [
                ("Jazdy wieczorne", "Pakiet pięciu jazd po zmroku.", 350, True),
                ("Materiały online", "Dostęp do materiałów premium.", 250, True),
                ("Automat do jazd doszkalających", "Dwie jazdy autem z automatyczną skrzynią.", 320, True),
            ],
        },
        "vmax_be": {
            "school": v_max,
            "category": categories["B+E"],
            "name": "Kurs B+E Weekendowy",
            "base_price": 3500,
            "theory_hours": 0,
            "practice_hours": 15,
            "extras": [
                ("Manewry z przyczepą", "Dodatkowy blok placu manewrowego.", 340, True),
            ],
        },
        "vmax_c": {
            "school": v_max,
            "category": categories["C"],
            "name": "Kurs C Zawodowy",
            "base_price": 6500,
            "theory_hours": 20,
            "practice_hours": 30,
            "extras": [
                ("Jazda z ładunkiem", "Ćwiczenia z masą i gabarytami.", 650, True),
                ("Konsultacja kwalifikacji zawodowej", "Omówienie wymagań zawodowych.", 390, True),
            ],
        },
        "vmax_ce": {
            "school": v_max,
            "category": categories["C+E"],
            "name": "Kurs C+E Zestaw",
            "base_price": 7200,
            "theory_hours": 20,
            "practice_hours": 25,
            "extras": [
                ("Plac zestawem C+E", "Dodatkowy blok manewrów z naczepą.", 620, True),
                ("Trasa ekspresowa", "Jazda zestawem poza miastem.", 540, True),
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
                    "unit_label": "szt.",
                    "min_quantity": 1,
                    "max_quantity": 1,
                    "quantity_step": 1,
                    "discount_rules": [],
                    "is_active": is_active,
                },
            )
        SchoolCourseExtra.objects.update_or_create(
            course_offer=offer,
            name="Nieaktywny dodatek demo",
            defaults={
                "description": "Archiwalny dodatek do testowania filtrowania.",
                "price": 1,
                "unit_label": "szt.",
                "min_quantity": 1,
                "max_quantity": 1,
                "quantity_step": 1,
                "discount_rules": [],
                "is_active": False,
            },
        )
        offers[key] = offer
    return offers


def get_active_extra_selections(offer, *, limit: int) -> list[dict[str, int | str]]:
    return [
        {
            "uuid": str(extra.uuid),
            "name": extra.name,
            "quantity": extra.min_quantity,
            "unitLabel": extra.unit_label,
            "unitPrice": extra.get_unit_price_for_quantity(extra.min_quantity),
            "totalPrice": extra.calculate_total_price(extra.min_quantity),
        }
        for extra in offer.extras.filter(is_active=True).order_by("name")[:limit]
    ]
