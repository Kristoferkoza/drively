from datetime import timedelta

from apps.driver_zone.choices import (
    DriverZoneAuthorVerificationStatus,
    DriverZoneCommercialLabel,
    DriverZoneContentFreshnessStatus,
    DriverZoneCourseStage,
    DriverZoneLearningCategory,
    DriverZoneMaterialDifficultyLevel,
    DriverZoneMaterialPriceType,
    DriverZoneMaterialType,
    DriverZonePostKind,
)


def build_after_exam_material_posts(
    *,
    material_author,
    now,
):
    return [
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Jak zostać kierowcą zawodowym po kategorii B",
            "is_featured": True,
            "material_type": DriverZoneMaterialType.ARTICLE,
            "learning_category": DriverZoneLearningCategory.CITY_DRIVING,
            "course_stage": DriverZoneCourseStage.AFTER_PASSED_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 24,
            "learning_goal": (
                "Użytkownik rozumie różnicę między prostymi ofertami po kat. B a ścieżką do kategorii C, C+E lub D."
            ),
            "practice_tasks": (
                "Porównaj trzy oferty pracy i wypisz wymagania, których jeszcze nie spełniasz: kategoria, doświadczenie, badania albo dokumenty."
            ),
            "recommended_after_problem": "Użytkownik zdał egzamin i chce wejść w pracę za kierownicą, ale nie wie od czego zacząć.",
            "excerpt": (
                "Przewodnik po pierwszych decyzjach zawodowych: dostawy, kurierka, "
                "transport ciężki, przewóz osób i kwalifikacje dodatkowe."
            ),
            "content": (
                "Materiał pokazuje możliwe ścieżki po zdobyciu prawa jazdy. "
                "Porównuje szybki start na kat. B z dalszym rozwojem przez kategorie "
                "C, C+E i D oraz wskazuje dokumenty, które pojawiają się w ofertach pracy."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/jak-zostac-kierowca-zawodowym",
            "license_category": "B",
            "tags": ["kariera", "praca-kierowcy", "pierwsza-praca"],
            "published_at": now - timedelta(days=10, hours=1),
            "rating_average": "4.20",
            "rating_count": 14,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Kod 95, karta kierowcy i kwalifikacje zawodowe",
            "material_type": DriverZoneMaterialType.ARTICLE,
            "learning_category": DriverZoneLearningCategory.THEORY,
            "course_stage": DriverZoneCourseStage.AFTER_PASSED_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
            "estimated_learning_minutes": 32,
            "learning_goal": (
                "Użytkownik zna podstawowe pojęcia związane z kwalifikacjami zawodowymi i wie, o co pytać szkołę lub pracodawcę."
            ),
            "practice_tasks": (
                "Zapisz trzy dokumenty, które pojawiają się w interesujących Cię ofertach, i sprawdź, czy dotyczą kategorii C, C+E lub D."
            ),
            "recommended_after_problem": "Kandydat widzi wymagania typu kod 95 albo karta kierowcy i nie wie, co oznaczają w praktyce.",
            "excerpt": (
                "Słownik kwalifikacji zawodowych: kod 95, karta kierowcy, "
                "badania, kwalifikacja wstępna i szkolenie okresowe."
            ),
            "content": (
                "Materiał zbiera najważniejsze pojęcia potrzebne przy planowaniu "
                "pracy zawodowej w transporcie. Nie zastępuje porady formalnej, "
                "ale pomaga zadać właściwe pytania przed wyborem kursu lub oferty pracy."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/kwalifikacje-zawodowe-kierowcy",
            "license_category": "C",
            "tags": ["kariera", "kwalifikacje", "kod-95", "karta-kierowcy"],
            "published_at": now - timedelta(days=12, hours=2),
            "rating_average": "4.10",
            "rating_count": 11,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Pierwsza praca jako kierowca - dokumenty i rozmowa",
            "material_type": DriverZoneMaterialType.CHECKLIST,
            "learning_category": DriverZoneLearningCategory.CITY_DRIVING,
            "course_stage": DriverZoneCourseStage.AFTER_PASSED_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 20,
            "learning_goal": (
                "Użytkownik wie, jak przygotować dokumenty, pytania do rekrutera i listę warunków do sprawdzenia w pierwszej pracy."
            ),
            "practice_tasks": (
                "Przed rozmową wypisz pytania o typ umowy, system pracy, wdrożenie, rozliczanie tras, auto służbowe i wymagane dokumenty."
            ),
            "recommended_after_problem": "Pierwsza aplikacja do pracy kierowcy, brak doświadczenia albo niepewność jak czytać ofertę.",
            "excerpt": (
                "Checklista pierwszej aplikacji: dokumenty, pytania do firmy, "
                "typ umowy, system pracy i elementy, na które warto uważać."
            ),
            "content": (
                "Materiał wspiera osoby, które po kursie chcą wejść w pierwszą pracę "
                "za kierownicą. Pomaga przygotować rozmowę, porównać oferty i zwrócić "
                "uwagę na warunki, które często decydują o jakości pracy."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/pierwsza-praca-kierowcy",
            "license_category": "B",
            "tags": ["kariera", "pierwsza-praca", "aplikowanie"],
            "published_at": now - timedelta(days=13, hours=2),
            "rating_average": "4.00",
            "rating_count": 7,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Po zdanym egzaminie - checklista dokumentu i pierwszej jazdy",
            "is_featured": True,
            "material_type": DriverZoneMaterialType.CHECKLIST,
            "learning_category": DriverZoneLearningCategory.CITY_DRIVING,
            "course_stage": DriverZoneCourseStage.AFTER_PASSED_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 16,
            "learning_goal": (
                "Świeży kierowca wie, co sprawdzić między wynikiem pozytywnym a pierwszą samodzielną jazdą."
            ),
            "practice_tasks": (
                "Sprawdź status dokumentu, opłatę, odbiór prawa jazdy, ubezpieczenie auta i zaplanuj pierwszą trasę bez pośpiechu."
            ),
            "recommended_after_problem": "Użytkownik zdał egzamin i nie wie, kiedy może bezpiecznie zacząć samodzielną jazdę.",
            "excerpt": (
                "Checklista po wyniku pozytywnym: dokument, opłata, status sprawy, "
                "auto, OC i spokojny plan pierwszej jazdy."
            ),
            "content": (
                "Materiał pokazuje zakres widoku Po zdaniu. Łączy formalności z "
                "pierwszymi decyzjami praktycznymi, ale nadal odsyła do źródeł i "
                "przypomina, żeby nie traktować wyniku egzaminu jako końca nauki."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/po-zdanym-egzaminie-checklista",
            "license_category": "B",
            "tags": ["po-zdaniu", "po-egzaminie", "checklista", "formalnosci"],
            "published_at": now - timedelta(days=3, hours=7),
            "rating_average": "4.90",
            "rating_count": 28,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Pierwszy samochód świeżego kierowcy - koszty i kontrola",
            "material_type": DriverZoneMaterialType.ARTICLE,
            "learning_category": DriverZoneLearningCategory.THEORY,
            "course_stage": DriverZoneCourseStage.AFTER_PASSED_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 25,
            "learning_goal": (
                "Świeży kierowca potrafi porównać pierwszy samochód przez koszty, bezpieczeństwo i formalności, a nie tylko cenę zakupu."
            ),
            "practice_tasks": (
                "Przygotuj tabelę kosztów: zakup, OC, przegląd, podstawowy serwis, opony, paliwo i rezerwa na pierwsze naprawy."
            ),
            "recommended_after_problem": "Planowanie pierwszego auta bez kontroli kosztów utrzymania i historii pojazdu.",
            "excerpt": (
                "Poradnik zakupowy dla świeżego kierowcy: budżet, OC, historia auta, "
                "przegląd, stan opon i realne koszty pierwszych miesięcy."
            ),
            "content": (
                "Materiał wspiera etap po kursie i pokazuje, że Strefa kierowcy może "
                "pomagać także po odebraniu dokumentu. Skupia się na decyzjach, które "
                "mają wpływ na bezpieczeństwo i koszty, nie na promowaniu konkretnych aut."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/pierwszy-samochod-swiezy-kierowca",
            "license_category": "B",
            "tags": ["pierwszy-samochod", "po-zdaniu", "oc", "ubezpieczenie"],
            "published_at": now - timedelta(days=6, hours=1),
            "rating_average": "4.40",
            "rating_count": 12,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Podstawy eksploatacji auta po kursie",
            "material_type": DriverZoneMaterialType.CHECKLIST,
            "learning_category": DriverZoneLearningCategory.CITY_DRIVING,
            "course_stage": DriverZoneCourseStage.AFTER_PASSED_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 20,
            "learning_goal": (
                "Świeży kierowca zna podstawowe kontrole auta i wie, kiedy nie odkładać wizyty w serwisie."
            ),
            "practice_tasks": (
                "Sprawdź ciśnienie w oponach, poziom płynu do spryskiwaczy, światła, termin przeglądu i podstawowe kontrolki w instrukcji auta."
            ),
            "recommended_after_problem": "Pierwsze auto w domu i brak nawyku regularnego sprawdzania podstawowych elementów.",
            "excerpt": (
                "Checklista eksploatacji: opony, płyny, światła, akumulator, kontrolki, "
                "przegląd i rzeczy, które warto mieć w bagażniku."
            ),
            "content": (
                "Materiał nie zastępuje instrukcji pojazdu ani serwisu, ale pomaga "
                "zbudować podstawowy rytuał kontroli auta po kursie."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/podstawy-eksploatacji-auta",
            "license_category": "B",
            "tags": ["eksploatacja", "po-zdaniu", "przeglad", "checklista"],
            "published_at": now - timedelta(days=7, hours=3),
            "rating_average": "4.30",
            "rating_count": 10,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Bezpieczna jazda po kursie: pierwsze trasy bez instruktora",
            "material_type": DriverZoneMaterialType.EXERCISES,
            "learning_category": DriverZoneLearningCategory.CITY_DRIVING,
            "course_stage": DriverZoneCourseStage.AFTER_PASSED_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 22,
            "learning_goal": (
                "Świeży kierowca planuje pierwsze trasy tak, żeby stopniowo zwiększać trudność zamiast od razu testować wszystkie sytuacje."
            ),
            "practice_tasks": (
                "Zaplanuj trzy trasy: krótka znana okolica, spokojna trasa poza miastem i jazda po zmroku z doświadczonym pasażerem."
            ),
            "recommended_after_problem": "Stres przed pierwszymi jazdami bez instruktora albo zbyt ambitne planowanie tras po kursie.",
            "excerpt": (
                "Plan pierwszych samodzielnych tras: noc, deszcz, autostrada, pasażerowie, "
                "przerwy i spokojne zwiększanie trudności."
            ),
            "content": (
                "Materiał przenosi akcent z samego zdania egzaminu na bezpieczne "
                "budowanie doświadczenia po kursie. Zachęca do planowania tras i "
                "unikania presji pasażerów w pierwszych tygodniach jazdy."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/bezpieczna-jazda-po-kursie",
            "license_category": "B",
            "tags": ["bezpieczna-jazda", "po-zdaniu", "bezpieczenstwo"],
            "published_at": now - timedelta(days=8, hours=4),
            "rating_average": "4.50",
            "rating_count": 15,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Słownik świeżego kierowcy: OC, AC, SKP i CEPiK",
            "material_type": DriverZoneMaterialType.ARTICLE,
            "learning_category": DriverZoneLearningCategory.THEORY,
            "course_stage": DriverZoneCourseStage.AFTER_PASSED_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 18,
            "learning_goal": (
                "Świeży kierowca rozumie podstawowe pojęcia związane z autem, ubezpieczeniem i badaniem technicznym."
            ),
            "practice_tasks": (
                "Wybierz pięć pojęć ze słownika i sprawdź, gdzie pojawiają się w dokumentach Twojego auta lub ofercie ubezpieczenia."
            ),
            "recommended_after_problem": "Pierwszy samochód i niepewność, czym różni się OC, AC, assistance, SKP albo CEPiK.",
            "excerpt": (
                "Krótki słownik po kursie: OC, AC, assistance, przegląd, SKP, "
                "dowód rejestracyjny, CEPiK, szkoda, mandat i punkty."
            ),
            "content": (
                "Materiał uzupełnia statyczny słownik w widoku Po zdaniu i pokazuje, "
                "że definicje mogą być także normalnymi materiałami edukacyjnymi z "
                "autorem, oceną i możliwością zapisania na później."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/slownik-swiezy-kierowca",
            "license_category": "B",
            "tags": ["slownik", "po-zdaniu", "oc", "ubezpieczenie"],
            "published_at": now - timedelta(days=9, hours=5),
            "rating_average": "4.20",
            "rating_count": 9,
        },
    ]
