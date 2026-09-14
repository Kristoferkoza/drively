"""What the driver zone lists may be asked through the query string."""

from rest_framework import serializers

from apps.common.query_serializers import (
    ClampedIntegerField,
    FlagField,
    PagedQuerySerializer,
    TextField,
)


class DriverZonePagedQuerySerializer(PagedQuerySerializer):
    limit = ClampedIntegerField(default=12, maximum=100)


class DriverZonePostListQuerySerializer(DriverZonePagedQuerySerializer):
    kind = TextField()
    search = TextField()
    licenseCategory = TextField()
    contentFreshnessStatus = TextField()
    tag = TextField()
    city = TextField()
    materialType = TextField()
    learningCategory = TextField()
    courseStage = TextField()
    materialDifficultyLevel = TextField()
    materialDurationRange = TextField()
    authorVerificationStatus = TextField()
    publishedAtRange = TextField()
    effectiveFromRange = TextField()
    lastVerifiedAtRange = TextField()
    legalScope = TextField()
    legalImpactLevel = TextField()
    legalAlertOnly = FlagField()
    sort = TextField()
    featuredOnly = FlagField()


class DriverZoneFilterOptionsQuerySerializer(serializers.Serializer):
    kind = TextField()
