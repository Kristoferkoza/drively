from dataclasses import dataclass
from datetime import date

from django.utils import timezone

from ...models import CourseOfferVariantType, CourseTheoryMode

PUBLIC_SCHOOL_SORT_VALUES = {"rating", "price", "pass_rate", "distance"}


@dataclass(frozen=True)
class LocationFilter:
    latitude: float
    longitude: float
    radius_km: float | None


@dataclass(frozen=True)
class CourseOfferFilters:
    min_price: int | None
    max_price: int | None
    installments_available: bool
    min_practice_hours: int | None
    available_now: bool
    variant_type: str | None
    theory_mode: str | None
    starts_before: date | None


@dataclass(frozen=True)
class SchoolFilters:
    min_rating: float | None
    min_pass_rate: int | None
    verified_only: bool
    weekend_slots: bool


@dataclass(frozen=True)
class PublicSchoolSearchFilters:
    category: str | None
    query: str | None
    city: str | None
    city_slug: str | None
    sort: str
    location: LocationFilter | None
    course: CourseOfferFilters
    school: SchoolFilters


def parse_coordinate(value, *, minimum, maximum):
    try:
        coordinate = float(value)
    except (TypeError, ValueError):
        return None

    if coordinate < minimum or coordinate > maximum:
        return None
    return coordinate


def parse_positive_float(value):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None

    if number <= 0:
        return None
    return number


def parse_positive_int(value):
    try:
        number = int(value)
    except (TypeError, ValueError):
        return None

    if number < 0:
        return None
    return number


def parse_rating(value):
    try:
        rating = float(value)
    except (TypeError, ValueError):
        return None

    if rating < 0 or rating > 5:
        return None
    return rating


def parse_percentage(value):
    try:
        percentage = int(value)
    except (TypeError, ValueError):
        return None

    if percentage < 0 or percentage > 100:
        return None
    return percentage


def parse_boolean(value):
    return value == "true"


def parse_theory_mode(value):
    if not value:
        return None
    normalized = str(value).strip().upper().replace("-", "_")
    valid_values = {choice.value for choice in CourseTheoryMode}
    return normalized if normalized in valid_values else None


def parse_iso_date(value):
    if not value:
        return None
    try:
        return date.fromisoformat(str(value).strip())
    except ValueError:
        return None


def parse_course_variant_type(value):
    if not value:
        return None
    normalized = str(value).strip().upper().replace("-", "_")
    valid_values = {choice.value for choice in CourseOfferVariantType}
    if normalized not in valid_values:
        return None
    return normalized


def get_location_filter(query_params):
    latitude = parse_coordinate(
        query_params.get("latitude"),
        minimum=-90,
        maximum=90,
    )
    longitude = parse_coordinate(
        query_params.get("longitude"),
        minimum=-180,
        maximum=180,
    )

    if latitude is None or longitude is None:
        return None

    return LocationFilter(
        latitude=latitude,
        longitude=longitude,
        radius_km=parse_positive_float(query_params.get("radiusKm")),
    )


def get_course_filters(query_params):
    return CourseOfferFilters(
        min_price=parse_positive_int(query_params.get("minPrice")),
        max_price=parse_positive_int(query_params.get("maxPrice")),
        installments_available=parse_boolean(query_params.get("installmentsAvailable")),
        min_practice_hours=parse_positive_int(query_params.get("minPracticeHours")),
        available_now=parse_boolean(query_params.get("availableNow")),
        variant_type=parse_course_variant_type(query_params.get("courseMode")),
        theory_mode=parse_theory_mode(query_params.get("trybTeorii")),
        starts_before=parse_iso_date(query_params.get("startDo")),
    )


def get_school_filters(query_params):
    return SchoolFilters(
        min_rating=parse_rating(query_params.get("minRating")),
        min_pass_rate=parse_percentage(query_params.get("minPassRate")),
        verified_only=parse_boolean(query_params.get("verifiedOnly")),
        weekend_slots=parse_boolean(query_params.get("weekend")),
    )


def get_public_school_search_filters(query_params):
    return PublicSchoolSearchFilters(
        category=query_params.get("category"),
        query=(query_params.get("query") or query_params.get("q")),
        city=query_params.get("city"),
        city_slug=query_params.get("citySlug"),
        sort=(query_params.get("sort") or "rating"),
        location=get_location_filter(query_params),
        course=get_course_filters(query_params),
        school=get_school_filters(query_params),
    )


def apply_course_offer_filters(offers_queryset, course_filters):
    if course_filters.min_price is not None:
        offers_queryset = offers_queryset.filter(base_price__gte=course_filters.min_price)
    if course_filters.max_price is not None:
        offers_queryset = offers_queryset.filter(base_price__lte=course_filters.max_price)
    if course_filters.installments_available:
        offers_queryset = offers_queryset.filter(installments_available=True)
    if course_filters.min_practice_hours is not None:
        offers_queryset = offers_queryset.filter(
            practice_hours__gte=course_filters.min_practice_hours
        )
    if course_filters.theory_mode is not None:
        # The school declares its theory modes as structured rows, so this reads
        # a stated fact rather than guessing from a description.
        offers_queryset = offers_queryset.filter(
            theory_options__mode=course_filters.theory_mode,
            theory_options__is_active=True,
        ).distinct()
    if course_filters.starts_before is not None:
        # An offer without a start date is not a match: 'starts by' cannot be
        # answered for it, and treating a blank as 'any date' would put the
        # least described offers first.
        offers_queryset = offers_queryset.filter(
            next_course_start__isnull=False,
            next_course_start__lte=course_filters.starts_before,
        )
    if course_filters.variant_type is not None:
        offers_queryset = offers_queryset.filter(
            variants__variant_type=course_filters.variant_type,
            variants__is_active=True,
            variants__accepts_enrollments=True,
        ).distinct()
    return offers_queryset


def apply_school_filters(schools_queryset, school_filters):
    if school_filters.min_rating is not None:
        schools_queryset = schools_queryset.filter(rating__gte=school_filters.min_rating)
    if school_filters.verified_only:
        schools_queryset = schools_queryset.filter(is_registry_verified=True)
    if school_filters.weekend_slots:
        # Published slots, not a declaration. 'We teach at weekends' on a
        # marketing page is not a source; a Saturday hour somebody can actually
        # book is. Django numbers week days from Sunday, so 1 and 7 are the two.
        schools_queryset = schools_queryset.filter(
            bookable_lesson_slots__is_active=True,
            bookable_lesson_slots__date__gte=timezone.localdate(),
            bookable_lesson_slots__date__week_day__in=(1, 7),
        ).distinct()
    return schools_queryset
