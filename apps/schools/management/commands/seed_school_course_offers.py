from __future__ import annotations

from datetime import date, timedelta
from typing import Any

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    DrivingSchool,
    SchoolCourseExtra,
    SchoolCourseOffer,
    SchoolInstructor,
    SchoolReview,
    SchoolReviewStatus,
    SchoolVehicle,
    SchoolVehicleStatus,
    VehicleTransmission,
)
from apps.users.models import User

SEED_REGISTRY_PREFIX = "DRIVELY-SEED"

COMMON_EXTRAS = [
    {
        "name": "Dodatkowa godzina jazdy",
        "description": "Jedna dodatkowa godzina praktyki z instruktorem.",
        "price": 190,
    },
    {
        "name": "Pakiet egzaminacyjny",
        "description": "Powtórka manewrów i przejazd po trasach WORD.",
        "price": 450,
    },
    {
        "name": "Materiały online premium",
        "description": "Dostęp do testów, fiszek i nagrań z wykładów przez 90 dni.",
        "price": 129,
    },
    {
        "name": "Konsultacja instruktorska",
        "description": "Indywidualne omówienie planu kursu i najczęstszych błędów.",
        "price": 160,
    },
]

CAR_EXTRAS = [
    {
        "name": "Jazdy po zmroku",
        "description": "Pakiet trzech jazd wieczornych w ruchu miejskim.",
        "price": 520,
    },
    {
        "name": "Jazdy po trasach ekspresowych",
        "description": "Dodatkowa jazda poza miastem i na trasach szybkiego ruchu.",
        "price": 360,
    },
    {
        "name": "Automat zamiast manuala",
        "description": "Realizacja części jazd pojazdem z automatyczną skrzynią biegów.",
        "price": 300,
    },
]

MOTORCYCLE_EXTRAS = [
    {
        "name": "Plac manewrowy premium",
        "description": "Dodatkowa sesja manewrów z instruktorem motocyklowym.",
        "price": 280,
    },
    {
        "name": "Kask i interkom na kurs",
        "description": "Wypożyczenie kasku z interkomem na cały kurs.",
        "price": 180,
    },
    {
        "name": "Jazda defensywna motocyklem",
        "description": "Ćwiczenia hamowania awaryjnego i obserwacji ruchu.",
        "price": 420,
    },
]

PROFESSIONAL_EXTRAS = [
    {
        "name": "Jazda z ładunkiem",
        "description": "Dodatkowe ćwiczenia z masą i gabarytami pojazdu.",
        "price": 720,
    },
    {
        "name": "Przygotowanie do kwalifikacji",
        "description": "Konsultacja organizacyjna przed kwalifikacją zawodową.",
        "price": 390,
    },
    {
        "name": "Manewry na placu zawodowym",
        "description": "Dodatkowy blok placu dla pojazdów ciężkich lub autobusów.",
        "price": 640,
    },
]

TRAM_EXTRAS = [
    {
        "name": "Symulator tramwaju",
        "description": "Dodatkowa sesja na symulatorze sytuacji awaryjnych.",
        "price": 540,
    },
    {
        "name": "Praktyka na pętli",
        "description": "Dodatkowy blok manewrów i procedur na pętli tramwajowej.",
        "price": 620,
    },
]

REVIEW_TEMPLATES = [
    {
        "author_name": "Karolina W.",
        "rating": 5,
        "date": date(2026, 5, 12),
        "comment": "Dużo terminów jazd i bardzo konkretne przygotowanie do egzaminu.",
    },
    {
        "author_name": "Michał K.",
        "rating": 5,
        "date": date(2026, 4, 28),
        "comment": "Instruktorzy cierpliwi, a biuro szybko odpowiada na pytania o dokumenty.",
    },
    {
        "author_name": "Natalia S.",
        "rating": 4,
        "date": date(2026, 4, 9),
        "comment": "Bardzo dobre materiały online i sensowny harmonogram jazd.",
    },
    {
        "author_name": "Piotr R.",
        "rating": 5,
        "date": date(2026, 3, 22),
        "comment": "",
    },
    {
        "author_name": "Aleksandra M.",
        "rating": 3,
        "date": date(2026, 3, 3),
        "comment": "Jazdy były merytoryczne, ale kilka razy musiałam przekładać termin.",
    },
    {
        "author_name": "Tomasz B.",
        "rating": 2,
        "date": date(2026, 2, 14),
        "comment": "Kontakt z biurem mógłby być szybszy, szczególnie przed egzaminem.",
    },
    {
        "author_name": "Julia P.",
        "rating": 1,
        "date": date(2026, 1, 30),
        "comment": "Nie udało mi się dopasować terminów jazd do pracy zmianowej.",
    },
]

POSITIVE_REVIEW_COMMENTS = [
    "Instruktor spokojnie tłumaczył manewry i dawał konkretne wskazówki.",
    "Duży plus za możliwość wyboru terminów wieczornych i weekendowych.",
    "Plac manewrowy był dobrze przygotowany, a samochody czyste i sprawne.",
    "Po każdej jeździe wiedziałem, co poprawić przed kolejnym spotkaniem.",
    "Materiały online pomogły mi szybko wrócić do trudniejszych pytań z teorii.",
]

NEUTRAL_REVIEW_COMMENTS = [
    "Kurs ogólnie w porządku, ale czasem trzeba było poczekać na wolny termin.",
    "Instruktorzy pomocni, choć organizacja dokumentów mogłaby być czytelniejsza.",
    "Dobre przygotowanie do miasta, mniej jazd poza głównymi trasami egzaminacyjnymi.",
]

NEGATIVE_REVIEW_COMMENTS = [
    "Kilka jazd zostało przełożonych w ostatniej chwili.",
    "Trudno było dodzwonić się do biura w godzinach popołudniowych.",
    "Oczekiwałem dokładniejszego omówienia błędów po jazdach próbnych.",
]


