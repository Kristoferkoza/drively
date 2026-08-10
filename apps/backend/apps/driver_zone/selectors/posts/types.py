from collections.abc import Iterable
from dataclasses import dataclass

from apps.driver_zone.choices import DriverZonePostSort
from apps.driver_zone.models import DriverZonePost


@dataclass(frozen=True)
class DriverZonePostFilters:
    kind: str | None = None
    search: str = ""
    license_category: str = ""
    content_freshness_status: str = ""
    tag: str = ""
    city: str = ""
    material_type: str = ""
    learning_category: str = ""
    course_stage: str = ""
    price_type: str = ""
    material_difficulty_level: str = ""
    material_duration_range: str = ""
    author_verification_status: str = ""
    published_at_range: str = ""
    effective_from_range: str = ""
    last_verified_at_range: str = ""
    legal_scope: str = ""
    legal_impact_level: str = ""
    legal_alert_only: bool = False
    sort: str = DriverZonePostSort.NEWEST
    featured_only: bool = False


@dataclass(frozen=True)
class DriverZonePostPage:
    items: Iterable[DriverZonePost]
    total_count: int


@dataclass(frozen=True)
class DriverZoneModerationQueuePage:
    items: Iterable[DriverZonePost]
    total_count: int


@dataclass(frozen=True)
class DriverZoneFilterOption:
    value: str
    label: str


@dataclass(frozen=True)
class DriverZoneFilterOptions:
    license_categories: Iterable[DriverZoneFilterOption]
    cities: Iterable[DriverZoneFilterOption]
    material_types: Iterable[DriverZoneFilterOption]
    learning_categories: Iterable[DriverZoneFilterOption]
    course_stages: Iterable[DriverZoneFilterOption]
    price_types: Iterable[DriverZoneFilterOption]
    material_difficulty_levels: Iterable[DriverZoneFilterOption]
    material_duration_ranges: Iterable[DriverZoneFilterOption]
    author_verification_statuses: Iterable[DriverZoneFilterOption]
    published_at_ranges: Iterable[DriverZoneFilterOption]
    effective_from_ranges: Iterable[DriverZoneFilterOption]
    last_verified_at_ranges: Iterable[DriverZoneFilterOption]
    legal_scopes: Iterable[DriverZoneFilterOption]
    legal_impact_levels: Iterable[DriverZoneFilterOption]
    content_freshness_statuses: Iterable[DriverZoneFilterOption]
    tags: Iterable[DriverZoneFilterOption]
