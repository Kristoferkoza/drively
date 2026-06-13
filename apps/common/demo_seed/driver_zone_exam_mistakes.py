from apps.driver_zone.models import DriverZoneExamMistake


DEMO_DRIVER_ZONE_EXAM_MISTAKES = [
    {
        "slug": "wymuszenie-pierwszenstwa",
        "title": "Wymuszenie pierwszeństwa",
        "description": (
            "Zbyt szybka decyzja na skrzyżowaniu, rondzie albo wyjeździe "
            "z drogi podporządkowanej."
        ),
        "recommended_action": (
            "Przećwicz obserwację znaków, ocenę prędkości innych pojazdów "
            "i moment bezpiecznego wjazdu na skrzyżowanie."
        ),
        "material_search_tag": "bledy-egzaminacyjne",
        "license_category": "B",
        "severity": "HIGH",
        "order": 10,
    },
    {
        "slug": "zbyt-pozna-obserwacja",
        "title": "Zbyt późna obserwacja",
        "description": (
            "Sprawdzenie lusterek lub martwego pola dopiero w trakcie manewru "
            "zamiast przed jego rozpoczęciem."
        ),
        "recommended_action": (
            "Ustal stały rytm obserwacji: lusterko, kierunkowskaz, "
            "martwe pole i dopiero zmiana toru jazdy."
        ),
        "material_search_tag": "egzamin-praktyczny",
        "license_category": "B",
        "severity": "HIGH",
        "order": 20,
    },
    {
        "slug": "niepewnosc-na-rondach",
        "title": "Niepewność na rondach",
        "description": (
            "Problem z wyborem pasa, kierunkowskazem albo oceną pierwszeństwa "
            "na rondach wielopasowych."
        ),
        "recommended_action": (
            "Połącz analizę oznakowania z wcześniejszym wyborem pasa i krótką "
            "jazdą kontrolną po rondach w mieście egzaminacyjnym."
        ),
        "material_search_tag": "ronda",
        "license_category": "B",
        "severity": "MEDIUM",
        "order": 30,
    },
    {
        "slug": "parkowanie-bez-planu",
        "title": "Parkowanie bez planu",
        "description": (
            "Rozpoczynanie manewru bez punktów odniesienia i bez kontroli "
            "toru jazdy po każdej korekcie."
        ),
        "recommended_action": (
            "Rozbij manewr na punkty obserwacyjne, zatrzymania kontrolne "
            "i spokojne korekty kierownicą."
        ),
        "material_search_tag": "parkowanie",
        "license_category": "B",
        "severity": "MEDIUM",
        "order": 40,
    },
    {
        "slug": "stres-po-popelnionym-bledzie",
        "title": "Stres po pierwszym błędzie",
        "description": (
            "Utrata koncentracji po drobnej pomyłce, nawet jeśli egzamin "
            "nadal trwa i można jechać poprawnie."
        ),
        "recommended_action": (
            "Przećwicz scenariusz odzyskania koncentracji: oddech, "
            "powrót do obserwacji i wykonanie następnego polecenia egzaminatora."
        ),
        "material_search_tag": "stres-egzaminacyjny",
        "license_category": "B",
        "severity": "MEDIUM",
        "order": 50,
    },
]


def create_demo_driver_zone_exam_mistakes():
    for item in DEMO_DRIVER_ZONE_EXAM_MISTAKES:
        DriverZoneExamMistake.objects.update_or_create(
            slug=item["slug"],
            defaults=item,
        )
