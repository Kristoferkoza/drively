from __future__ import annotations

from datetime import date
from typing import Any

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    DrivingSchool,
    SchoolCourseExtra,
    SchoolCourseOffer,
    SchoolInstructor,
    SchoolReview,
    SchoolReviewStatus,
    SchoolVehicle,
)

SEED_REGISTRY_PREFIX = "DRIVELY-SEED"

COMMON_EXTRAS = [
    {
        "name": "Dodatkowa godzina jazdy",
        "description": "Jedna dodatkowa godzina praktyki z instruktorem.",
        "price": 180,
    },
    {
        "name": "Pakiet egzaminacyjny",
        "description": "Powtórka manewrów i trasa próbna przed egzaminem.",
        "price": 420,
    },
    {
        "name": "Materiały online",
        "description": "Dostęp do dodatkowych materiałów i testów przez 60 dni.",
        "price": 99,
    },
]

PROFESSIONAL_EXTRAS = [
    {
        "name": "Jazda z ładunkiem",
        "description": "Dodatkowe ćwiczenia z masą i gabarytami pojazdu.",
        "price": 650,
    },
    {
        "name": "Przygotowanie do kwalifikacji",
        "description": "Konsultacja organizacyjna przed kwalifikacją zawodową.",
        "price": 350,
    },
]

MOTORCYCLE_EXTRAS = [
    {
        "name": "Jazda po placu premium",
        "description": "Dodatkowa sesja manewrów na placu.",
        "price": 220,
    },
    {
        "name": "Kask i interkom",
        "description": "Wypożyczenie kasku z interkomem na cały kurs.",
        "price": 160,
    },
]

TRAM_EXTRAS = [
    {
        "name": "Symulator tramwaju",
        "description": "Dodatkowa sesja na symulatorze sytuacji awaryjnych.",
        "price": 500,
    },
]

