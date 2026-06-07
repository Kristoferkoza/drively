from rest_framework import serializers

from apps.driver_zone.choices import DriverZonePostKind
from apps.driver_zone.models import DriverZonePost, DriverZoneTag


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
            raise serializers.ValidationError("Wybierz istniejące tagi wpisu.")

        return value


class DriverZoneEducationalMaterialSubmissionSerializer(
    DriverZoneSubmissionTagMixin,
    serializers.Serializer,
):
    title = serializers.CharField(max_length=180, trim_whitespace=True)
    excerpt = serializers.CharField(max_length=280, trim_whitespace=True)
    content = serializers.CharField(trim_whitespace=True)
    authorName = serializers.CharField(
        source="author_name",
        max_length=150,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    organizationName = serializers.CharField(
        source="organization_name",
        max_length=150,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    externalUrl = serializers.URLField(
        source="external_url",
        allow_blank=True,
        required=False,
    )
    city = serializers.CharField(
        max_length=120,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    licenseCategory = serializers.CharField(
        source="license_category",
        max_length=10,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    tags = serializers.ListField(
        child=serializers.SlugField(max_length=80),
        allow_empty=True,
        required=False,
    )

    def validate_title(self, value):
        if len(value) < 5:
            raise serializers.ValidationError("Tytuł musi mieć co najmniej 5 znaków.")
        return value

    def validate_excerpt(self, value):
        if len(value) < 20:
            raise serializers.ValidationError(
                "Krótki opis musi mieć co najmniej 20 znaków."
            )
        return value

    def validate_content(self, value):
        if len(value) < 80:
            raise serializers.ValidationError(
                "Opis materiału musi mieć co najmniej 80 znaków."
            )
        return value


class DriverZoneJobOfferSubmissionSerializer(
    DriverZoneSubmissionTagMixin,
    serializers.Serializer,
):
    title = serializers.CharField(max_length=180, trim_whitespace=True)
    excerpt = serializers.CharField(max_length=280, trim_whitespace=True)
    content = serializers.CharField(trim_whitespace=True)
    organizationName = serializers.CharField(
        source="organization_name",
        max_length=150,
        trim_whitespace=True,
    )
    externalUrl = serializers.URLField(source="external_url")
    city = serializers.CharField(max_length=120, trim_whitespace=True)
    licenseCategory = serializers.CharField(
        source="license_category",
        max_length=10,
        trim_whitespace=True,
    )
    tags = serializers.ListField(
        child=serializers.SlugField(max_length=80),
        allow_empty=True,
        required=False,
    )

    def validate_title(self, value):
        if len(value) < 5:
            raise serializers.ValidationError("Tytuł musi mieć co najmniej 5 znaków.")
        return value

    def validate_excerpt(self, value):
        if len(value) < 20:
            raise serializers.ValidationError(
                "Krótki opis musi mieć co najmniej 20 znaków."
            )
        return value

    def validate_content(self, value):
        if len(value) < 80:
            raise serializers.ValidationError(
                "Opis oferty musi mieć co najmniej 80 znaków."
            )
        return value

    def validate_organization_name(self, value):
        if len(value) < 2:
            raise serializers.ValidationError("Podaj nazwę firmy publikującej ofertę.")
        return value

    def validate_city(self, value):
        if len(value) < 2:
            raise serializers.ValidationError("Podaj lokalizację oferty.")
        return value

    def validate_license_category(self, value):
        if len(value) < 1:
            raise serializers.ValidationError("Podaj wymaganą kategorię prawa jazdy.")
        return value


class DriverZoneFilterOptionSerializer(serializers.Serializer):
    value = serializers.CharField()
    label = serializers.CharField()


class DriverZoneTagSerializer(serializers.Serializer):
    value = serializers.CharField(source="slug")
    label = serializers.CharField()


class DriverZonePostSerializer(serializers.ModelSerializer):
    kindLabel = serializers.CharField(source="get_kind_display")
    authorName = serializers.SerializerMethodField()
    organizationName = serializers.CharField(
        source="organization_name",
        allow_blank=True,
    )
    sourceLabel = serializers.CharField(source="source_label", allow_blank=True)
    sourceUrl = serializers.URLField(source="source_url", allow_blank=True)
    externalUrl = serializers.URLField(source="external_url", allow_blank=True)
    licenseCategory = serializers.CharField(source="license_category", allow_blank=True)
    tags = DriverZoneTagSerializer(many=True)
    publishedAt = serializers.DateTimeField(source="published_at", allow_null=True)
    expiresAt = serializers.DateTimeField(source="expires_at", allow_null=True)

    class Meta:
        model = DriverZonePost
        fields = (
            "uuid",
            "kind",
            "kindLabel",
            "title",
            "excerpt",
            "content",
            "authorName",
            "organizationName",
            "sourceLabel",
            "sourceUrl",
            "externalUrl",
            "city",
            "licenseCategory",
            "tags",
            "publishedAt",
            "expiresAt",
        )

    def get_authorName(self, post):
        if post.author_name:
            return post.author_name

        if post.author_id:
            full_name = post.author.get_full_name().strip()
            return full_name or post.author.email

        return "Zespół Drively"


class DriverZonePostListResponseSerializer(serializers.Serializer):
    items = DriverZonePostSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)


class DriverZonePostKindSerializer(serializers.Serializer):
    value = serializers.CharField()
    label = serializers.CharField()


class DriverZonePostKindListSerializer(serializers.Serializer):
    items = DriverZonePostKindSerializer(many=True)


class DriverZonePostFilterOptionsSerializer(serializers.Serializer):
    licenseCategories = DriverZoneFilterOptionSerializer(
        source="license_categories",
        many=True,
    )
    cities = DriverZoneFilterOptionSerializer(many=True)
    tags = DriverZoneFilterOptionSerializer(many=True)


def get_driver_zone_kind_payload():
    return [{"value": kind.value, "label": kind.label} for kind in DriverZonePostKind]
