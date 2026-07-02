from datetime import timedelta

from apps.driver_zone.choices import (
    DriverZoneCourseStage,
    DriverZoneJobExperienceLevel,
    DriverZoneLearningCategory,
    DriverZoneMaterialDifficultyLevel,
    DriverZoneMaterialPriceType,
    DriverZoneMaterialType,
    DriverZonePostKind,
    DriverZonePostStatus,
    DriverZoneSubmissionRejectionReason,
)


def build_demo_moderation_example_posts(
    *,
    editorial_author,
    material_author,
    job_author,
    now,
):
    return [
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
            "kind": DriverZonePostKind.JOB_OFFER,
            "status": DriverZonePostStatus.REJECTED,
            "title": "Odrzucone demo: oferta bez danych firmy",
            "excerpt": (
                "Przykładowa oferta odrzucona w moderacji z powodu braku danych "
                "organizacji i zbyt ogólnego opisu."
            ),
            "content": (
                "Ten wpis nie jest publikowany. Ma ułatwić przyszłe testowanie panelu "
                "moderacji i powodów odrzucenia treści."
            ),
            "author": job_author,
            "author_name": "Marta Manager",
            "organization_name": "",
            "city": "Warszawa",
            "license_category": "B",
            "job_experience_level": DriverZoneJobExperienceLevel.NO_EXPERIENCE,
            "tags": ["praca-kierowcy"],
            "published_at": None,
            "rejection_reason": DriverZoneSubmissionRejectionReason.MISSING_AUTHOR_DATA,
            "moderation_note": "Brak danych firmy i konkretnego kontaktu do rekrutacji.",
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
            "author_name": "Redakcja Drivingo",
            "organization_name": "Drivingo",
            "source_label": "Archiwum redakcji",
            "tags": ["word", "formalnosci"],
            "published_at": now - timedelta(days=30),
            "moderation_note": "Treść archiwalna zastąpiona nowszym komunikatem.",
        },
    ]
