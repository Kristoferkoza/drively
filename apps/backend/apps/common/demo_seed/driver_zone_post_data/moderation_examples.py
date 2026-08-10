from datetime import timedelta

from apps.driver_zone.choices import (
    DriverZoneCourseStage,
    DriverZoneLearningCategory,
    DriverZoneMaterialDifficultyLevel,
    DriverZoneMaterialPriceType,
    DriverZoneMaterialType,
    DriverZonePostKind,
    DriverZonePostStatus,
)
from apps.driver_zone.services.editorial_drafts import (
    EDITORIAL_AGENT_AUTHOR_NAME,
)


def build_demo_moderation_example_posts(
    *,
    editorial_author,
    material_author,
    now,
):
    return [
        {
            # No author and the agent byline: that pair is what makes the queue
            # call this an automated draft (serializers get_isEditorialDraft).
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "status": DriverZonePostStatus.PENDING,
            "title": "Szkic automatu: zmiana stawek za egzamin praktyczny",
            "excerpt": (
                "Szkic z monitoringu źródeł prawnych, czekający na przejrzenie " "przez redakcję."
            ),
            "content": (
                "Monitoring wykrył zmianę w komunikacie WORD. Tekst pochodzi "
                "z automatu i nie jest opublikowany: redaktor poprawia go "
                "formularzem w kolejce, a potem publikuje albo odrzuca."
            ),
            "author": None,
            "author_name": EDITORIAL_AGENT_AUTHOR_NAME,
            "organization_name": "Drively",
            "source_label": "Monitoring źródeł prawnych",
            "tags": ["word", "formalnosci"],
            "published_at": None,
            "summary_for_learners": (
                "Sprawdź stawkę przed zapisem na egzamin, bo mogła się zmienić."
            ),
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "status": DriverZonePostStatus.PENDING,
            "title": "Zgłoszenie demo: mapa trudnych rond w centrum miasta",
            "material_type": DriverZoneMaterialType.EXAM_ROUTE,
            "learning_category": DriverZoneLearningCategory.ROUNDABOUTS,
            "course_stage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.ADVANCED,
            "estimated_learning_minutes": 60,
            "learning_goal": (
                "Kursant potrafi przeanalizować trudne rondo i zaplanować właściwy tor jazdy przed jazdą egzaminacyjną."
            ),
            "practice_tasks": (
                "Wybierz jedno trudne rondo z mapy i opisz w punktach pas, obserwację, sygnalizację oraz możliwe błędy."
            ),
            "recommended_after_problem": "Powtarzające się błędy na rondach i niepewność na trasach egzaminacyjnych.",
            "excerpt": (
                "Przykładowe zgłoszenie oczekujące na moderację, niewidoczne na "
                "publicznych listach Strefy kierowcy."
            ),
            "content": (
                "Ten wpis pokazuje przyszły stan kolejki moderacji dla materiałów "
                "dodawanych przez użytkowników zewnętrznych."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "license_category": "B",
            "tags": ["ronda", "trasy-egzaminacyjne"],
            "published_at": None,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "status": DriverZonePostStatus.CHANGES_REQUESTED,
            "title": "Demo do poprawek: poradnik jazdy po rondach",
            "excerpt": (
                "Przykładowe zgłoszenie, które moderator oddał autorowi do "
                "uzupełnienia zamiast od razu odrzucać."
            ),
            "content": (
                "Ten wpis pokazuje status Wymaga poprawek w widoku autora. "
                "Treść jest niewidoczna publicznie, ale autor może zobaczyć "
                "notatkę moderatora i przygotować lepszą wersję zgłoszenia."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "license_category": "B",
            "material_type": DriverZoneMaterialType.ARTICLE,
            "learning_category": DriverZoneLearningCategory.ROUNDABOUTS,
            "course_stage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
            "estimated_learning_minutes": 35,
            "learning_goal": (
                "Kursant potrafi przeanalizować rondo i wskazać najczęstsze błędy przed kolejną jazdą."
            ),
            "practice_tasks": (
                "Dopisz checklistę obserwacji i przykłady sytuacji egzaminacyjnych na rondzie."
            ),
            "recommended_after_problem": "Niepewność przy wyborze pasa i zjazdu z ronda.",
            "tags": ["ronda", "egzamin-praktyczny"],
            "published_at": None,
            "moderation_note": (
                "Dopisz konkretną checklistę obserwacji, przykłady błędów oraz jasny efekt po materiale."
            ),
        },
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "status": DriverZonePostStatus.ARCHIVED,
            "title": "Archiwalne demo: przykładowy komunikat organizacyjny WORD",
            "excerpt": (
                "Przykładowa archiwalna aktualność, ukryta z publicznych list, ale "
                "zostawiona do testów statusów moderacji."
            ),
            "content": (
                "Archiwizacja pozwala ukryć treść bez usuwania historii. Wpis nie "
                "powinien pojawiać się w publicznym API opublikowanych postów."
            ),
            "author": editorial_author,
            "author_name": "Redakcja Drively",
            "organization_name": "Drively",
            "source_label": "Archiwum redakcji",
            "tags": ["word", "formalnosci"],
            "published_at": now - timedelta(days=30),
            "moderation_note": "Treść archiwalna zastąpiona nowszym komunikatem.",
        },
    ]
