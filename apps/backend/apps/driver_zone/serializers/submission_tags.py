from rest_framework import serializers

from apps.driver_zone.models import DriverZoneTag


class DriverZoneSubmissionTagMixin:
    def validate_tags(self, value):
        if not value:
            return []

        existing_slugs = set(
            DriverZoneTag.objects.filter(slug__in=value).values_list(
                "slug",
                flat=True,
            )
        )
        missing_slugs = [slug for slug in value if slug not in existing_slugs]
        if missing_slugs:
            raise serializers.ValidationError("Wybierz istniejące tagi wpisu.", code="unknown_tags")

        return value