def offer(
    category: str,
    name: str,
    base_price: int,
    *,
    theory_hours: int = 30,
    practice_hours: int = 30,
    installments_available: bool = True,
) -> dict[str, Any]:
    return {
        "category": category,
        "name": name,
        "base_price": base_price,
        "theory_hours": theory_hours,
        "practice_hours": practice_hours,
        "installments_available": installments_available,
    }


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


def instructor(
    name: str,
    rating: str,
    experience_years: int,
    categories: list[str],
) -> dict[str, Any]:
    return {
        "name": name,
        "rating": rating,
        "experience_years": experience_years,
        "categories": categories,
    }


SCHOOLS: list[dict[str, Any]] = [
    {
        "key": "warszawa-centrum-drive",
        "name": "Centrum Drive Warszawa",
        "description": (
            "Duża warszawska szkoła z flotą samochodów osobowych, motocyklami "
            "i przyczepami. Dane pokazują pełny publiczny profil szkoły."
        ),
        "city": "Warszawa",
        "street": "ul. Marszałkowska 87",
        "postal_code": "00-683",
        "latitude": "52.229700",
        "longitude": "21.013200",
        "phone": "+48 22 456 78 90",
        "email": "kontakt@centrum-drive.test",
        "website": "https://centrum-drive.test",
        "image_url": "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d",
        "opening_hours": "Pon.-Pt. 7:00-20:00, Sob. 9:00-15:00",
        "rating": "4.86",
        "review_count": 214,
        "pass_rate": 83,
        "registry_authority": "Prezydent m.st. Warszawy",
        "is_registry_verified": True,
        "is_active": True,
        "plate_prefix": "WX",
        "offers": [
            offer("B", "Kurs B Warszawa Standard", 4090),
            offer("B+E", "Kurs B+E z przyczepą", 2850, theory_hours=0, practice_hours=15),
            offer("AM", "Kurs AM miejski", 1850, theory_hours=10, practice_hours=10),
            offer("A1", "Kurs A1 od podstaw", 3190, practice_hours=20),
            offer("A2", "Kurs A2 z placem premium", 3590, practice_hours=20),
            offer("A", "Kurs A bez ograniczeń", 3990, practice_hours=20),
        ],
        "instructors": [
            instructor("Anna Skowrońska", "4.95", 12, ["B", "B+E"]),
            instructor("Marek Wolski", "4.89", 10, ["B"]),
            instructor("Katarzyna Biel", "4.82", 7, ["B", "AM"]),
            instructor("Tomasz Radwan", "4.78", 9, ["A1", "A2", "A"]),
            instructor("Paweł Rondo", "4.72", 6, ["A2", "A"]),
            instructor("Ewa Parkuj", "4.84", 8, ["B", "B+E"]),
        ],
        "fleet": [
            fleet("B", "Toyota", "Yaris", 2025, 7),
            fleet("B", "Hyundai", "i20", 2024, 4, transmission=VehicleTransmission.AUTOMATIC),
            fleet("B+E", "Skoda", "Octavia z przyczepą", 2023, 2),
            fleet("AM", "Romet", "ZK 50", 2023, 1),
            fleet("A1", "Honda", "CB125R", 2024, 1),
            fleet("A2", "Yamaha", "MT-03", 2024, 1),
            fleet("A", "Yamaha", "MT-07", 2024, 1),
        ],
    },
    {
        "key": "warszawa-mokotow-pro",
        "name": "Mokotów Pro Nauka Jazdy",
        "description": (
            "Ośrodek nastawiony na intensywne kursy w południowej Warszawie, "
            "z ofertami osobowymi, motocyklowymi i ciężarowymi."
        ),
        "city": "Warszawa",
        "street": "ul. Puławska 145",
        "postal_code": "02-715",
        "latitude": "52.179500",
        "longitude": "21.021100",
        "phone": "+48 22 612 30 30",
        "email": "biuro@mokotow-pro.test",
        "website": "https://mokotow-pro.test",
        "image_url": "https://images.unsplash.com/photo-1503376780353-7e6692767b70",
        "opening_hours": "Pon.-Pt. 6:30-21:00, Sob. 8:00-16:00",
        "rating": "4.78",
        "review_count": 178,
        "pass_rate": 80,
        "registry_authority": "Prezydent m.st. Warszawy",
        "is_registry_verified": True,
        "is_active": True,
        "plate_prefix": "WM",
        "offers": [
            offer("B", "Kurs B Intensywny", 4290),
            offer("B+E", "Kurs B+E weekendowy", 2950, theory_hours=0, practice_hours=15),
            offer("A2", "Kurs A2 szybki start", 3690, practice_hours=20),
            offer("A", "Kurs A premium", 4090, practice_hours=20),
            offer("C", "Kurs C zawodowy", 6790, theory_hours=20, practice_hours=30),
            offer("C+E", "Kurs C+E z naczepą", 7990, theory_hours=20, practice_hours=25),
        ],
        "instructors": [
            instructor("Robert Wilanowski", "4.88", 14, ["B", "B+E"]),
            instructor("Magdalena Dolna", "4.80", 9, ["B"]),
            instructor("Patryk Moto", "4.74", 7, ["A2", "A"]),
            instructor("Grzegorz Truck", "4.86", 15, ["C", "C+E"]),
            instructor("Joanna Manewr", "4.79", 8, ["B", "B+E"]),
        ],
        "fleet": [
            fleet("B", "Kia", "Rio", 2025, 7),
            fleet("B", "Toyota", "Corolla", 2024, 3, transmission=VehicleTransmission.AUTOMATIC),
            fleet("B+E", "Volkswagen", "Golf z przyczepą", 2023, 2),
            fleet("A2", "Kawasaki", "Z400", 2024, 2),
            fleet("A", "Honda", "CB650R", 2024, 1),
            fleet("C", "MAN", "TGL", 2022, 2),
            fleet("C+E", "DAF", "XF z naczepą", 2021, 1),
        ],
    },
    {
        "key": "warszawa-bialoleka-auto",
        "name": "Białołęka Auto Akademia",
        "description": (
            "Szkoła dla północnej Warszawy z dużą dostępnością terminów i "
            "różnymi wariantami kategorii B oraz motocykli."
        ),
        "city": "Warszawa",
        "street": "ul. Modlińska 201",
        "postal_code": "03-122",
        "latitude": "52.330800",
        "longitude": "20.981200",
        "phone": "+48 22 390 40 40",
        "email": "kontakt@bialoleka-auto.test",
        "website": "https://bialoleka-auto.test",
        "image_url": "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7",
        "opening_hours": "Pon.-Pt. 8:00-20:00, Sob. 8:00-14:00",
        "rating": "4.71",
        "review_count": 132,
        "pass_rate": 77,
        "registry_authority": "Prezydent m.st. Warszawy",
        "is_registry_verified": True,
        "is_active": True,
        "plate_prefix": "WB",
        "offers": [
            offer("B", "Kurs B elastyczny", 3890),
            offer("B1", "Kurs B1 dla młodszych kursantów", 3490),
            offer("B+E", "Kurs B+E z manewrami", 2750, theory_hours=0, practice_hours=15),
            offer("AM", "Kurs AM", 1750, theory_hours=10, practice_hours=10),
            offer("A1", "Kurs A1", 3050, practice_hours=20),
            offer("A2", "Kurs A2", 3490, practice_hours=20),
        ],
        "instructors": [
            instructor("Łukasz Biały", "4.73", 8, ["B", "B1"]),
            instructor("Paulina Tarchomin", "4.79", 6, ["B", "AM"]),
            instructor("Sebastian Most", "4.68", 9, ["B+E"]),
            instructor("Klaudia Moto", "4.77", 5, ["A1", "A2"]),
        ],
        "fleet": [
            fleet("B", "Renault", "Clio", 2025, 6),
            fleet("B", "Opel", "Corsa", 2024, 3, transmission=VehicleTransmission.AUTOMATIC),
            fleet("B1", "Aixam", "City", 2023, 1),
            fleet("B+E", "Skoda", "Scala z przyczepą", 2023, 2),
            fleet("AM", "Junak", "905", 2022, 1),
            fleet("A1", "Suzuki", "GSX-S125", 2023, 1),
            fleet("A2", "Honda", "CB500F", 2024, 1),
        ],
    },
    {
        "key": "warszawa-ursynow-park-drive",
        "name": "Ursynów Park Drive",
        "description": (
            "Warszawska szkoła z Ursynowa z dużą flotą samochodów i ofertą "
            "dla kursantów z południowych dzielnic miasta."
        ),
        "city": "Warszawa",
        "street": "ul. Puławska 427",
        "postal_code": "02-801",
        "latitude": "52.141900",
        "longitude": "21.056600",
        "phone": "+48 22 701 10 10",
        "email": "kontakt@ursynow-park-drive.test",
        "website": "https://ursynow-park-drive.test",
        "image_url": "https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98",
        "opening_hours": "Pon.-Pt. 7:30-19:30, Sob. 9:00-15:00",
        "rating": "4.69",
        "review_count": 96,
        "pass_rate": 75,
        "registry_authority": "Prezydent m.st. Warszawy",
        "is_registry_verified": True,
        "is_active": True,
        "plate_prefix": "WU",
        "offers": [
            offer("B", "Kurs B Ursynów", 3790),
            offer("B+E", "Kurs B+E", 2650, theory_hours=0, practice_hours=15),
            offer("A1", "Kurs A1", 2990, practice_hours=20),
            offer("A2", "Kurs A2", 3390, practice_hours=20),
            offer("T", "Kurs T Ursynów", 3190, practice_hours=20),
        ],
        "instructors": [
            instructor("Agnieszka Ursynowska", "4.76", 9, ["B"]),
            instructor("Marcin Parkowy", "4.71", 7, ["B", "B+E"]),
            instructor("Rafał Kabacki", "4.65", 11, ["T"]),
            instructor("Dorota Moto", "4.70", 6, ["A1", "A2"]),
        ],
        "fleet": [
            fleet("B", "Toyota", "Yaris", 2025, 6),
            fleet("B", "Hyundai", "i20", 2024, 2, transmission=VehicleTransmission.AUTOMATIC),
            fleet("B+E", "Volkswagen", "Golf z przyczepą", 2022, 2),
            fleet("A1", "Honda", "CB125R", 2023, 1),
            fleet("A2", "Yamaha", "MT-03", 2023, 1),
            fleet("T", "New Holland", "T4", 2020, 1),
        ],
    },
    {
        "key": "warszawa-ursus-start-plus",
        "name": "Ursus Start Plus",
        "description": (
            "Duży ośrodek w warszawskim Ursusie z kursami osobowymi oraz "
            "zawodowymi dla samochodów ciężarowych i autobusów."
        ),
        "city": "Warszawa",
        "street": "ul. Cierlicka 18",
        "postal_code": "02-495",
        "latitude": "52.195500",
        "longitude": "20.884900",
        "phone": "+48 22 728 20 20",
        "email": "biuro@ursus-start-plus.test",
        "website": "https://ursus-start-plus.test",
        "image_url": "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957",
        "opening_hours": "Pon.-Pt. 6:00-20:00, Sob. 8:00-16:00",
        "rating": "4.91",
        "review_count": 188,
        "pass_rate": 86,
        "registry_authority": "Prezydent m.st. Warszawy",
        "is_registry_verified": True,
        "is_active": True,
        "plate_prefix": "WU",
        "offers": [
            offer("B", "Kurs B Ursus", 3990),
            offer("B+E", "Kurs B+E", 2850, theory_hours=0, practice_hours=15),
            offer("C", "Kurs C zawodowy", 6490, theory_hours=20, practice_hours=30),
            offer("C+E", "Kurs C+E", 7790, theory_hours=20, practice_hours=25),
            offer("D", "Kurs D autobus", 8990, theory_hours=20, practice_hours=40),
            offer("D+E", "Kurs D+E", 9490, theory_hours=20, practice_hours=25),
        ],
        "instructors": [
            instructor("Wojciech Ursus", "4.94", 16, ["B", "B+E"]),
            instructor("Iwona Zachodnia", "4.86", 10, ["B"]),
            instructor("Daniel Truck", "4.92", 18, ["C", "C+E"]),
            instructor("Magdalena Bus", "4.89", 15, ["D", "D+E"]),
            instructor("Bartosz Plac", "4.80", 9, ["B+E", "C"]),
        ],
        "fleet": [
            fleet("B", "Kia", "Rio", 2025, 6),
            fleet("B", "Toyota", "Corolla", 2024, 2, transmission=VehicleTransmission.AUTOMATIC),
            fleet("B+E", "Skoda", "Octavia z przyczepą", 2023, 2),
            fleet("C", "Mercedes-Benz", "Atego", 2022, 3),
            fleet("C+E", "Volvo", "FH z naczepą", 2021, 2),
            fleet("D", "Solaris", "Urbino", 2020, 2),
            fleet("D+E", "Mercedes-Benz", "Tourismo z przyczepą", 2020, 1),
        ],
    },
    {
        "key": "warszawa-targowek-trasa",
        "name": "Targówek Trasa Szkoła Jazdy",
        "description": (
            "Szkoła dla północno-wschodniej Warszawy z ofertą dla Targówka, "
            "Bródna i Zacisza."
        ),
        "city": "Warszawa",
        "street": "ul. Radzymińska 151",
        "postal_code": "03-576",
        "latitude": "52.283900",
        "longitude": "21.052900",
        "phone": "+48 22 771 31 31",
        "email": "kontakt@targowek-trasa.test",
        "website": "https://targowek-trasa.test",
        "image_url": "https://images.unsplash.com/photo-1525609004556-c46c7d6cf023",
        "opening_hours": "Pon.-Pt. 8:00-19:00, Sob. 8:00-13:00",
        "rating": "4.57",
        "review_count": 74,
        "pass_rate": 72,
        "registry_authority": "Prezydent m.st. Warszawy",
        "is_registry_verified": True,
        "is_active": True,
        "plate_prefix": "WTG",
        "offers": [
            offer("B", "Kurs B Targówek", 3690),
            offer("B+E", "Kurs B+E", 2590, theory_hours=0, practice_hours=15),
            offer("AM", "Kurs AM", 1690, theory_hours=10, practice_hours=10),
            offer("A1", "Kurs A1", 2950, practice_hours=20),
            offer("A2", "Kurs A2", 3350, practice_hours=20),
        ],
        "instructors": [
            instructor("Kamil Targowski", "4.61", 7, ["B"]),
            instructor("Olga Zacisze", "4.64", 6, ["B", "B+E"]),
            instructor("Mateusz Moto", "4.58", 5, ["AM", "A1", "A2"]),
            instructor("Natalia Trasa", "4.66", 8, ["B"]),
        ],
        "fleet": [
            fleet("B", "Opel", "Corsa", 2024, 6),
            fleet("B", "Toyota", "Yaris", 2024, 2, transmission=VehicleTransmission.AUTOMATIC),
            fleet("B+E", "Ford", "Focus z przyczepą", 2022, 2),
            fleet("AM", "Romet", "ZK 50", 2021, 1),
            fleet("A1", "Suzuki", "GSX-S125", 2022, 1),
            fleet("A2", "Honda", "CB500F", 2023, 1),
        ],
    },
    {
        "key": "warszawa-bielany-akademia",
        "name": "Akademia Kierowcy Bielany",
        "description": (
            "Warszawska akademia z kursami osobowymi, przyczepami i kategoriami "
            "zawodowymi dla północnych dzielnic miasta."
        ),
        "city": "Warszawa",
        "street": "ul. Kasprowicza 21",
        "postal_code": "01-871",
        "latitude": "52.285700",
        "longitude": "20.944600",
        "phone": "+48 22 774 44 44",
        "email": "biuro@akademia-bielany.test",
        "website": "https://akademia-bielany.test",
        "image_url": "https://images.unsplash.com/photo-1511919884226-fd3cad34687c",
        "opening_hours": "Pon.-Pt. 7:00-19:00, Sob. 9:00-14:00",
        "rating": "4.63",
        "review_count": 110,
        "pass_rate": 79,
        "registry_authority": "Prezydent m.st. Warszawy",
        "is_registry_verified": True,
        "is_active": True,
        "plate_prefix": "WB",
        "offers": [
            offer("B", "Kurs B Bielany", 3790),
            offer("B+E", "Kurs B+E", 2690, theory_hours=0, practice_hours=15),
            offer("C1", "Kurs C1", 5290, theory_hours=20, practice_hours=20),
            offer("C1+E", "Kurs C1+E", 5790, theory_hours=20, practice_hours=20),
            offer("D1", "Kurs D1", 6990, theory_hours=20, practice_hours=30),
        ],
        "instructors": [
            instructor("Radosław Bielany", "4.72", 11, ["B", "B+E"]),
            instructor("Alicja Północ", "4.68", 8, ["B"]),
            instructor("Mariusz C1", "4.70", 13, ["C1", "C1+E"]),
            instructor("Beata Bus", "4.66", 10, ["D1"]),
        ],
        "fleet": [
            fleet("B", "Hyundai", "i20", 2025, 6),
            fleet("B", "Renault", "Clio", 2024, 2, transmission=VehicleTransmission.AUTOMATIC),
            fleet("B+E", "Volkswagen", "Golf z przyczepą", 2023, 2),
            fleet("C1", "Iveco", "Daily", 2022, 2),
            fleet("C1+E", "Iveco", "Daily z przyczepą", 2021, 1),
            fleet("D1", "Mercedes-Benz", "Sprinter", 2022, 2),
        ],
    },
    {
        "key": "warszawa-wawer-bezpieczny",
        "name": "Bezpieczny Wawer",
        "description": (
            "Szkoła z południowo-wschodniej Warszawy, nastawiona na spokojne "
            "tempo nauki i jazdy po Wawrze oraz trasach miejskich."
        ),
        "city": "Warszawa",
        "street": "ul. Patriotów 119",
        "postal_code": "04-950",
        "latitude": "52.204500",
        "longitude": "21.183200",
        "phone": "+48 22 779 50 50",
        "email": "kontakt@bezpieczny-wawer.test",
        "website": "https://bezpieczny-wawer.test",
        "image_url": "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee",
        "opening_hours": "Pon.-Pt. 8:00-18:00",
        "rating": "4.52",
        "review_count": 68,
        "pass_rate": 70,
        "registry_authority": "Prezydent m.st. Warszawy",
        "is_registry_verified": True,
        "is_active": True,
        "plate_prefix": "WWA",
        "offers": [
            offer("B", "Kurs B Wawer", 3590),
            offer("B+E", "Kurs B+E", 2490, theory_hours=0, practice_hours=15),
            offer("AM", "Kurs AM", 1590, theory_hours=10, practice_hours=10),
            offer("A2", "Kurs A2", 3290, practice_hours=20),
            offer("T", "Kurs T", 2990, practice_hours=20),
        ],
        "instructors": [
            instructor("Ewelina Wawer", "4.58", 7, ["B"]),
            instructor("Jacek Falenica", "4.49", 9, ["B", "B+E"]),
            instructor("Maciej Moto", "4.54", 6, ["AM", "A2"]),
            instructor("Henryk Rolniczy", "4.42", 14, ["T"]),
        ],
        "fleet": [
            fleet("B", "Fiat", "Tipo", 2024, 6),
            fleet("B", "Toyota", "Yaris", 2024, 2, transmission=VehicleTransmission.AUTOMATIC),
            fleet("B+E", "Skoda", "Fabia z przyczepą", 2022, 1),
            fleet("AM", "Junak", "905", 2022, 1),
            fleet("A2", "Yamaha", "MT-03", 2023, 1),
            fleet("T", "Ursus", "C-380", 2019, 1),
        ],
    },
    {
        "key": "warszawa-bielany-drive",
        "name": "Bielany Drive",
        "description": (
            "Szkoła obsługująca Bielany i północną Warszawę. W seedzie ma "
            "rozbudowaną flotę osobową oraz kursy przyczepowe."
        ),
        "city": "Warszawa",
        "street": "ul. Marymoncka 55",
        "postal_code": "01-868",
        "latitude": "52.292200",
        "longitude": "20.949300",
        "phone": "+48 22 751 60 60",
        "email": "kontakt@bielany-drive.test",
        "website": "https://bielany-drive.test",
        "image_url": "https://images.unsplash.com/photo-1558981806-ec527fa84c39",
        "opening_hours": "Pon.-Pt. 8:30-19:30, Sob. 9:00-13:00",
        "rating": "4.60",
        "review_count": 82,
        "pass_rate": 73,
        "registry_authority": "Prezydent m.st. Warszawy",
        "is_registry_verified": True,
        "is_active": True,
        "plate_prefix": "WBI",
        "offers": [
            offer("B", "Kurs B Bielany", 3690),
            offer("B+E", "Kurs B+E", 2590, theory_hours=0, practice_hours=15),
            offer("A1", "Kurs A1", 2990, practice_hours=20),
            offer("A2", "Kurs A2", 3390, practice_hours=20),
            offer("C1", "Kurs C1", 5190, theory_hours=20, practice_hours=20),
        ],
        "instructors": [
            instructor("Justyna Bielany", "4.66", 8, ["B"]),
            instructor("Tadeusz Marymont", "4.58", 12, ["B", "B+E"]),
            instructor("Szymon Młociny", "4.57", 6, ["A1", "A2"]),
            instructor("Marta C1", "4.62", 10, ["C1"]),
        ],
        "fleet": [
            fleet("B", "Toyota", "Yaris", 2025, 6),
            fleet("B", "Kia", "Rio", 2024, 2, transmission=VehicleTransmission.AUTOMATIC),
            fleet("B+E", "Ford", "Focus z przyczepą", 2023, 2),
            fleet("A1", "Honda", "CB125R", 2023, 1),
            fleet("A2", "Kawasaki", "Z400", 2023, 1),
            fleet("C1", "Renault", "Master", 2021, 1),
        ],
    },
    {
        "key": "warszawa-praga-miejska-jazda",
        "name": "Praga Miejska Jazda",
        "description": (
            "Kompaktowa, ale produkcyjnie wyglądająca szkoła z Pragi. "
            "Ma kilkanaście pojazdów i kilka wariantów kursów miejskich."
        ),
        "city": "Warszawa",
        "street": "ul. Targowa 27",
        "postal_code": "03-728",
        "latitude": "52.253400",
        "longitude": "21.039200",
        "phone": "+48 22 762 70 70",
        "email": "kontakt@praga-miejska-jazda.test",
        "website": "https://praga-miejska-jazda.test",
        "image_url": "https://images.unsplash.com/photo-1503736334956-4c8f8e92946d",
        "opening_hours": "Pon.-Pt. 9:00-19:00, Sob. 9:00-14:00",
        "rating": "4.48",
        "review_count": 59,
        "pass_rate": 69,
        "registry_authority": "Prezydent m.st. Warszawy",
        "is_registry_verified": True,
        "is_active": True,
        "plate_prefix": "WPR",
        "offers": [
            offer("B", "Kurs B Praga", 3490),
            offer("B+E", "Kurs B+E", 2490, theory_hours=0, practice_hours=15),
            offer("AM", "Kurs AM", 1550, theory_hours=10, practice_hours=10),
            offer("A1", "Kurs A1", 2890, practice_hours=20),
        ],
        "instructors": [
            instructor("Patrycja Praga", "4.52", 6, ["B"]),
            instructor("Rafał Miejski", "4.47", 8, ["B", "B+E"]),
            instructor("Daria Skuter", "4.44", 5, ["AM", "A1"]),
            instructor("Michał Parkowanie", "4.50", 7, ["B"]),
        ],
        "fleet": [
            fleet("B", "Hyundai", "i20", 2024, 6),
            fleet("B", "Toyota", "Yaris", 2023, 2, transmission=VehicleTransmission.AUTOMATIC),
            fleet("B+E", "Skoda", "Fabia z przyczepą", 2022, 1),
            fleet("AM", "Romet", "ZK 50", 2021, 1),
            fleet("A1", "Suzuki", "GSX-S125", 2022, 1),
        ],
    },
    {
        "key": "warszawa-tram-auto",
        "name": "Tram & Auto Warszawa",
        "description": (
            "Specjalistyczny ośrodek dla kategorii tramwajowej oraz miejskich "
            "kursów B. Pomaga testować niszowe kategorie w wyszukiwarce."
        ),
        "city": "Warszawa",
        "street": "ul. Torowa 4",
        "postal_code": "01-217",
        "latitude": "52.229300",
        "longitude": "20.958600",
        "phone": "+48 22 500 80 80",
        "email": "kontakt@tram-auto-warszawa.test",
        "website": "https://tram-auto-warszawa.test",
        "image_url": "https://images.unsplash.com/photo-1556122071-e404eaedb77f",
        "opening_hours": "Pon.-Pt. 7:00-17:00",
        "rating": "4.74",
        "review_count": 91,
        "pass_rate": 81,
        "registry_authority": "Prezydent m.st. Warszawy",
        "is_registry_verified": True,
        "is_active": True,
        "plate_prefix": "WT",
        "offers": [
            offer("B", "Kurs B miejski", 3890),
            offer("TRAM", "Kurs motorniczy TRAM", 5490, practice_hours=30),
            offer("AM", "Kurs AM", 1690, theory_hours=10, practice_hours=10),
            offer("B+E", "Kurs B+E", 2690, theory_hours=0, practice_hours=15),
        ],
        "instructors": [
            instructor("Iwona Tramwaj", "4.83", 14, ["TRAM"]),
            instructor("Mariusz Pętla", "4.77", 12, ["TRAM"]),
            instructor("Kamil Auto", "4.70", 7, ["B", "B+E"]),
            instructor("Eliza Miasto", "4.72", 8, ["B", "AM"]),
        ],
        "fleet": [
            fleet("B", "Opel", "Corsa", 2024, 5),
            fleet("B", "Toyota", "Yaris", 2024, 2, transmission=VehicleTransmission.AUTOMATIC),
            fleet("TRAM", "Pesa", "Swing", 2019, 2),
            fleet("TRAM", "Hyundai Rotem", "Warsolino", 2021, 1),
            fleet("AM", "Junak", "905", 2022, 1),
            fleet("B+E", "Ford", "Focus z przyczepą", 2022, 1),
        ],
    },
    {
        "key": "archiwalny-osk-warszawa",
        "name": "Archiwalny OSK Warszawa",
        "description": "Nieaktywny ośrodek do testowania ukrywania wyników w API.",
        "city": "Warszawa",
        "street": "ul. Zamknięta 1",
        "postal_code": "00-999",
        "latitude": "52.247000",
        "longitude": "21.005000",
        "phone": "+48 22 999 99 99",
        "email": "archiwum@osk-warszawa.test",
        "website": "",
        "image_url": "",
        "opening_hours": "Zamknięte",
        "rating": "3.00",
        "review_count": 2,
        "pass_rate": 20,
        "registry_authority": "Prezydent m.st. Warszawy",
        "is_registry_verified": False,
        "is_active": False,
        "plate_prefix": "WA",
        "offers": [
            offer("B", "Archiwalny kurs B", 2999),
        ],
        "instructors": [
            instructor("Nieaktywny Instruktor", "3.00", 1, ["B"]),
        ],
        "fleet": [
            fleet("B", "Old", "Car", 2001, 1),
        ],
    },
]


