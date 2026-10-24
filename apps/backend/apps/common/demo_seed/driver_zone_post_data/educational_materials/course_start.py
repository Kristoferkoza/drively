from datetime import timedelta

from apps.driver_zone.choices import (
    DriverZoneCourseStage,
    DriverZoneLearningCategory,
    DriverZoneMaterialDifficultyLevel,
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
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 18,
            "learning_goal": (
                "Przygotujesz auto w stałej kolejności i rozpoznasz punkty kontrolne najczęstszych manewrów na placu."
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
                "Przed manewrem ustaw fotel, lusterka i zagłówek zawsze w tej samej "
                "kolejności, bo egzaminator ocenia też przygotowanie. Na łuku patrz w "
                "lusterko przy każdej zmianie kierunku, a przy ruszaniu pod górę najpierw "
                "złap punkt współpracy sprzęgła, dopiero potem zwolnij hamulec postojowy."
            ),
            "author": material_author,
            "author_name": material_author.get_full_name(),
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
            "title": "Checklista przed pierwszą jazdą praktyczną",
            "material_type": DriverZoneMaterialType.CHECKLIST,
            "learning_category": DriverZoneLearningCategory.CITY_DRIVING,
            "course_stage": DriverZoneCourseStage.FIRST_DRIVES,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 12,
            "learning_goal": (
                "Przygotujesz wszystko przed pierwszą jazdą i przyjdziesz z pytaniami do instruktora."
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
            "author_name": material_author.get_full_name(),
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
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 15,
            "learning_goal": (
                "Przed pierwszym kontaktem ze szkołą jazdy będziesz wiedzieć, jakie formalności sprawdzić."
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
                "Zanim zapiszesz się do szkoły, zrób badanie lekarskie i zdjęcie, a potem "
                "złóż w urzędzie wniosek o profil kandydata na kierowcę. Numer PKK podasz "
                "szkole przy zapisie. Zapytaj biuro o liczbę godzin w cenie kursu, cenę "
                "jazdy dodatkowej i miejsce zajęć na placu."
            ),
            "author": material_author,
            "author_name": material_author.get_full_name(),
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
            "title": "Kalkulator kosztów prawa jazdy: jak planować budżet",
            "is_featured": True,
            "material_type": DriverZoneMaterialType.ARTICLE,
            "learning_category": DriverZoneLearningCategory.THEORY,
            "course_stage": DriverZoneCourseStage.BEFORE_COURSE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 14,
            "learning_goal": (
                "Zbierzesz koszty kursu, egzaminów i dokumentu w jednym budżecie, z rezerwą na jazdy dodatkowe."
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
                "Do ceny kursu dolicz badanie lekarskie, zdjęcie, opłaty za egzamin "
                "teoretyczny i praktyczny oraz opłatę za wydanie dokumentu. Zostaw "
                "rezerwę na jazdy dodatkowe i ewentualną poprawkę egzaminu, bo to one "
                "najczęściej przesuwają budżet."
            ),
            "author": material_author,
            "author_name": material_author.get_full_name(),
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
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
            "estimated_learning_minutes": 45,
            "learning_goal": (
                "Przed ćwiczeniami na placu opanujesz podstawy pracy sprzęgłem, gazem i wzrokiem na motocyklu."
            ),
            "practice_tasks": (
                "Przed jazdą przypomnij sobie trzy zasady pracy wzrokiem i omów z instruktorem najczęstsze błędy przy wolnych manewrach."
            ),
            "recommended_after_problem": "Trudności z równowagą, sprzęgłem albo płynną jazdą w wolnych manewrach motocyklowych.",
            "excerpt": (
                "Materiał dla kandydatów na kategorie motocyklowe: pozycja, wzrok, "
                "sprzęgło i płynna praca gazem."
            ),
            "content": (
                "Na motocyklu sylwetka prowadzi maszynę wcześniej niż ręce. Patrz "
                "tam, gdzie chcesz dojechać, a nie na przednie koło, trzymaj łokcie "
                "luźno i wypuszczaj sprzęgło wolniej, niż podpowiada odruch z "
                "samochodu. Gaz dodawaj płynnie, bo szarpnięcie na małej prędkości "
                "kosztuje równowagę."
            ),
            "author": material_author,
            "author_name": material_author.get_full_name(),
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/podstawy-motocykla",
            "license_category": "A",
            "tags": ["motocykle", "manewry", "bezpieczenstwo"],
            "published_at": now - timedelta(days=11, hours=4),
        },
    ]
