from datetime import timedelta

from apps.driver_zone.choices import (
    DriverZoneCourseStage,
    DriverZoneLearningCategory,
    DriverZoneMaterialDifficultyLevel,
    DriverZoneMaterialPriceType,
    DriverZoneMaterialType,
    DriverZonePostKind,
)


def build_course_start_material_posts(
    *,
    material_author,
    now,
):
    return [
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Nagrania z manewrów na placu dla kategorii B",
            "material_type": DriverZoneMaterialType.VIDEO,
            "learning_category": DriverZoneLearningCategory.MANEUVERING_AREA,
            "course_stage": DriverZoneCourseStage.FIRST_DRIVES,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 18,
            "learning_goal": (
                "Kursant rozumie kolejność przygotowania auta i zna punkty kontrolne najczęstszych manewrów na placu."
            ),
            "practice_tasks": (
                "Przed kolejną jazdą wypisz kolejność czynności przy łuku i ruszaniu pod górę, a potem poproś instruktora o krótką symulację egzaminacyjną."
            ),
            "recommended_after_problem": "Problemy z łukiem, ruszaniem pod górę albo przygotowaniem pojazdu.",
            "is_featured": True,
            "excerpt": (
                "Zestaw krótkich nagrań pokazujących przygotowanie auta, łuk, "
                "ruszanie pod górę i najczęstsze błędy kursantów."
            ),
            "content": (
                "Materiał demonstracyjny od instruktora zawiera opis sekwencji "
                "manewrów i wskazówki do samodzielnego powtarzania przed jazdą. "
                "W realnej wersji zgłoszenie trafia do moderacji przed publikacją."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/manewry-kat-b",
            "license_category": "B",
            "tags": ["manewry", "material-wideo", "egzamin-praktyczny"],
            "published_at": now - timedelta(days=2, hours=5),
            "rating_average": "4.80",
            "rating_count": 24,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Checklist przed pierwszą jazdą praktyczną",
            "material_type": DriverZoneMaterialType.CHECKLIST,
            "learning_category": DriverZoneLearningCategory.CITY_DRIVING,
            "course_stage": DriverZoneCourseStage.FIRST_DRIVES,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 12,
            "learning_goal": (
                "Kursant wie, co przygotować przed pierwszą jazdą i jakie pytania warto zadać instruktorowi."
            ),
            "practice_tasks": (
                "Zaznacz elementy, które masz już gotowe, i dopisz dwie obawy do omówienia z instruktorem przed startem jazdy."
            ),
            "recommended_after_problem": "Stres przed pierwszym spotkaniem z instruktorem albo brak jasnej listy przygotowań.",
            "excerpt": (
                "Lista rzeczy do sprawdzenia przed pierwszym spotkaniem z instruktorem: "
                "dokumenty, strój, pytania i podstawowe nastawienie."
            ),
            "content": (
                "Pierwsza jazda idzie spokojniej, kiedy nie zaczyna się od szukania "
                "rzeczy. Weź dokument tożsamości, wygodne buty na płaskiej podeszwie i "
                "okulary, jeśli ich używasz. Godzinę i miejsce zbiórki potwierdź z "
                "instruktorem dzień wcześniej, bo pierwsze spotkanie rzadko wypada pod "
                "samą siedzibą szkoły."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/pierwsza-jazda-checklista",
            "license_category": "B",
            "tags": ["pierwsza-jazda", "checklista", "formalnosci"],
            "published_at": now - timedelta(days=3, hours=1),
            "rating_average": "4.60",
            "rating_count": 18,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Checklista formalna przed startem kursu",
            "is_featured": True,
            "material_type": DriverZoneMaterialType.CHECKLIST,
            "learning_category": DriverZoneLearningCategory.THEORY,
            "course_stage": DriverZoneCourseStage.BEFORE_COURSE,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 15,
            "learning_goal": (
                "Kandydat wie, jakie formalności sprawdzić przed pierwszym kontaktem ze szkołą jazdy."
            ),
            "practice_tasks": (
                "Przygotuj badanie, zdjęcie, numer PKK, dane kontaktowe i listę pytań do biura szkoły."
            ),
            "recommended_after_problem": "Brak jasności, co przygotować przed zapisem do szkoły jazdy.",
            "excerpt": (
                "Lista startowa: badanie, zdjęcie, PKK, wybór kategorii, pytania do "
                "szkoły i dokumenty potrzebne przed rozpoczęciem kursu."
            ),
            "content": (
                "Materiał uzupełnia formalny przewodnik o krótką listę rzeczy do "
                "sprawdzenia przed kursem. W demo pozwala przetestować stronę "
                "Formalności i filtrowanie checklist po tagu formalności."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/checklista-start-kursu",
            "license_category": "B",
            "tags": ["formalnosci", "pkk", "checklista"],
            "published_at": now - timedelta(days=2, hours=6),
            "rating_average": "4.60",
            "rating_count": 16,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Kalkulator kosztów prawa jazdy - jak planować budżet",
            "is_featured": True,
            "material_type": DriverZoneMaterialType.ARTICLE,
            "learning_category": DriverZoneLearningCategory.THEORY,
            "course_stage": DriverZoneCourseStage.BEFORE_COURSE,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 14,
            "learning_goal": (
                "Kandydat potrafi zebrać podstawowe koszty kursu, egzaminów, dokumentów i rezerwy na jazdy dodatkowe."
            ),
            "practice_tasks": (
                "Wpisz własne kwoty w narzędziu kosztów i dodaj rezerwę na minimum jedną jazdę dodatkową przed egzaminem."
            ),
            "recommended_after_problem": "Brak jasnego budżetu przed wyborem szkoły jazdy albo zaskoczenie kosztami egzaminów.",
            "excerpt": (
                "Krótki materiał do kalkulatora kosztów: kurs, badania, zdjęcie, "
                "egzaminy, dokument i rezerwa na jazdy dodatkowe."
            ),
            "content": (
                "Materiał pokazuje, jak korzystać z narzędzi budżetowych w Strefie "
                "kierowcy. Nie narzuca jednej ceny, tylko pomaga użytkownikowi "
                "porównać składniki kosztu i przygotować bardziej realistyczny plan."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/koszty-prawa-jazdy",
            "license_category": "B",
            "tags": ["narzedzia", "koszty-kursu", "formalnosci"],
            "published_at": now - timedelta(days=4, hours=2),
            "rating_average": "4.70",
            "rating_count": 19,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Podstawy jazdy motocyklem przed placem manewrowym",
            "material_type": DriverZoneMaterialType.VIDEO,
            "learning_category": DriverZoneLearningCategory.MANEUVERING_AREA,
            "course_stage": DriverZoneCourseStage.FIRST_DRIVES,
            "price_type": DriverZoneMaterialPriceType.PAID,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
            "estimated_learning_minutes": 45,
            "learning_goal": (
                "Kandydat na kategorię A rozumie podstawową pracę sprzęgłem, gazem i wzrokiem przed ćwiczeniami placowymi."
            ),
            "practice_tasks": (
                "Przed jazdą przypomnij sobie trzy zasady pracy wzrokiem i omów z instruktorem najczęstsze błędy przy wolnych manewrach."
            ),
            "recommended_after_problem": "Trudności z równowagą, sprzęgłem albo płynną jazdą w wolnych manewrach motocyklowych.",
            "price_amount": "49.00",
            "purchase_url": "https://example.com/materialy/podstawy-motocykla/kup",
            "excerpt": (
                "Materiał dla kandydatów na kategorie motocyklowe: pozycja, wzrok, "
                "sprzęgło i spokojna praca gazem."
            ),
            "content": (
                "Na motocyklu sylwetka prowadzi maszynę wcześniej niż ręce. Patrz "
                "tam, gdzie chcesz dojechać, a nie na przednie koło, trzymaj łokcie "
                "luźno i wypuszczaj sprzęgło wolniej, niż podpowiada odruch z "
                "samochodu. Gaz dodawaj płynnie, bo szarpnięcie na małej prędkości "
                "kosztuje równowagę."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/podstawy-motocykla",
            "license_category": "A",
            "tags": ["motocykle", "manewry", "bezpieczenstwo"],
            "published_at": now - timedelta(days=11, hours=4),
        },
    ]
