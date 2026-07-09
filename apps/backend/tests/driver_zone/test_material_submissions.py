from decimal import Decimal

import pytest
from django.utils import timezone

from apps.driver_zone.choices import (
    DriverZoneCommercialLabel,
    DriverZoneCourseStage,
    DriverZoneLearningCategory,
    DriverZoneMaterialDifficultyLevel,
    DriverZoneMaterialPriceType,
    DriverZoneMaterialType,
    DriverZonePostKind,
    DriverZonePostStatus,
)
from apps.driver_zone.models import DriverZonePost, DriverZonePostStatusHistory
from tests.driver_zone.helpers import (
    authenticated_client,
    create_post,
    create_tag,
    create_user,
)

pytestmark = pytest.mark.django_db


def test_user_can_submit_educational_material_for_moderation():
    tag = create_tag(slug="manewry", label="Manewry")
    user = create_user(email="material-author@example.com")
    client = authenticated_client(user)

    response = client.post(
        "/api/v1/driver-zone/educational-material-submissions/",
        {
            "title": "Jak ćwiczyć parkowanie równoległe po kursie?",
            "excerpt": "Praktyczny materiał dla kursantów, którzy chcą uporządkować manewry przed egzaminem.",
            "content": "Materiał pokazuje, jak przygotować stanowisko, obserwować otoczenie i ćwiczyć parkowanie równoległe bez utrwalania złych nawyków przed egzaminem praktycznym.",
            "authorName": "Adam Instruktor",
            "organizationName": "Materiały dla kursantów",
            "externalUrl": "https://example.com/parkowanie",
            "city": "Warszawa",
            "licenseCategory": "B",
            "materialType": DriverZoneMaterialType.VIDEO,
            "learningCategory": DriverZoneLearningCategory.PARKING,
            "courseStage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "priceType": DriverZoneMaterialPriceType.FREEMIUM,
            "materialDifficultyLevel": DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
            "estimatedLearningMinutes": 35,
            "learningGoal": "Kursant potrafi rozłożyć parkowanie równoległe na proste punkty kontrolne.",
            "practiceTasks": "Wykonaj trzy powtórzenia manewru i zapisz, gdzie pojawia się największa korekta.",
            "recommendedAfterProblem": "Nieudane parkowanie równoległe albo brak kontroli toru jazdy.",
            "priceAmount": "29.00",
            "priceCurrency": "pln",
            "purchaseUrl": "https://example.com/parkowanie-kup",
            "isDrivelyIntermediated": True,
            "commercialLabel": DriverZoneCommercialLabel.PARTNER_MATERIAL,
            "authorRole": "Instruktor nauki jazdy",
            "authorCity": "Warszawa",
            "authorSchoolName": "OSK Demo",
            "authorUrl": "https://example.com/autor/adam",
            "authorBio": "Instruktor specjalizujący się w manewrach egzaminacyjnych.",
            "tags": [tag.slug],
        },
        format="json",
    )

    assert response.status_code == 201
    post = DriverZonePost.objects.get(uuid=response.data["uuid"])
    assert post.kind == DriverZonePostKind.EDUCATIONAL_MATERIAL
    assert post.status == DriverZonePostStatus.PENDING
    assert post.author == user
    assert post.published_at is None
    assert post.material_type == DriverZoneMaterialType.VIDEO
    assert post.learning_category == DriverZoneLearningCategory.PARKING
    assert post.course_stage == DriverZoneCourseStage.BEFORE_STATE_EXAM
    assert post.price_type == DriverZoneMaterialPriceType.FREEMIUM
    assert post.material_difficulty_level == DriverZoneMaterialDifficultyLevel.INTERMEDIATE
    assert post.estimated_learning_minutes == 35
    assert post.learning_goal.startswith("Kursant potrafi")
    assert post.practice_tasks.startswith("Wykonaj trzy")
    assert post.recommended_after_problem.startswith("Nieudane parkowanie")
    assert post.price_amount == Decimal("29.00")
    assert post.price_currency == "PLN"
    assert post.purchase_url == "https://example.com/parkowanie-kup"
    assert post.is_drively_intermediated is True
    assert post.commercial_label == DriverZoneCommercialLabel.PARTNER_MATERIAL
    assert post.author_role == "Instruktor nauki jazdy"
    assert post.author_city == "Warszawa"
    assert post.author_school_name == "OSK Demo"
    assert post.author_url == "https://example.com/autor/adam"
    assert post.author_bio.startswith("Instruktor specjalizujący")
    assert post.tags.get() == tag
    assert response.data["materialType"] == DriverZoneMaterialType.VIDEO
    assert (
        response.data["materialDifficultyLevel"] == DriverZoneMaterialDifficultyLevel.INTERMEDIATE
    )
    assert response.data["estimatedLearningMinutes"] == 35
    assert response.data["materialDurationRangeLabel"] == "30-60 min"
    assert response.data["priceType"] == DriverZoneMaterialPriceType.FREEMIUM
    assert response.data["publishedAt"] is None

    history_entry = DriverZonePostStatusHistory.objects.get(post=post)
    assert history_entry.old_status == ""
    assert history_entry.new_status == DriverZonePostStatus.PENDING
    assert history_entry.actor == user
    assert "kolejki moderacji" in history_entry.note


