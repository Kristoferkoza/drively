from datetime import timedelta

from apps.driver_zone.choices import (
    DriverZoneCourseStage,
    DriverZoneLearningCategory,
    DriverZoneMaterialDifficultyLevel,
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
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 24,
            "learning_goal": (
                "Zobaczysz różnicę między prostymi ofertami pracy po kat. B a ścieżką do kategorii C, C+E lub D."
            ),
            "practice_tasks": (
                "Porównaj trzy oferty pracy i wypisz wymagania, których jeszcze nie spełniasz: kategoria, doświadczenie, badania albo dokumenty."
            ),
            "recommended_after_problem": "Pierwsze kroki w pracy za kierownicą zaraz po zdanym egzaminie.",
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
            "author_name": material_author.get_full_name(),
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
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
            "estimated_learning_minutes": 32,
            "learning_goal": (
                "Poznasz podstawowe pojęcia kwalifikacji zawodowych i będziesz wiedzieć, o co pytać szkołę albo pracodawcę."
            ),
            "practice_tasks": (
                "Zapisz trzy dokumenty, które pojawiają się w interesujących Cię ofertach, i sprawdź, czy dotyczą kategorii C, C+E lub D."
            ),
            "recommended_after_problem": "Wymagania typu kod 95 albo karta kierowcy w ofertach pracy, które trudno przełożyć na praktykę.",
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
            "author_name": material_author.get_full_name(),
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
            "title": "Pierwsza praca jako kierowca: dokumenty i rozmowa",
            "material_type": DriverZoneMaterialType.CHECKLIST,
            "learning_category": DriverZoneLearningCategory.CITY_DRIVING,
            "course_stage": DriverZoneCourseStage.AFTER_PASSED_EXAM,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 20,
            "learning_goal": (
                "Przygotujesz dokumenty, pytania do rekrutera i listę warunków do sprawdzenia w pierwszej pracy."
            ),
            "practice_tasks": (
                "Przed rozmową wypisz pytania o typ umowy, system pracy, wdrożenie, rozliczanie tras, auto służbowe i wymagane dokumenty."
            ),
            "recommended_after_problem": "Pierwsza aplikacja do pracy kierowcy, brak doświadczenia albo niepewność, jak czytać ofertę.",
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
            "author_name": material_author.get_full_name(),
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
            "title": "Po zdanym egzaminie: checklista dokumentu i pierwszej jazdy",
            "is_featured": True,
            "material_type": DriverZoneMaterialType.CHECKLIST,
            "learning_category": DriverZoneLearningCategory.CITY_DRIVING,
            "course_stage": DriverZoneCourseStage.AFTER_PASSED_EXAM,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 16,
            "learning_goal": (
                "Sprawdzisz, co zrobić między wynikiem pozytywnym a pierwszą samodzielną jazdą."
            ),
            "practice_tasks": (
                "Sprawdź status dokumentu, opłatę, odbiór prawa jazdy, ubezpieczenie auta i zaplanuj pierwszą trasę bez pośpiechu."
            ),
            "recommended_after_problem": "Niepewność po zdanym egzaminie, kiedy można bezpiecznie zacząć samodzielną jazdę.",
            "excerpt": (
                "Checklista po wyniku pozytywnym: dokument, opłata, status sprawy, "
                "auto, OC i plan pierwszej jazdy."
            ),
            "content": (
                "Po wyniku pozytywnym sprawdzaj status dokumentu w profilu kandydata na "
                "kierowcę i sprawdź, czy auto, którym pojedziesz, ma ważne OC. Pierwszą "
                "samodzielną trasę zaplanuj w znanej okolicy i poza godzinami szczytu."
            ),
            "author": material_author,
            "author_name": material_author.get_full_name(),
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
            "title": "Pierwszy samochód początkującego kierowcy: koszty i kontrola",
            "material_type": DriverZoneMaterialType.ARTICLE,
            "learning_category": DriverZoneLearningCategory.THEORY,
            "course_stage": DriverZoneCourseStage.AFTER_PASSED_EXAM,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 25,
            "learning_goal": (
                "Porównasz pierwszy samochód pod kątem kosztów, bezpieczeństwa i formalności, a nie tylko ceny zakupu."
            ),
            "practice_tasks": (
                "Przygotuj tabelę kosztów: zakup, OC, przegląd, podstawowy serwis, opony, paliwo i rezerwa na pierwsze naprawy."
            ),
            "recommended_after_problem": "Planowanie pierwszego auta bez kontroli kosztów utrzymania i historii pojazdu.",
            "excerpt": (
                "Poradnik zakupowy dla początkującego kierowcy: budżet, OC, historia auta, "
                "przegląd, stan opon i realne koszty pierwszych miesięcy."
            ),
            "content": (
                "Cena zakupu to dopiero początek: doliczasz OC, przegląd, opony i "
                "rezerwę na pierwsze naprawy. Przed zakupem sprawdź historię pojazdu "
                "w CEPiK po numerze VIN i numerze rejestracyjnym, a samo auto obejrzyj "
                "z mechanikiem."
            ),
            "author": material_author,
            "author_name": material_author.get_full_name(),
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
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 20,
            "learning_goal": (
                "Poznasz podstawowe kontrole auta i będziesz wiedzieć, kiedy nie odkładać wizyty w serwisie."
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
                "Raz w miesiącu sprawdź ciśnienie w oponach i płyn do spryskiwaczy, a "
                "przed dłuższą trasą także światła. Czerwona kontrolka na desce oznacza, "
                "że trzeba się zatrzymać i sprawdzić w instrukcji auta, co zgłasza; żółta "
                "zwykle oznacza, że wizytę w serwisie trzeba umówić wkrótce."
            ),
            "author": material_author,
            "author_name": material_author.get_full_name(),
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
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 22,
            "learning_goal": (
                "Zaplanujesz pierwsze trasy tak, żeby trudność rosła stopniowo, zamiast od razu sprawdzać się we wszystkich sytuacjach."
            ),
            "practice_tasks": (
                "Zaplanuj trzy trasy: krótka znana okolica, mało ruchliwa trasa poza miastem i jazda po zmroku z doświadczonym pasażerem."
            ),
            "recommended_after_problem": "Stres przed pierwszymi jazdami bez instruktora albo zbyt ambitne planowanie tras po kursie.",
            "excerpt": (
                "Plan pierwszych samodzielnych tras: noc, deszcz, autostrada, pasażerowie, "
                "przerwy i stopniowe zwiększanie trudności."
            ),
            "content": (
                "Materiał przenosi akcent z samego zdania egzaminu na bezpieczne "
                "budowanie doświadczenia po kursie. Zachęca do planowania tras i "
                "unikania presji pasażerów w pierwszych tygodniach jazdy."
            ),
            "author": material_author,
            "author_name": material_author.get_full_name(),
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
            "title": "Słownik początkującego kierowcy: OC, AC, SKP i CEPiK",
            "material_type": DriverZoneMaterialType.ARTICLE,
            "learning_category": DriverZoneLearningCategory.THEORY,
            "course_stage": DriverZoneCourseStage.AFTER_PASSED_EXAM,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 18,
            "learning_goal": (
                "Zrozumiesz podstawowe pojęcia związane z autem, ubezpieczeniem i badaniem technicznym."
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
                "OC jest obowiązkowe dla każdego zarejestrowanego auta i pokrywa szkody, "
                "które wyrządzisz innym. AC jest dobrowolne i pokrywa szkody we własnym "
                "aucie. SKP to stacja kontroli pojazdów, w której robisz przegląd, a "
                "CEPiK to centralna ewidencja, w której zapisuje się przegląd i historia "
                "pojazdu."
            ),
            "author": material_author,
            "author_name": material_author.get_full_name(),
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/slownik-swiezy-kierowca",
            "license_category": "B",
            "tags": ["slownik", "po-zdaniu", "oc", "ubezpieczenie"],
            "published_at": now - timedelta(days=9, hours=5),
            "rating_average": "4.20",
            "rating_count": 9,
        },
    ]