SCHOOLS: list[dict[str, Any]] = [
    {
        "key": "warszawa-legalny-start",
        "name": "OSK Legalny Start",
        "description": (
            "Duży ośrodek w centrum Warszawy z kursami dla kierowców osobowych "
            "i motocyklowych. Dobry zestaw danych do testowania sortowania po cenie."
        ),
        "city": "Warszawa",
        "street": "ul. Testowa 12",
        "postal_code": "00-001",
        "phone": "+48 22 100 10 10",
        "email": "kontakt@legalny-start.test",
        "website": "https://legalny-start.test",
        "image_url": "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d",
        "opening_hours": "Pon.-Pt. 8:00-20:00, Sob. 9:00-14:00",
        "rating": "4.80",
        "review_count": 124,
        "pass_rate": 78,
        "registry_authority": "Prezydent m.st. Warszawy",
        "is_registry_verified": True,
        "is_active": True,
        "offers": [
            {"category": "B", "base_price": 3900, "theory_hours": 30, "practice_hours": 30},
            {"category": "B+E", "base_price": 2700, "theory_hours": 0, "practice_hours": 15},
            {"category": "A2", "base_price": 3400, "theory_hours": 30, "practice_hours": 20},
        ],
        "instructors": [
            {"name": "Anna Legalna", "rating": "4.90", "experience_years": 9, "categories": ["B", "B+E"]},
            {"name": "Marek Motocyklowy", "rating": "4.70", "experience_years": 6, "categories": ["A2"]},
        ],
        "vehicles": [
            {"category": "B", "brand": "Toyota", "model": "Yaris", "year": 2025},
            {"category": "B+E", "brand": "Skoda", "model": "Octavia z przyczepą", "year": 2023},
            {"category": "A2", "brand": "Yamaha", "model": "MT-03", "year": 2024},
        ],
    },
    {
        "key": "warszawa-moto-akademia",
        "name": "Moto Akademia Centrum",
        "description": "Ośrodek motocyklowy z pełną ścieżką AM/A1/A2/A.",
        "city": "Warszawa",
        "street": "ul. Motocyklowa 8",
        "postal_code": "01-222",
        "phone": "+48 22 200 20 20",
        "email": "biuro@moto-akademia.test",
        "website": "https://moto-akademia.test",
        "image_url": "https://images.unsplash.com/photo-1558981806-ec527fa84c39",
        "opening_hours": "Pon.-Pt. 10:00-19:00",
        "rating": "4.65",
        "review_count": 88,
        "pass_rate": 74,
        "registry_authority": "Prezydent m.st. Warszawy",
        "is_registry_verified": True,
        "is_active": True,
        "offers": [
            {"category": "AM", "base_price": 1700, "theory_hours": 10, "practice_hours": 10},
            {"category": "A1", "base_price": 3000, "theory_hours": 30, "practice_hours": 20},
            {"category": "A2", "base_price": 3450, "theory_hours": 30, "practice_hours": 20},
            {"category": "A", "base_price": 3800, "theory_hours": 30, "practice_hours": 20},
        ],
        "instructors": [
            {"name": "Karolina Moto", "rating": "4.80", "experience_years": 8, "categories": ["AM", "A1", "A2", "A"]},
            {"name": "Tomasz Zakręt", "rating": "4.60", "experience_years": 5, "categories": ["A1", "A2"]},
        ],
        "vehicles": [
            {"category": "AM", "brand": "Romet", "model": "ZK 50", "year": 2022},
            {"category": "A1", "brand": "Honda", "model": "CB125R", "year": 2024},
            {"category": "A2", "brand": "Kawasaki", "model": "Z400", "year": 2023},
            {"category": "A", "brand": "Yamaha", "model": "MT-07", "year": 2024},
        ],
    },
    {
        "key": "krakow-autostart-pro",
        "name": "AutoStart Pro Kraków",
        "description": "Szkoła z kursami osobowymi i ciężarowymi, przydatna do testów kategorii zawodowych.",
        "city": "Kraków",
        "street": "ul. Karmelicka 12",
        "postal_code": "31-128",
        "phone": "+48 12 300 30 30",
        "email": "kontakt@autostart-pro.test",
        "website": "https://autostart-pro.test",
        "image_url": "https://images.unsplash.com/photo-1511919884226-fd3cad34687c",
        "opening_hours": "Pon.-Pt. 7:30-19:00",
        "rating": "4.72",
        "review_count": 156,
        "pass_rate": 81,
        "registry_authority": "Prezydent Miasta Krakowa",
        "is_registry_verified": True,
        "is_active": True,
        "offers": [
            {"category": "B", "base_price": 3700, "theory_hours": 30, "practice_hours": 30},
            {"category": "C", "base_price": 6200, "theory_hours": 20, "practice_hours": 30},
            {"category": "C+E", "base_price": 7100, "theory_hours": 20, "practice_hours": 25},
        ],
        "instructors": [
            {"name": "Adam Pro", "rating": "4.90", "experience_years": 12, "categories": ["B", "C", "C+E"]},
            {"name": "Ewa Ciężarowa", "rating": "4.75", "experience_years": 10, "categories": ["C", "C+E"]},
        ],
        "vehicles": [
            {"category": "B", "brand": "Hyundai", "model": "i20", "year": 2024},
            {"category": "C", "brand": "MAN", "model": "TGL", "year": 2021},
            {"category": "C+E", "brand": "DAF", "model": "XF z naczepą", "year": 2020},
        ],
    },
    {
        "key": "wroclaw-bezpieczna-jazda",
        "name": "Bezpieczna Jazda Wrocław",
        "description": "Ośrodek z kursami B, B1 i T oraz niską ceną bazową do testów sortowania.",
        "city": "Wrocław",
        "street": "ul. Szkoleniowa 4",
        "postal_code": "50-100",
        "phone": "+48 71 400 40 40",
        "email": "kontakt@bezpieczna-jazda.test",
        "website": "https://bezpieczna-jazda.test",
        "image_url": "https://images.unsplash.com/photo-1503376780353-7e6692767b70",
        "opening_hours": "Pon.-Sob. 8:00-18:00",
        "rating": "4.42",
        "review_count": 73,
        "pass_rate": 69,
        "registry_authority": "Prezydent Wrocławia",
        "is_registry_verified": True,
        "is_active": True,
        "offers": [
            {"category": "B", "base_price": 3450, "theory_hours": 30, "practice_hours": 30},
            {"category": "B1", "base_price": 3200, "theory_hours": 30, "practice_hours": 30},
            {"category": "T", "base_price": 2900, "theory_hours": 30, "practice_hours": 20},
        ],
        "instructors": [
            {"name": "Piotr Spokojny", "rating": "4.55", "experience_years": 7, "categories": ["B", "B1"]},
            {"name": "Wojciech Rolniczy", "rating": "4.35", "experience_years": 11, "categories": ["T"]},
        ],
        "vehicles": [
            {"category": "B", "brand": "Kia", "model": "Rio", "year": 2023},
            {"category": "B1", "brand": "Aixam", "model": "City", "year": 2022},
            {"category": "T", "brand": "Ursus", "model": "C-380", "year": 2020},
        ],
    },
    {
        "key": "gdansk-nadmorska",
        "name": "Akademia Nadmorska Gdańsk",
        "description": "Szkoła z ofertami B, B+E, C1 i C1+E do testowania kategorii pośrednich.",
        "city": "Gdańsk",
        "street": "ul. Portowa 19",
        "postal_code": "80-001",
        "phone": "+48 58 500 50 50",
        "email": "kontakt@akademia-nadmorska.test",
        "website": "https://akademia-nadmorska.test",
        "image_url": "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7",
        "opening_hours": "Pon.-Pt. 8:00-17:00",
        "rating": "4.58",
        "review_count": 64,
        "pass_rate": 71,
        "registry_authority": "Prezydent Miasta Gdańska",
        "is_registry_verified": True,
        "is_active": True,
        "offers": [
            {"category": "B", "base_price": 3650, "theory_hours": 30, "practice_hours": 30},
            {"category": "B+E", "base_price": 2600, "theory_hours": 0, "practice_hours": 15},
            {"category": "C1", "base_price": 5100, "theory_hours": 20, "practice_hours": 20},
            {"category": "C1+E", "base_price": 5600, "theory_hours": 20, "practice_hours": 20},
        ],
        "instructors": [
            {"name": "Natalia Nadmorska", "rating": "4.70", "experience_years": 8, "categories": ["B", "B+E", "C1"]},
            {"name": "Michał Przyczepa", "rating": "4.50", "experience_years": 9, "categories": ["B+E", "C1+E"]},
        ],
        "vehicles": [
            {"category": "B", "brand": "Renault", "model": "Clio", "year": 2024},
            {"category": "B+E", "brand": "Volkswagen", "model": "Golf z przyczepą", "year": 2022},
            {"category": "C1", "brand": "Iveco", "model": "Daily", "year": 2021},
            {"category": "C1+E", "brand": "Iveco", "model": "Daily z przyczepą", "year": 2021},
        ],
    },
    {
        "key": "poznan-profi-bus-truck",
        "name": "Profi Bus & Truck Poznań",
        "description": "Zawodowy ośrodek dla C, C+E, D, D+E, D1 i D1+E.",
        "city": "Poznań",
        "street": "ul. Transportowa 31",
        "postal_code": "60-001",
        "phone": "+48 61 600 60 60",
        "email": "biuro@profi-bus-truck.test",
        "website": "https://profi-bus-truck.test",
        "image_url": "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957",
        "opening_hours": "Pon.-Pt. 6:00-18:00",
        "rating": "4.86",
        "review_count": 102,
        "pass_rate": 83,
        "registry_authority": "Prezydent Miasta Poznania",
        "is_registry_verified": True,
        "is_active": True,
        "offers": [
            {"category": "C", "base_price": 6400, "theory_hours": 20, "practice_hours": 30},
            {"category": "C+E", "base_price": 7600, "theory_hours": 20, "practice_hours": 25},
            {"category": "D1", "base_price": 6900, "theory_hours": 20, "practice_hours": 30},
            {"category": "D1+E", "base_price": 7300, "theory_hours": 20, "practice_hours": 25},
            {"category": "D", "base_price": 8900, "theory_hours": 20, "practice_hours": 40},
            {"category": "D+E", "base_price": 9400, "theory_hours": 20, "practice_hours": 25},
        ],
        "instructors": [
            {"name": "Robert Truck", "rating": "4.95", "experience_years": 16, "categories": ["C", "C+E"]},
            {"name": "Magdalena Bus", "rating": "4.85", "experience_years": 14, "categories": ["D1", "D1+E", "D", "D+E"]},
        ],
        "vehicles": [
            {"category": "C", "brand": "Mercedes-Benz", "model": "Atego", "year": 2022},
            {"category": "C+E", "brand": "Volvo", "model": "FH z naczepą", "year": 2021},
            {"category": "D1", "brand": "Mercedes-Benz", "model": "Sprinter", "year": 2023},
            {"category": "D", "brand": "Solaris", "model": "Urbino", "year": 2020},
        ],
    },
    {
        "key": "lodz-eko-drive",
        "name": "Eko Drive Łódź",
        "description": "Aktywny, ale niezweryfikowany ośrodek do testowania badge weryfikacji.",
        "city": "Łódź",
        "street": "ul. Zielona 18",
        "postal_code": "90-001",
        "phone": "+48 42 700 70 70",
        "email": "kontakt@eko-drive.test",
        "website": "https://eko-drive.test",
        "image_url": "https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98",
        "opening_hours": "Pon.-Pt. 9:00-17:00",
        "rating": "4.10",
        "review_count": 18,
        "pass_rate": 62,
        "registry_authority": "Prezydent Miasta Łodzi",
        "is_registry_verified": False,
        "is_active": True,
        "offers": [
            {"category": "B", "base_price": 3350, "theory_hours": 30, "practice_hours": 30},
            {"category": "AM", "base_price": 1600, "theory_hours": 10, "practice_hours": 10},
        ],
        "instructors": [
            {"name": "Olga Eko", "rating": "4.20", "experience_years": 4, "categories": ["B", "AM"]},
        ],
        "vehicles": [
            {"category": "B", "brand": "Toyota", "model": "Aygo X", "year": 2024},
            {"category": "AM", "brand": "Junak", "model": "905", "year": 2021},
        ],
    },
    {
        "key": "lublin-tram-auto",
        "name": "Szkoła Tram i Auto Lublin",
        "description": "Dane do testowania niszowej kategorii tramwaj i zwykłej kategorii B.",
        "city": "Lublin",
        "street": "ul. Torowa 2",
        "postal_code": "20-001",
        "phone": "+48 81 800 80 80",
        "email": "kontakt@tram-auto.test",
        "website": "https://tram-auto.test",
        "image_url": "https://images.unsplash.com/photo-1556122071-e404eaedb77f",
        "opening_hours": "Pon.-Pt. 7:00-15:00",
        "rating": "4.33",
        "review_count": 31,
        "pass_rate": 67,
        "registry_authority": "Prezydent Miasta Lublin",
        "is_registry_verified": True,
        "is_active": True,
        "offers": [
            {"category": "TRAM", "base_price": 5200, "theory_hours": 30, "practice_hours": 30},
            {"category": "B", "base_price": 3550, "theory_hours": 30, "practice_hours": 30},
        ],
        "instructors": [
            {"name": "Iwona Tramwaj", "rating": "4.50", "experience_years": 13, "categories": ["TRAM"]},
            {"name": "Kamil Auto", "rating": "4.30", "experience_years": 6, "categories": ["B"]},
        ],
        "vehicles": [
            {"category": "TRAM", "brand": "Pesa", "model": "Swing", "year": 2019},
            {"category": "B", "brand": "Opel", "model": "Corsa", "year": 2023},
        ],
    },
    {
        "key": "katowice-kierowca-plus",
        "name": "Kierowca+ Katowice",
        "description": "Śląski ośrodek z B, C1 i A1, dobry do testów filtrowania po mieście.",
        "city": "Katowice",
        "street": "ul. Górnicza 7",
        "postal_code": "40-001",
        "phone": "+48 32 900 90 90",
        "email": "kontakt@kierowca-plus.test",
        "website": "https://kierowca-plus.test",
        "image_url": "https://images.unsplash.com/photo-1525609004556-c46c7d6cf023",
        "opening_hours": "Pon.-Pt. 8:00-18:30",
        "rating": "4.49",
        "review_count": 47,
        "pass_rate": 70,
        "registry_authority": "Prezydent Miasta Katowice",
        "is_registry_verified": True,
        "is_active": True,
        "offers": [
            {"category": "B", "base_price": 3600, "theory_hours": 30, "practice_hours": 30},
            {"category": "C1", "base_price": 5000, "theory_hours": 20, "practice_hours": 20},
            {"category": "A1", "base_price": 2950, "theory_hours": 30, "practice_hours": 20},
        ],
        "instructors": [
            {"name": "Bartosz Plus", "rating": "4.45", "experience_years": 6, "categories": ["B", "C1"]},
            {"name": "Monika A1", "rating": "4.55", "experience_years": 5, "categories": ["A1"]},
        ],
        "vehicles": [
            {"category": "B", "brand": "Fiat", "model": "Tipo", "year": 2023},
            {"category": "C1", "brand": "Renault", "model": "Master", "year": 2020},
            {"category": "A1", "brand": "Suzuki", "model": "GSX-S125", "year": 2022},
        ],
    },
    {
        "key": "rzeszow-rural-drive",
        "name": "Rural Drive Rzeszów",
        "description": "Ośrodek do testowania kategorii T i B1.",
        "city": "Rzeszów",
        "street": "ul. Rolnicza 16",
        "postal_code": "35-001",
        "phone": "+48 17 111 11 11",
        "email": "kontakt@rural-drive.test",
        "website": "https://rural-drive.test",
        "image_url": "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee",
        "opening_hours": "Pon.-Pt. 8:00-16:00",
        "rating": "4.25",
        "review_count": 26,
        "pass_rate": 65,
        "registry_authority": "Prezydent Miasta Rzeszowa",
        "is_registry_verified": True,
        "is_active": True,
        "offers": [
            {"category": "T", "base_price": 2800, "theory_hours": 30, "practice_hours": 20},
            {"category": "B1", "base_price": 3150, "theory_hours": 30, "practice_hours": 30},
        ],
        "instructors": [
            {"name": "Jacek Rural", "rating": "4.35", "experience_years": 12, "categories": ["T", "B1"]},
        ],
        "vehicles": [
            {"category": "T", "brand": "John Deere", "model": "5050E", "year": 2019},
            {"category": "B1", "brand": "Ligier", "model": "JS50", "year": 2022},
        ],
    },
    {
        "key": "archiwalny-osk",
        "name": "Archiwalny OSK Testowy",
        "description": "Nieaktywny ośrodek do testowania, czy API go ukrywa.",
        "city": "Warszawa",
        "street": "ul. Zamknięta 1",
        "postal_code": "00-999",
        "phone": "+48 22 999 99 99",
        "email": "archiwum@osk.test",
        "website": "",
        "image_url": "",
        "opening_hours": "Zamknięte",
        "rating": "3.00",
        "review_count": 2,
        "pass_rate": 20,
        "registry_authority": "Prezydent m.st. Warszawy",
        "is_registry_verified": False,
        "is_active": False,
        "offers": [
            {"category": "B", "base_price": 2999, "theory_hours": 30, "practice_hours": 30},
        ],
        "instructors": [
            {"name": "Nieaktywny Instruktor", "rating": "3.00", "experience_years": 1, "categories": ["B"]},
        ],
        "vehicles": [
            {"category": "B", "brand": "Old", "model": "Car", "year": 2001},
        ],
    },
]

