from datetime import timedelta

from apps.common.brand import BRAND_NAME
from apps.driver_zone.choices import (
    DriverZoneCourseStage,
    DriverZoneLearningCategory,
    DriverZoneMaterialDifficultyLevel,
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
                "WORD zapowiedział zmianę opłaty za egzamin praktyczny. Kwotę i "
                "datę obowiązywania trzeba potwierdzić w komunikacie źródłowym."
            ),
            "author": None,
            "author_name": EDITORIAL_AGENT_AUTHOR_NAME,
            "organization_name": BRAND_NAME,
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
            "title": "Mapa trudnych rond w centrum miasta",
            "material_type": DriverZoneMaterialType.EXAM_ROUTE,
            "learning_category": DriverZoneLearningCategory.ROUNDABOUTS,
            "course_stage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.ADVANCED,
            "estimated_learning_minutes": 60,
            "learning_goal": (
                "Przeanalizujesz trudne rondo i zaplanujesz właściwy tor jazdy przed jazdą egzaminacyjną."
            ),
            "practice_tasks": (
                "Wybierz jedno trudne rondo z mapy i opisz w punktach pas, obserwację, sygnalizację oraz możliwe błędy."
            ),
            "recommended_after_problem": "Powtarzające się błędy na rondach i niepewność na trasach egzaminacyjnych.",
            "excerpt": (
                "Ronda z tras egzaminacyjnych z zaznaczonymi pasami, miejscami "
                "obserwacji i momentem włączenia kierunkowskazu."
            ),
            "content": (
                "Na mapie zaznaczono pięć rond w centrum miasta, na których kursanci "
                "najczęściej wybierają zły pas. Przy każdym jest opis toru jazdy dla "
                "skrętu w lewo, jazdy prosto i zawracania."
            ),
            "author": material_author,
            "author_name": material_author.get_full_name(),
            "organization_name": "Instruktor niezależny",
            "license_category": "B",
            "tags": ["ronda", "trasy-egzaminacyjne"],
            "published_at": None,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "status": DriverZonePostStatus.CHANGES_REQUESTED,
            "title": "Poradnik jazdy po rondach",
            "excerpt": ("Jak wybrać pas przed wjazdem na rondo i kiedy sygnalizować zjazd."),
            "content": (
                "Przed wjazdem na rondo wybierz pas według znaków, a nie według tego, "
                "gdzie stoją inni. Kierunkowskaz w prawo włącz przed swoim zjazdem."
            ),
            "author": material_author,
            "author_name": material_author.get_full_name(),
            "organization_name": "Instruktor niezależny",
            "license_category": "B",
            "material_type": DriverZoneMaterialType.ARTICLE,
            "learning_category": DriverZoneLearningCategory.ROUNDABOUTS,
            "course_stage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
            "estimated_learning_minutes": 35,
            "learning_goal": (
                "Przeanalizujesz rondo i wskażesz najczęstsze błędy przed kolejną jazdą."
            ),
            "practice_tasks": (
                "Wypisz, na co patrzysz przed wjazdem, na rondzie i przy zjeździe, i porównaj to z uwagami instruktora."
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
            "title": "Komunikat WORD o godzinach obsługi kandydatów",
            "excerpt": ("Dawne godziny obsługi kandydatów w okienku WORD."),
            "content": (
                "WORD przyjmował kandydatów w okienku od poniedziałku do piątku, od "
                "8:00 do 16:00. Te godziny już nie obowiązują, aktualne znajdziesz w "
                "nowszym komunikacie ośrodka."
            ),
            "author": editorial_author,
            "author_name": f"Redakcja {BRAND_NAME}",
            "organization_name": BRAND_NAME,
            "source_label": "Archiwum redakcji",
            "tags": ["word", "formalnosci"],
            "published_at": now - timedelta(days=30),
            "moderation_note": "Treść archiwalna zastąpiona nowszym komunikatem.",
        },
    ]
