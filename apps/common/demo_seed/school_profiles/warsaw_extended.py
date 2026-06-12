from __future__ import annotations

from typing import Any

from apps.schools.models import VehicleTransmission

from ..course_offers import offer
from ..instructors import instructor
from ..vehicles import fleet

WARSAW_EXTENDED_SCHOOLS: list[dict[str, Any]] = [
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
]
