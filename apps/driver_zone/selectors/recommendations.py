from dataclasses import dataclass
from typing import Iterable

from django.db.models import Q, QuerySet

from apps.driver_zone.choices import (
    DriverZonePostKind,
    DriverZonePreferenceTopic,
)
from apps.driver_zone.models import DriverZonePost, DriverZoneUserPreference
from apps.driver_zone.selectors.posts.querysets import published_driver_zone_posts
from apps.driver_zone.selectors.preferences import get_or_create_driver_zone_preferences

DRIVER_ZONE_RECOMMENDATION_LIMIT = 3


@dataclass(frozen=True)
class DriverZoneRecommendationPreferenceSummary:
    city: str
    course_stage: str
    course_stage_label: str
    license_categories: list[str]
    topics: list[str]
    learning_categories: list[str]
    job_offer_types: list[str]
    interested_in_job_offers: bool
    has_preferences: bool


@dataclass(frozen=True)
class DriverZoneRecommendationSection:
    id: str
    title: str
    description: str
    reason: str
    items: Iterable[DriverZonePost]
    total_count: int
    empty_title: str
    empty_description: str


@dataclass(frozen=True)
class DriverZoneRecommendations:
    preference_summary: DriverZoneRecommendationPreferenceSummary
    sections: Iterable[DriverZoneRecommendationSection]


def get_driver_zone_recommendations(*, user) -> DriverZoneRecommendations:
    preferences = get_or_create_driver_zone_preferences(user=user)
    return DriverZoneRecommendations(
        preference_summary=_build_preference_summary(preferences),
        sections=(
            _build_materials_section(preferences),
            _build_job_offers_section(preferences),
            _build_legal_updates_section(preferences),
        ),
    )


def _build_preference_summary(
    preferences: DriverZoneUserPreference,
) -> DriverZoneRecommendationPreferenceSummary:
    return DriverZoneRecommendationPreferenceSummary(
        city=preferences.city,
        course_stage=preferences.course_stage,
        course_stage_label=(
            preferences.get_course_stage_display() if preferences.course_stage else ""
        ),
        license_categories=preferences.license_categories,
        topics=preferences.topics,
        learning_categories=preferences.learning_categories,
        job_offer_types=preferences.job_offer_types,
        interested_in_job_offers=preferences.interested_in_job_offers,
        has_preferences=_has_preferences(preferences),
    )


def _build_materials_section(
    preferences: DriverZoneUserPreference,
) -> DriverZoneRecommendationSection:
    base_queryset = published_driver_zone_posts().filter(
        kind=DriverZonePostKind.EDUCATIONAL_MATERIAL,
    )
    matching_queryset = _filter_materials_by_preferences(base_queryset, preferences)
    items = _recommended_posts_with_fallback(
        base_queryset=base_queryset,
        matching_queryset=matching_queryset,
    )
    return DriverZoneRecommendationSection(
        id="MATERIALS",
        title="Materiały dobrane do Twojego etapu",
        description=(
            "Treści edukacyjne dopasowane do kategorii prawa jazdy, etapu kursu "
            "i tematów nauki zapisanych w preferencjach."
        ),
        reason=_build_materials_reason(preferences),
        items=items,
        total_count=len(items),
        empty_title="Brak materiałów do rekomendacji",
        empty_description=(
            "Uzupełnij preferencje albo wróć później, gdy pojawią się "
            "nowe materiały."
        ),
    )


def _build_job_offers_section(
    preferences: DriverZoneUserPreference,
) -> DriverZoneRecommendationSection:
    base_queryset = published_driver_zone_posts().filter(
        kind=DriverZonePostKind.JOB_OFFER,
    )
    matching_queryset = _filter_jobs_by_preferences(base_queryset, preferences)
    if preferences.interested_in_job_offers:
        items = _recommended_posts_with_fallback(
            base_queryset=base_queryset,
            matching_queryset=matching_queryset,
        )
    else:
        items = []
    empty_title = "Brak pasujących ofert pracy"
    empty_description = (
        "Dodaj miasto lub kategorię prawa jazdy w preferencjach, "
        "aby zawęzić rekomendacje."
    )
    if not preferences.interested_in_job_offers:
        empty_title = "Oferty pracy są wyłączone"
        empty_description = (
            "W preferencjach oznaczyłeś, że nie interesują Cię rekomendacje "
            "ofert pracy."
        )

    return DriverZoneRecommendationSection(
        id="JOB_OFFERS",
        title="Oferty pracy blisko Twojego profilu",
        description=(
            "Propozycje pracy dopasowane do miasta, kategorii prawa jazdy "
            "i typów ofert, które wskazujesz w preferencjach."
        ),
        reason=_build_jobs_reason(preferences),
        items=items,
        total_count=len(items),
        empty_title=empty_title,
        empty_description=empty_description,
    )


def _build_legal_updates_section(
    preferences: DriverZoneUserPreference,
) -> DriverZoneRecommendationSection:
    base_queryset = published_driver_zone_posts().filter(
        kind=DriverZonePostKind.LEGAL_UPDATE,
    )
    matching_queryset = _filter_legal_updates_by_preferences(base_queryset, preferences)
    items = _recommended_posts_with_fallback(
        base_queryset=base_queryset,
        matching_queryset=matching_queryset,
    )
    return DriverZoneRecommendationSection(
        id="LEGAL_UPDATES",
        title="Aktualności prawne dla Ciebie",
        description=(
            "Zmiany prawne i lokalne komunikaty dobrane do miasta, "
            "kategorii prawa jazdy oraz etapu kursu."
        ),
        reason=_build_legal_updates_reason(preferences),
        items=items,
        total_count=len(items),
        empty_title="Brak aktualności do rekomendacji",
        empty_description=(
            "Uzupełnij miasto albo kategorię, aby zobaczyć bardziej trafne "
            "aktualności."
        ),
    )