def test_material_submission_is_rate_limited_per_author():
    user = create_user(email="limited-author@example.com")
    create_post(
        author=user,
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        created_at=timezone.now(),
    )
    client = authenticated_client(user)

    response = client.post(
        "/api/v1/driver-zone/educational-material-submissions/",
        {
            "title": "Jak ćwiczyć obserwację na skrzyżowaniach?",
            "excerpt": "Krótki poradnik dla kursantów, którzy chcą poprawić obserwację przed egzaminem.",
            "content": "Materiał opisuje, jak ćwiczyć obserwację lusterek, martwych pól oraz pierwszeństwa na skrzyżowaniach podczas samodzielnej powtórki materiału.",
            "materialType": DriverZoneMaterialType.ARTICLE,
            "learningCategory": DriverZoneLearningCategory.INTERSECTIONS,
            "courseStage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "priceType": DriverZoneMaterialPriceType.FREE,
            "materialDifficultyLevel": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimatedLearningMinutes": 15,
            "learningGoal": "Kursant wie, jak ćwiczyć obserwację na najbliższej jeździe.",
        },
        format="json",
    )

    assert response.status_code == 400
    assert (
        DriverZonePost.objects.filter(
            author=user,
            title="Jak ćwiczyć obserwację na skrzyżowaniach?",
        ).count()
        == 0
    )


def test_material_submission_requires_meaningful_content():
    client = authenticated_client()

    response = client.post(
        "/api/v1/driver-zone/educational-material-submissions/",
        {
            "title": "Abc",
            "excerpt": "Za krótko",
            "content": "Za krótko",
        },
        format="json",
    )

    assert response.status_code == 400
    assert DriverZonePost.objects.count() == 0