REVIEWS = [
    {"author_name": "Jan Testowy", "rating": 5, "date": date(2026, 4, 12), "comment": "Sprawna organizacja kursu i jasne informacje o wymaganiach."},
    {"author_name": "Anna Kursantka", "rating": 4, "date": date(2026, 3, 5), "comment": "Dobry kontakt z instruktorem i dużo terminów jazd."},
]


class Command(BaseCommand):
    help = "Seed a broad local driving school course offer dataset for search testing."

    def add_arguments(self, parser):
        parser.add_argument(
            "--reset",
            action="store_true",
            help="Delete previously seeded schools before creating the dataset.",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        if options["reset"]:
            deleted, _ = DrivingSchool.objects.filter(
                registry_number__startswith=SEED_REGISTRY_PREFIX,
            ).delete()
            self.stdout.write(f"Deleted {deleted} previously seeded records.")

        categories = load_categories()
        now = timezone.now()
        schools_count = 0
        offers_count = 0

        for school_data in SCHOOLS:
            school = upsert_school(school_data, now=now)
            schools_count += 1
            offers_count += upsert_school_assets(school, school_data, categories)

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded {schools_count} driving schools and {offers_count} course offers."
            )
        )
        self.stdout.write(
            "Use --reset when you want to recreate the dataset from scratch."
        )