def get_seed_registry_number(school_key: str) -> str:
    return f"{SEED_REGISTRY_PREFIX}-{school_key.upper()}"


def get_current_seed_registry_numbers() -> set[str]:
    return {get_seed_registry_number(school_data["key"]) for school_data in SCHOOLS}


def delete_deprecated_seed_schools() -> int:
    deleted, _ = (
        DrivingSchool.objects.filter(registry_number__startswith=SEED_REGISTRY_PREFIX)
        .exclude(registry_number__in=get_current_seed_registry_numbers())
        .delete()
    )
    return deleted


class Command(BaseCommand):
    help = "Seed a Warsaw-only driving school dataset for public search testing."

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
        else:
            deleted = delete_deprecated_seed_schools()
            if deleted:
                self.stdout.write(f"Deleted {deleted} deprecated seeded records.")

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
            offer_data["category"]
            for school_data in SCHOOLS
            for offer_data in school_data["offers"]
            if offer_data["category"] not in categories
        }
    )
    missing_codes.extend(
        sorted(
            {
                fleet_data["category"]
                for school_data in SCHOOLS
                for fleet_data in school_data["fleet"]
                if fleet_data["category"] not in categories
            }
        )
    )
    if missing_codes:
        raise CommandError(
            "Missing license categories: "
            f"{', '.join(sorted(set(missing_codes)))}. Run migrations before seeding offers."
        )
    return categories