def _filter_materials_by_preferences(
    queryset: QuerySet[DriverZonePost],
    preferences: DriverZoneUserPreference,
) -> QuerySet[DriverZonePost]:
    query = Q()
    if preferences.license_categories:
        query |= Q(license_category__in=preferences.license_categories)
    if preferences.course_stage:
        query |= Q(course_stage=preferences.course_stage)
    if preferences.learning_categories:
        query |= Q(learning_category__in=preferences.learning_categories)
    if DriverZonePreferenceTopic.EXAM_PREPARATION in preferences.topics:
        query |= Q(tags__slug__icontains="egzamin") | Q(title__icontains="egzamin")
    if DriverZonePreferenceTopic.FORMALITIES in preferences.topics:
        query |= Q(tags__slug__icontains="formal") | Q(title__icontains="pkk")
    if DriverZonePreferenceTopic.AFTER_PASSING in preferences.topics:
        query |= Q(tags__slug__icontains="po-zdaniu") | Q(title__icontains="po zdaniu")
    if not query:
        return queryset.none()
    return queryset.filter(query).distinct()


def _filter_jobs_by_preferences(
    queryset: QuerySet[DriverZonePost],
    preferences: DriverZoneUserPreference,
) -> QuerySet[DriverZonePost]:
    if not preferences.interested_in_job_offers:
        return queryset.none()

    query = Q()
    if preferences.city:
        query |= Q(city__iexact=preferences.city)
    if preferences.license_categories:
        query |= Q(license_category__in=preferences.license_categories)
    if preferences.job_offer_types:
        query |= Q(job_offer_type__in=preferences.job_offer_types)
    if not query:
        return queryset.none()
    return queryset.filter(query).distinct()


def _filter_legal_updates_by_preferences(
    queryset: QuerySet[DriverZonePost],
    preferences: DriverZoneUserPreference,
) -> QuerySet[DriverZonePost]:
    query = Q()
    if preferences.city:
        query |= Q(city__iexact=preferences.city)
    if preferences.license_categories:
        query |= Q(license_category__in=preferences.license_categories)
    if preferences.course_stage:
        query |= Q(course_stage=preferences.course_stage)
    if DriverZonePreferenceTopic.LEGAL_UPDATES in preferences.topics:
        query |= Q(is_legal_alert=True)
    if not query:
        return queryset.none()
    return queryset.filter(query).distinct()


def _recommended_posts_with_fallback(
    *,
    base_queryset: QuerySet[DriverZonePost],
    matching_queryset: QuerySet[DriverZonePost],
) -> list[DriverZonePost]:
    matching_posts = list(
        _order_recommendations(matching_queryset)[:DRIVER_ZONE_RECOMMENDATION_LIMIT],
    )
    if len(matching_posts) >= DRIVER_ZONE_RECOMMENDATION_LIMIT:
        return matching_posts

    fallback_posts = list(
        _order_recommendations(
            base_queryset.exclude(id__in=[post.id for post in matching_posts]),
        )[: DRIVER_ZONE_RECOMMENDATION_LIMIT - len(matching_posts)],
    )
    return [*matching_posts, *fallback_posts]


def _order_recommendations(
    queryset: QuerySet[DriverZonePost],
) -> QuerySet[DriverZonePost]:
    return queryset.order_by(
        "-is_featured",
        "-rating_average",
        "-view_count",
        "-published_at",
        "-created_at",
    )


def _has_preferences(preferences: DriverZoneUserPreference) -> bool:
    return any(
        (
            preferences.city,
            preferences.course_stage,
            preferences.license_categories,
            preferences.topics,
            preferences.learning_categories,
            preferences.job_offer_types,
            not preferences.interested_in_job_offers,
        ),
    )


def _build_materials_reason(preferences: DriverZoneUserPreference) -> str:
    if preferences.course_stage:
        return f"Uwzględniamy Twój etap: {preferences.get_course_stage_display()}."
    if preferences.learning_categories:
        return "Uwzględniamy wybrane obszary nauki."
    if preferences.license_categories:
        return "Uwzględniamy zapisane kategorie prawa jazdy."
    return "Pokazujemy najważniejsze materiały, dopóki nie uzupełnisz preferencji."


def _build_jobs_reason(preferences: DriverZoneUserPreference) -> str:
    if not preferences.interested_in_job_offers:
        return "Nie pokazujemy ofert pracy, bo wyłączyłeś je w preferencjach."
    if preferences.city and preferences.license_categories:
        return (
            f"Uwzględniamy miasto {preferences.city} "
            "i zapisane kategorie prawa jazdy."
        )
    if preferences.city:
        return f"Uwzględniamy miasto {preferences.city}."
    if preferences.job_offer_types:
        return "Uwzględniamy typy pracy wskazane w preferencjach."
    return "Pokazujemy aktualne oferty, dopóki nie uzupełnisz profilu zawodowego."


def _build_legal_updates_reason(preferences: DriverZoneUserPreference) -> str:
    if preferences.city:
        return f"Uwzględniamy lokalne aktualności dla miasta {preferences.city}."
    if preferences.license_categories:
        return "Uwzględniamy zapisane kategorie prawa jazdy."
    if DriverZonePreferenceTopic.LEGAL_UPDATES in preferences.topics:
        return "Priorytetowo traktujemy ważne alerty prawne."
    return (
        "Pokazujemy najnowsze aktualności, dopóki nie uzupełnisz "
        "preferencji lokalnych."
    )