def load_categories() -> dict[str, LicenseCategory]:
    categories = {category.code: category for category in LicenseCategory.objects.all()}
    missing_codes = sorted(
        {
            offer["category"]
            for school in SCHOOLS
            for offer in school["offers"]
            if offer["category"] not in categories
        }
    )
    if missing_codes:
        raise CommandError(
            "Missing license categories: "
            f"{', '.join(missing_codes)}. Run migrations before seeding offers."
        )
    return categories


def upsert_school(school_data: dict[str, Any], *, now):
    registry_number = f"{SEED_REGISTRY_PREFIX}-{school_data['key'].upper()}"
    school, _ = DrivingSchool.objects.update_or_create(
        registry_number=registry_number,
        defaults={
            "name": school_data["name"],
            "slug": school_data["key"],
            "description": school_data["description"],
            "city": school_data["city"],
            "street": school_data["street"],
            "postal_code": school_data["postal_code"],
            "phone": school_data["phone"],
            "email": school_data["email"],
            "website": school_data["website"],
            "image_url": school_data["image_url"],
            "opening_hours": school_data["opening_hours"],
            "rating": school_data["rating"],
            "review_count": school_data["review_count"],
            "pass_rate": school_data["pass_rate"],
            "registry_authority": school_data["registry_authority"],
            "registry_verified_at": now if school_data["is_registry_verified"] else None,
            "is_registry_verified": school_data["is_registry_verified"],
            "is_active": school_data["is_active"],
        },
    )
    return school