def test_material_submission_requires_price_for_paid_materials():
    client = authenticated_client()

    response = client.post(
        "/api/v1/driver-zone/educational-material-submissions/",
        {
            "title": "Kurs online o bezpiecznej jeździe miejskiej",
            "excerpt": "Materiał dla kursantów, którzy chcą uporządkować jazdę po mieście.",
            "content": "Materiał opisuje ćwiczenia obserwacji, planowania pasa ruchu i zachowania na skrzyżowaniach w ruchu miejskim przed egzaminem praktycznym.",
            "materialType": DriverZoneMaterialType.ONLINE_COURSE,
            "learningCategory": DriverZoneLearningCategory.CITY_DRIVING,
            "courseStage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "priceType": DriverZoneMaterialPriceType.PAID,
            "materialDifficultyLevel": DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
            "estimatedLearningMinutes": 40,
            "learningGoal": "Kursant potrafi zaplanować bezpieczną jazdę miejską.",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "priceAmount" in response.data
    assert DriverZonePost.objects.count() == 0


def test_material_submission_rejects_unknown_tags():
    client = authenticated_client()

    response = client.post(
        "/api/v1/driver-zone/educational-material-submissions/",
        {
            "title": "Jak ćwiczyć zmianę pasa ruchu?",
            "excerpt": "Poradnik dla kursantów, którzy chcą lepiej rozumieć zmianę pasa ruchu.",
            "content": "Materiał opisuje obserwację lusterek, sygnalizowanie manewru i ocenę odległości podczas zmiany pasa ruchu w ruchu miejskim.",
            "materialType": DriverZoneMaterialType.ARTICLE,
            "learningCategory": DriverZoneLearningCategory.CITY_DRIVING,
            "courseStage": DriverZoneCourseStage.FIRST_DRIVES,
            "priceType": DriverZoneMaterialPriceType.FREE,
            "materialDifficultyLevel": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimatedLearningMinutes": 20,
            "learningGoal": "Kursant wie, jak świadomie ćwiczyć zmianę pasa ruchu.",
            "tags": ["nieistniejacy-tag"],
        },
        format="json",
    )

    assert response.status_code == 400
    assert DriverZonePost.objects.count() == 0


def test_material_submission_rejects_too_many_inline_links():
    client = authenticated_client()

    response = client.post(
        "/api/v1/driver-zone/educational-material-submissions/",
        {
            "title": "Zbiór materiałów o parkowaniu równoległym",
            "excerpt": "Poradnik zbierający kilka źródeł do spokojnej nauki parkowania.",
            "content": (
                "Materiał opisuje plan nauki parkowania i odsyła do zbyt wielu "
                "adresów: https://example.com/a https://example.com/b "
                "https://example.com/c https://example.com/d."
            ),
            "materialType": DriverZoneMaterialType.ARTICLE,
            "learningCategory": DriverZoneLearningCategory.PARKING,
            "courseStage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "priceType": DriverZoneMaterialPriceType.FREE,
            "materialDifficultyLevel": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimatedLearningMinutes": 20,
            "learningGoal": "Kursant wie, jak rozłożyć naukę parkowania na krótkie ćwiczenia.",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "nonFieldErrors" in response.data
    assert DriverZonePost.objects.count() == 0


def test_material_submission_rejects_shortened_links():
    client = authenticated_client()

    response = client.post(
        "/api/v1/driver-zone/educational-material-submissions/",
        {
            "title": "Materiał wideo o obserwacji na rondach",
            "excerpt": "Poradnik dla kursantów, którzy chcą lepiej ćwiczyć obserwację na rondach.",
            "content": "Materiał opisuje obserwację znaków, pasów ruchu i martwych pól przed wjazdem oraz zjazdem z ronda.",
            "externalUrl": "https://bit.ly/ronda-demo",
            "materialType": DriverZoneMaterialType.VIDEO,
            "learningCategory": DriverZoneLearningCategory.ROUNDABOUTS,
            "courseStage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "priceType": DriverZoneMaterialPriceType.FREE,
            "materialDifficultyLevel": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimatedLearningMinutes": 20,
            "learningGoal": "Kursant wie, jak przygotować obserwację przed wjazdem na rondo.",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "externalUrl" in response.data
    assert DriverZonePost.objects.count() == 0


def test_material_submission_rejects_passing_guarantees():
    client = authenticated_client()

    response = client.post(
        "/api/v1/driver-zone/educational-material-submissions/",
        {
            "title": "Gwarancja zdania egzaminu praktycznego",
            "excerpt": "Poradnik dla kursantów szukających uporządkowania nauki przed egzaminem.",
            "content": "Materiał opisuje legalne sposoby przygotowania, analizę błędów i plan pracy z instruktorem przed kolejnym podejściem.",
            "materialType": DriverZoneMaterialType.ARTICLE,
            "learningCategory": DriverZoneLearningCategory.PRACTICAL_EXAM,
            "courseStage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "priceType": DriverZoneMaterialPriceType.FREE,
            "materialDifficultyLevel": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimatedLearningMinutes": 20,
            "learningGoal": "Kursant wie, jak uczciwie zaplanować powtórkę przed egzaminem.",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "title" in response.data
    assert DriverZonePost.objects.count() == 0
