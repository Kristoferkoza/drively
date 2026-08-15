from django.utils import timezone
from rest_framework import serializers

from apps.licensing.services import build_eligibility


def build_public_school_location(school):
    if not school.has_location:
        return None

    return {
        "latitude": float(school.latitude),
        "longitude": float(school.longitude),
        "googleMapsUrl": school.google_maps_url,
    }


def build_public_school_distance(school):
    distance_km = getattr(school, "distance_km", None)
    if distance_km is None:
        return None
    return round(distance_km, 1)


def build_public_offer_requirements(serializer, offer):
    request = serializer.context.get("request")
    birth_date = request.user.birth_date if request and request.user.is_authenticated else None
    return build_eligibility(
        offer.category,
        birth_date,
        today=timezone.localdate(),
    )


__all__ = [
    "build_public_offer_requirements",
    "build_public_school_distance",
    "build_public_school_location",
    "serializers",
]
