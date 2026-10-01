from django.contrib.auth.models import Permission
from django.utils import timezone

from apps.driver_zone.choices import (
    DriverZoneCourseStage,
    DriverZoneLearningCategory,
    DriverZoneMaterialDifficultyLevel,
    DriverZoneMaterialType,
    DriverZonePostKind,
    DriverZonePostStatus,
)
from apps.driver_zone.models import DriverZonePost, DriverZoneTag
from tests.helpers.api import authenticated_client as shared_authenticated_client
from tests.helpers.users import create_user as shared_create_user


def create_user(email="driver-zone@example.com", **extra_fields):
    """Driver-zone flavour of the shared helper, same consent stamp."""
    return shared_create_user(
        email=email,
        first_name="Jan",
        last_name="Kierowca",
        **extra_fields,
    )


def create_moderator(email="moderator@example.com", **extra_fields):
    """A staff account holding the permission the moderation views ask for."""
    user = create_user(email, is_staff=True, **extra_fields)
    user.user_permissions.add(Permission.objects.get(codename="manage_driver_zone_moderation"))
    return user


def create_tag(slug="egzamin", label="Egzamin"):
    return DriverZoneTag.objects.create(slug=slug, label=label)


def create_post(**overrides):
    tags = overrides.pop("tags", [])
    defaults = {
        "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
        "status": DriverZonePostStatus.PUBLISHED,
        "title": "Jak przygotować się do pierwszej jazdy?",
        "excerpt": "Krótki poradnik dla kursanta przed pierwszą lekcją praktyczną.",
        "content": "Sprawdź dokumenty, zaplanuj trasę do szkoły i przygotuj pytania dla instruktora.",
        "author_name": "Adam Instruktor",
        "organization_name": "Instruktor niezależny",
        "license_category": "B",
        "published_at": timezone.now(),
    }
    defaults.update(overrides)
    if defaults["kind"] == DriverZonePostKind.EDUCATIONAL_MATERIAL:
        defaults.setdefault("material_type", DriverZoneMaterialType.ARTICLE)
        defaults.setdefault(
            "learning_category",
            DriverZoneLearningCategory.PRACTICAL_EXAM,
        )
        defaults.setdefault("course_stage", DriverZoneCourseStage.BEFORE_STATE_EXAM)
        defaults.setdefault(
            "material_difficulty_level",
            DriverZoneMaterialDifficultyLevel.BASIC,
        )
        defaults.setdefault("estimated_learning_minutes", 20)
        defaults.setdefault(
            "learning_goal",
            "Kursant wie, jak wykorzystać materiał podczas kolejnej jazdy.",
        )

    post = DriverZonePost.objects.create(**defaults)
    if tags:
        post.tags.set(tags)
    return post


def authenticated_client(user=None):
    """A client for a driver-zone reader, inventing one when the test does not care."""
    return shared_authenticated_client(user or create_user())