def upsert_school(school_data: dict[str, Any], *, now):
    registry_number = get_seed_registry_number(school_data["key"])
    school, _ = DrivingSchool.objects.update_or_create(
        registry_number=registry_number,
        defaults={
            "name": school_data["name"],
            "slug": school_data["key"],
            "description": school_data["description"],
            "city": school_data["city"],
            "street": school_data["street"],
            "postal_code": school_data["postal_code"],
            "latitude": school_data["latitude"],
            "longitude": school_data["longitude"],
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
        offer_object, _ = SchoolCourseOffer.objects.update_or_create(
            school=school,
            category=category,
            defaults={
                "name": offer_data["name"],
                "base_price": offer_data["base_price"],
                "theory_hours": offer_data["theory_hours"],
                "practice_hours": offer_data["practice_hours"],
                "installments_available": offer_data.get("installments_available", True),
                "is_active": offer_data.get("is_active", True),
                "accepts_enrollments": offer_data.get("accepts_enrollments", True),
            },
        )
        offers_count += 1
        upsert_extras(offer_object, category.code)

    upsert_instructors(school, school_data["instructors"])
    upsert_vehicles(school, school_data["fleet"], categories, school_data["plate_prefix"])
    upsert_reviews(school, school_data, categories)
    upsert_practical_exam_attempts(school, school_data)
    create_inactive_offer_variant(school, categories)
    create_inactive_instructor_variant(school)
    return offers_count


def upsert_extras(offer_object: SchoolCourseOffer, category_code: str) -> None:
    for extra_data in extras_for_category(category_code):
        SchoolCourseExtra.objects.update_or_create(
            course_offer=offer_object,
            name=extra_data["name"],
            defaults={
                "description": extra_data["description"],
                "price": extra_data["price"],
                "is_active": True,
            },
        )
    SchoolCourseExtra.objects.update_or_create(
        course_offer=offer_object,
        name="Archiwalny dodatek testowy",
        defaults={
            "description": "Nieaktywny dodatek do sprawdzenia filtrowania w API.",
            "price": 1,
            "is_active": False,
        },
    )


def extras_for_category(category_code: str) -> list[dict[str, Any]]:
    if category_code in {"AM", "A1", "A2", "A"}:
        return [*COMMON_EXTRAS, *MOTORCYCLE_EXTRAS]
    if category_code in {"C1", "C1+E", "C", "C+E", "D1", "D1+E", "D", "D+E"}:
        return [*COMMON_EXTRAS, *PROFESSIONAL_EXTRAS]
    if category_code == "TRAM":
        return [*COMMON_EXTRAS, *TRAM_EXTRAS]
    return [*COMMON_EXTRAS, *CAR_EXTRAS]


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
    fleet_specs: list[dict[str, Any]],
    categories: dict[str, LicenseCategory],
    plate_prefix: str,
) -> None:
    vehicle_number = 1
    for fleet_data in fleet_specs:
        category = categories[fleet_data["category"]]
        for fleet_index in range(fleet_data["count"]):
            registration_number = f"{plate_prefix} {vehicle_number:04d}"
            SchoolVehicle.objects.update_or_create(
                school=school,
                registration_number=registration_number,
                defaults={
                    "license_category": category,
                    "brand": fleet_data["brand"],
                    "model": fleet_data["model"],
                    "year": fleet_data["year"] - (fleet_index % 4),
                    "transmission": fleet_data["transmission"],
                    "status": SchoolVehicleStatus.ACTIVE,
                    "inspection_valid_until": date(2027, 12, 31) - timedelta(days=fleet_index * 7),
                    "insurance_valid_until": date(2027, 11, 30) - timedelta(days=fleet_index * 5),
                    "service_notes": "Pojazd testowy z publicznego seedu Drively.",
                },
            )
            vehicle_number += 1


def upsert_reviews(
    school: DrivingSchool,
    school_data: dict[str, Any],
    categories: dict[str, LicenseCategory],
) -> None:
    offer_categories = [
        categories[offer_data["category"]] for offer_data in school_data["offers"]
    ]
    expected_public_reviews = []
    target_review_count = school_data["review_count"]

    for index in range(target_review_count):
        expected_public_reviews.append(
            build_review_seed_data(index, offer_categories, school_data["rating"])
        )

    for review_data in expected_public_reviews:
        SchoolReview.objects.update_or_create(
            school=school,
            author_name=review_data["author_name"],
            category=review_data["category"],
            date=review_data["date"],
            defaults={
                "rating": review_data["rating"],
                "comment": review_data["comment"],
                "status": SchoolReviewStatus.PUBLIC,
            },
        )

    SchoolReview.objects.update_or_create(
        school=school,
        author_name="Ukryta Opinia Testowa",
        category=offer_categories[0],
        date=date(2026, 1, 1),
        defaults={
            "rating": 1,
            "comment": "Ta opinia nie powinna być widoczna publicznie.",
            "status": SchoolReviewStatus.HIDDEN,
        },
    )


def build_review_seed_data(
    index: int,
    offer_categories: list[LicenseCategory],
    school_rating: str,
) -> dict[str, Any]:
    if index < len(REVIEW_TEMPLATES):
        template = REVIEW_TEMPLATES[index]
        return {
            **template,
            "category": offer_categories[index % len(offer_categories)],
        }

    author_number = index + 1
    rating = get_generated_review_rating(index, school_rating)
    return {
        "author_name": f"Kursant Drively {author_number:03d}",
        "category": offer_categories[index % len(offer_categories)],
        "rating": rating,
        "date": date(2026, 1, 29) - timedelta(days=index - len(REVIEW_TEMPLATES)),
        "comment": get_generated_review_comment(index, rating),
    }


def get_generated_review_rating(index: int, school_rating: str) -> int:
    rating_value = float(school_rating)
    if rating_value >= 4.8:
        pattern = (
            5,
            5,
            5,
            5,
            5,
            5,
            5,
            5,
            5,
            5,
            4,
            5,
            5,
            4,
            5,
            3,
            5,
            4,
            5,
            2,
            5,
            1,
        )
    elif rating_value >= 4.6:
        pattern = (5, 5, 5, 4, 5, 4, 5, 3, 5, 4, 2, 5, 4, 1)
    elif rating_value >= 4.3:
        pattern = (5, 4, 5, 4, 3, 5, 4, 2, 5, 4, 3, 1)
    else:
        pattern = (5, 4, 3, 4, 2, 5, 3, 4, 1, 3, 2, 4)
    return pattern[index % len(pattern)]


def get_generated_review_comment(index: int, rating: int) -> str:
    if index % 9 == 0:
        return ""
    if rating >= 4:
        return POSITIVE_REVIEW_COMMENTS[index % len(POSITIVE_REVIEW_COMMENTS)]
    if rating == 3:
        return NEUTRAL_REVIEW_COMMENTS[index % len(NEUTRAL_REVIEW_COMMENTS)]
    return NEGATIVE_REVIEW_COMMENTS[index % len(NEGATIVE_REVIEW_COMMENTS)]


def upsert_practical_exam_attempts(
    school: DrivingSchool,
    school_data: dict[str, Any],
) -> None:
    active_offers = list(
        school.course_offers.filter(
            is_active=True,
            accepts_enrollments=True,
            category__is_active=True,
        ).select_related("category")
    )
    if not active_offers:
        return

    finalized_attempts = 64 if school.is_active else 8
    scheduled_attempts = 10 if school.is_active else 1
    cancelled_attempts = 6 if school.is_active else 1
    target_pass_rate = int(school_data["pass_rate"])
    passed_attempts = round(finalized_attempts * target_pass_rate / 100)

    statuses = (
        [CourseExamStatus.PASSED] * passed_attempts
        + [CourseExamStatus.FAILED] * (finalized_attempts - passed_attempts)
        + [CourseExamStatus.SCHEDULED] * scheduled_attempts
        + [CourseExamStatus.CANCELLED] * cancelled_attempts
    )

    for index, status in enumerate(statuses, start=1):
        offer = active_offers[(index - 1) % len(active_offers)]
        user = upsert_seed_exam_user(school_data, index)
        enrollment, _ = CourseEnrollment.objects.update_or_create(
            user=user,
            school=school,
            category=offer.category.code,
            defaults={
                "course_offer": offer,
                "course_label": offer.display_name,
                "status": (
                    CourseEnrollmentStatus.INACTIVE
                    if status in {CourseExamStatus.PASSED, CourseExamStatus.FAILED}
                    else CourseEnrollmentStatus.ACTIVE
                ),
                "instructor_name": "Instruktor Drively",
                "instructor_phone": school.phone,
                "selected_extra_uuids": [],
                "total_price": offer.base_price,
                "started_at": date(2025, 1, 1) + timedelta(days=index % 180),
                "last_lesson_at": timezone.make_aware(
                    timezone.datetime(2026, 1, 1, 12, 0)
                )
                + timedelta(days=index),
                "next_lesson_at": None,
                "theory_done": 30,
                "theory_required": 30,
                "first_aid_done": 6,
                "first_aid_required": 6,
                "practice_done": 30,
                "practice_required": 30,
            },
        )
        scheduled_at = timezone.make_aware(
            timezone.datetime(2026, 1, 15, 9, 0)
        ) + timedelta(days=index * 3, hours=index % 5)
        if status == CourseExamStatus.SCHEDULED:
            scheduled_at = timezone.make_aware(
                timezone.datetime(2026, 9, 1, 9, 0)
            ) + timedelta(days=index, hours=index % 5)

        CourseExam.objects.update_or_create(
            enrollment=enrollment,
            school=school,
            kind=CourseExamKind.STATE,
            type=CourseExamType.PRACTICAL,
            scheduled_at=scheduled_at,
            defaults={
                "status": status,
                "theory_points": None,
                "practice_passed": (
                    True
                    if status == CourseExamStatus.PASSED
                    else False
                    if status == CourseExamStatus.FAILED
                    else None
                ),
                "result_note": get_practical_attempt_seed_note(index, status),
            },
        )


def upsert_seed_exam_user(school_data: dict[str, Any], index: int):
    email = f"seed-{school_data['key']}-word-{index:03d}@drively.test"
    user, created = User.objects.update_or_create(
        email=email,
        defaults={
            "first_name": f"Kursant {index:03d}",
            "last_name": school_data["city"],
            "is_active": True,
            "birth_date": date(1998, 1, 1) + timedelta(days=index),
        },
    )
    if created:
        user.set_unusable_password()
        user.save(update_fields=["password"])
    return user


def get_practical_attempt_seed_note(index: int, status: str) -> str:
    if status == CourseExamStatus.PASSED:
        return "Egzamin praktyczny WORD zaliczony w seedzie publicznym."
    if status == CourseExamStatus.FAILED:
        reason = (
            "plac manewrowy",
            "wymuszenie pierwszeństwa",
            "zgaśnięcie silnika na skrzyżowaniu",
            "nieprawidłowa obserwacja",
        )[index % 4]
        return f"Egzamin praktyczny WORD niezaliczony: {reason}."
    if status == CourseExamStatus.CANCELLED:
        return "Termin odwołany przed rozpoczęciem egzaminu."
    return "Zaplanowany termin egzaminu praktycznego WORD."


def create_inactive_offer_variant(
    school: DrivingSchool,
    categories: dict[str, LicenseCategory],
) -> None:
    if not school.is_active:
        return

    existing_inactive_offer = (
        school.course_offers.filter(
            is_active=False,
            name__startswith="Nieaktywna oferta kategorii ",
        )
        .select_related("category")
        .first()
    )
    if existing_inactive_offer is not None:
        inactive_category = existing_inactive_offer.category
    else:
        existing_category_codes = set(
            school.course_offers.values_list("category__code", flat=True)
        )
        inactive_category = next(
            (
                categories[category_code]
                for category_code in ("D+E", "TRAM", "T")
                if category_code in categories and category_code not in existing_category_codes
            ),
            None,
        )
        if inactive_category is None:
            return

    inactive_offer, _ = SchoolCourseOffer.objects.update_or_create(
        school=school,
        category=inactive_category,
        defaults={
            "name": f"Nieaktywna oferta kategorii {inactive_category.code}",
            "base_price": 9999,
            "theory_hours": 20,
            "practice_hours": 30,
            "installments_available": False,
            "is_active": False,
            "accepts_enrollments": False,
        },
    )
    SchoolCourseExtra.objects.update_or_create(
        course_offer=inactive_offer,
        name="Nieaktywny pakiet testowy",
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
