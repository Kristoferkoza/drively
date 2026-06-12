from rest_framework import serializers

from apps.driver_zone.choices import (
    DriverZoneCommercialLabel,
    DriverZoneCourseStage,
    DriverZoneLearningCategory,
    DriverZoneMaterialDifficultyLevel,
    DriverZoneMaterialPriceType,
    DriverZoneMaterialType,
)
from apps.driver_zone.validators import validate_driver_zone_submission_policy

from .submission_tags import DriverZoneSubmissionTagMixin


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
    materialType = serializers.ChoiceField(
        source="material_type",
        choices=DriverZoneMaterialType.choices,
    )
    learningCategory = serializers.ChoiceField(
        source="learning_category",
        choices=DriverZoneLearningCategory.choices,
    )
    courseStage = serializers.ChoiceField(
        source="course_stage",
        choices=DriverZoneCourseStage.choices,
    )
    priceType = serializers.ChoiceField(
        source="price_type",
        choices=DriverZoneMaterialPriceType.choices,
    )
    materialDifficultyLevel = serializers.ChoiceField(
        source="material_difficulty_level",
        choices=DriverZoneMaterialDifficultyLevel.choices,
    )
    estimatedLearningMinutes = serializers.IntegerField(
        source="estimated_learning_minutes",
        min_value=5,
        max_value=600,
    )
    learningGoal = serializers.CharField(
        source="learning_goal",
        max_length=300,
        trim_whitespace=True,
    )
    practiceTasks = serializers.CharField(
        source="practice_tasks",
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    recommendedAfterProblem = serializers.CharField(
        source="recommended_after_problem",
        max_length=250,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    priceAmount = serializers.DecimalField(
        source="price_amount",
        max_digits=8,
        decimal_places=2,
        allow_null=True,
        required=False,
    )
    priceCurrency = serializers.CharField(
        source="price_currency",
        max_length=3,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    purchaseUrl = serializers.URLField(
        source="purchase_url",
        allow_blank=True,
        required=False,
    )
    isDrivelyIntermediated = serializers.BooleanField(
        source="is_drively_intermediated",
        required=False,
    )
    commercialLabel = serializers.ChoiceField(
        source="commercial_label",
        choices=DriverZoneCommercialLabel.choices,
        allow_blank=True,
        required=False,
    )
    authorRole = serializers.CharField(
        source="author_role",
        max_length=120,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    authorCity = serializers.CharField(
        source="author_city",
        max_length=120,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    authorSchoolName = serializers.CharField(
        source="author_school_name",
        max_length=150,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    authorUrl = serializers.URLField(
        source="author_url",
        allow_blank=True,
        required=False,
    )
    authorBio = serializers.CharField(
        source="author_bio",
        max_length=500,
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

    def validate_learning_goal(self, value):
        if len(value) < 20:
            raise serializers.ValidationError(
                "Cel materiału musi mieć co najmniej 20 znaków."
            )
        return value

    def validate(self, attrs):
        price_type = attrs.get("price_type")
        price_amount = attrs.get("price_amount")
        purchase_url = attrs.get("purchase_url", "")

        price_currency = attrs.get("price_currency", "").upper()

        if price_type == DriverZoneMaterialPriceType.FREE:
            attrs["price_amount"] = None
            attrs["price_currency"] = price_currency or "PLN"
            attrs["purchase_url"] = purchase_url
        elif price_amount is None:
            raise serializers.ValidationError(
                {"priceAmount": ["Podaj cenę materiału płatnego albo freemium."]}
            )
        else:
            attrs["price_currency"] = price_currency or "PLN"

        validate_driver_zone_submission_policy(
            text_fields=[
                ("title", "Tytuł", attrs.get("title", "")),
                ("excerpt", "Krótki opis", attrs.get("excerpt", "")),
                ("content", "Pełniejszy opis materiału", attrs.get("content", "")),
                ("learningGoal", "Cel materiału", attrs.get("learning_goal", "")),
                ("practiceTasks", "Zadania po materiale", attrs.get("practice_tasks", "")),
                (
                    "recommendedAfterProblem",
                    "Polecaj po problemie",
                    attrs.get("recommended_after_problem", ""),
                ),
                ("authorBio", "Bio autora", attrs.get("author_bio", "")),
            ],
            url_fields=[
                ("externalUrl", "Link do materiału", attrs.get("external_url", "")),
                ("purchaseUrl", "Link do zakupu lub oferty", purchase_url),
                ("authorUrl", "Link do autora", attrs.get("author_url", "")),
            ],
        )

        return attrs