def upsert_school_assets(
    school: DrivingSchool,
    school_data: dict[str, Any],
    categories: dict[str, LicenseCategory],
) -> int:
    offers_count = 0
    for offer_data in school_data["offers"]:
        category = categories[offer_data["category"]]
        offer, _ = SchoolCourseOffer.objects.update_or_create(
            school=school,
            category=category,
            defaults={
                "name": f"Kurs kategorii {category.code}",
                "base_price": offer_data["base_price"],
                "theory_hours": offer_data["theory_hours"],
                "practice_hours": offer_data["practice_hours"],
                "installments_available": offer_data.get("installments_available", True),
                "is_active": offer_data.get("is_active", True),
                "accepts_enrollments": offer_data.get("accepts_enrollments", True),
            },
        )
        offers_count += 1
        upsert_extras(offer, category.code)

    upsert_instructors(school, school_data["instructors"])
    upsert_vehicles(school, school_data["vehicles"], categories)
    upsert_reviews(school, school_data["offers"], categories)
    create_inactive_offer_variant(school, categories)
    create_inactive_instructor_variant(school)
    return offers_count


def upsert_extras(offer: SchoolCourseOffer, category_code: str) -> None:
    extras = extras_for_category(category_code)
    for extra_data in extras:
        SchoolCourseExtra.objects.update_or_create(
            course_offer=offer,
            name=extra_data["name"],
            defaults={
                "description": extra_data["description"],
                "price": extra_data["price"],
                "is_active": True,
            },
        )
    SchoolCourseExtra.objects.update_or_create(
        course_offer=offer,
        name="Archiwalny dodatek testowy",
        defaults={
            "description": "Nieaktywny dodatek do sprawdzenia filtrowania w API.",
            "price": 1,
            "is_active": False,
        },
    )


