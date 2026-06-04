from datetime import timedelta
from typing import Any

from apps.licensing.models import LicenseCategory
from apps.schools.models import SchoolVehicle, SchoolVehicleStatus, VehicleTransmission


FLEET_SPECS = {
    "auto_start": [
        ("B", "Toyota", "Yaris", 2025, "WA 1001D", VehicleTransmission.MANUAL, SchoolVehicleStatus.ACTIVE, "Pojazd egzaminacyjny, kamera cofania."),
        ("B", "Hyundai", "i20", 2024, "WA 1002D", VehicleTransmission.MANUAL, SchoolVehicleStatus.ACTIVE, "Auto do jazd miejskich i placu."),
        ("B", "Kia", "Rio", 2023, "WA 1003D", VehicleTransmission.MANUAL, SchoolVehicleStatus.ACTIVE, "Zapasowy samochód kategorii B."),
        ("B", "Toyota", "Corolla", 2025, "WA 1004D", VehicleTransmission.AUTOMATIC, SchoolVehicleStatus.ACTIVE, "Automat do jazd doszkalających."),
        ("B", "Skoda", "Fabia", 2022, "WA 1005D", VehicleTransmission.MANUAL, SchoolVehicleStatus.SERVICE, "Przegląd okresowy sprzęgła."),
        ("A1", "Honda", "CB125F", 2024, "WA 1101D", VehicleTransmission.MANUAL, SchoolVehicleStatus.ACTIVE, "Motocykl do szkolenia A1."),
        ("A1", "Yamaha", "MT-125", 2023, "WA 1102D", VehicleTransmission.MANUAL, SchoolVehicleStatus.ACTIVE, "Motocykl na plac manewrowy."),
        ("B+E", "Toyota", "RAV4 z przyczepą", 2023, "WA 1201D", VehicleTransmission.MANUAL, SchoolVehicleStatus.ACTIVE, "Zestaw do kategorii B+E."),
    ],
    "v_max": [
        ("A", "Yamaha", "MT-07", 2024, "WV 2001D", VehicleTransmission.MANUAL, SchoolVehicleStatus.ACTIVE, "Motocykl główny kat. A."),
        ("A", "Kawasaki", "Z650", 2025, "WV 2002D", VehicleTransmission.MANUAL, SchoolVehicleStatus.ACTIVE, "Motocykl do jazd miejskich."),
        ("A2", "Honda", "CB500F", 2024, "WV 2101D", VehicleTransmission.MANUAL, SchoolVehicleStatus.ACTIVE, "Motocykl A2 dla kursantów 20+."),
        ("B", "Kia", "Ceed", 2025, "WV 2201D", VehicleTransmission.MANUAL, SchoolVehicleStatus.ACTIVE, "Samochód osobowy premium."),
        ("B", "Toyota", "Yaris", 2024, "WV 2202D", VehicleTransmission.AUTOMATIC, SchoolVehicleStatus.ACTIVE, "Automat do jazd doszkalających."),
        ("B+E", "Skoda", "Kodiaq z przyczepą", 2023, "WV 2301D", VehicleTransmission.MANUAL, SchoolVehicleStatus.ACTIVE, "Zestaw szkoleniowy B+E."),
        ("C", "MAN", "TGL", 2022, "WV 2401D", VehicleTransmission.MANUAL, SchoolVehicleStatus.ACTIVE, "Pojazd ciężarowy szkoleniowy."),
        ("C", "Mercedes-Benz", "Atego", 2021, "WV 2402D", VehicleTransmission.MANUAL, SchoolVehicleStatus.SERVICE, "Serwis tachografu."),
        ("C+E", "Volvo", "FH z naczepą", 2020, "WV 2501D", VehicleTransmission.MANUAL, SchoolVehicleStatus.ACTIVE, "Zestaw C+E do placu i miasta."),
    ],
}


def create_vehicle(*, school, category, brand, model, year, registration_number, transmission, status, note, now):
    SchoolVehicle.objects.update_or_create(
        school=school,
        registration_number=registration_number,
        defaults={
            "license_category": category,
            "brand": brand,
            "model": model,
            "year": year,
            "transmission": transmission,
            "status": status,
            "inspection_valid_until": (now + timedelta(days=210)).date(),
            "insurance_valid_until": (now + timedelta(days=330)).date(),
            "service_notes": note,
            "is_active": status == SchoolVehicleStatus.ACTIVE,
        },
    )


def create_demo_fleet(*, auto_start, v_max, now):
    SchoolVehicle.objects.filter(
        school__in=[auto_start, v_max],
        registration_number="",
    ).delete()

    categories = LicenseCategory.objects.in_bulk(
        ["A", "A1", "A2", "B", "B+E", "C", "C+E"],
        field_name="code",
    )
    for school_key, school in (("auto_start", auto_start), ("v_max", v_max)):
        for spec in FLEET_SPECS[school_key]:
            code, brand, model, year, registration, transmission, status, note = spec
            create_vehicle(
                school=school,
                category=categories[code],
                brand=brand,
                model=model,
                year=year,
                registration_number=registration,
                transmission=transmission,
                status=status,
                note=note,
                now=now,
            )

# Public school search seed data.


def fleet(
    category: str,
    brand: str,
    model: str,
    year: int,
    count: int,
    *,
    transmission: str = VehicleTransmission.MANUAL,
) -> dict[str, Any]:
    return {
        "category": category,
        "brand": brand,
        "model": model,
        "year": year,
        "count": count,
        "transmission": transmission,
    }