def extras_for_category(category_code: str) -> list[dict[str, Any]]:
    if category_code in {"AM", "A1", "A2", "A"}:
        return [*COMMON_EXTRAS[:2], *MOTORCYCLE_EXTRAS]
    if category_code in {"C1", "C1+E", "C", "C+E", "D1", "D1+E", "D", "D+E"}:
        return [*COMMON_EXTRAS[:2], *PROFESSIONAL_EXTRAS]
    if category_code == "TRAM":
        return [*COMMON_EXTRAS[:2], *TRAM_EXTRAS]
    return COMMON_EXTRAS


def upsert_instructors(school: DrivingSchool, instructors: list[dict[str, Any]]) -> None:
    for instructor_data in instructors:
        SchoolInstructor.objects.update_or_create(
            school=school,
            name=instructor_data["name"],
            defaults={
                "rating": instructor_data["rating"],
                "experience_years": instructor_data["experience_years"],
                "categories": instructor_data["categories"],
                "is_active": True,
            },
        )


def upsert_vehicles(
    school: DrivingSchool,
    vehicles: list[dict[str, Any]],
    categories: dict[str, LicenseCategory],
) -> None:
    for vehicle_data in vehicles:
        category = categories[vehicle_data["category"]]
        SchoolVehicle.objects.update_or_create(
            school=school,
            license_category=category,
            brand=vehicle_data["brand"],
            model=vehicle_data["model"],
            defaults={
                "year": vehicle_data["year"],
                "is_active": True,
            },
        )


def upsert_reviews(
    school: DrivingSchool,
    offers: list[dict[str, Any]],
    categories: dict[str, LicenseCategory],
) -> None:
    first_category = categories[offers[0]["category"]]
    for review_data in REVIEWS:
        SchoolReview.objects.update_or_create(
            school=school,
            author_name=review_data["author_name"],
            category=first_category,
            date=review_data["date"],
            defaults={
                "rating": review_data["rating"],
                "comment": review_data["comment"],
                "status": SchoolReviewStatus.PUBLIC,
            },
        )


def create_inactive_offer_variant(
    school: DrivingSchool,
    categories: dict[str, LicenseCategory],
) -> None:
    if school.city != "Warszawa":
        return

    category = categories["C"]
    offer, _ = SchoolCourseOffer.objects.update_or_create(
        school=school,
        category=category,
        defaults={
            "name": "Nieaktywna oferta kategorii C",
            "base_price": 9999,
            "theory_hours": 20,
            "practice_hours": 30,
            "installments_available": False,
            "is_active": False,
            "accepts_enrollments": False,
        },
    )
    SchoolCourseExtra.objects.update_or_create(
        course_offer=offer,
        name="Nieaktywny pakiet C",
        defaults={
            "description": "Oferta nie powinna być widoczna w publicznej wyszukiwarce.",
            "price": 1,
            "is_active": False,
        },
    )


def create_inactive_instructor_variant(school: DrivingSchool) -> None:
    SchoolInstructor.objects.update_or_create(
        school=school,
        name="Archiwalny Instruktor Testowy",
        defaults={
            "rating": "1.00",
            "experience_years": 1,
            "categories": ["B"],
            "is_active": False,
        },
    )
