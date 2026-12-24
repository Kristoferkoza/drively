import copy

from django.core.exceptions import NON_FIELD_ERRORS, ValidationError as DjangoValidationError
from rest_framework import serializers
from rest_framework.fields import get_error_detail
from rest_framework.settings import api_settings

from apps.common.date_fields import BoundedDateTimeField
from apps.common.exceptions import StaleWrite, is_stale_write
from apps.licensing.models import LicenseCategory

from ..models import SchoolService, SchoolServiceFulfillmentType, SchoolServiceType
from ..service_pricing import MAX_SERVICE_QUANTITY, MAX_SERVICE_UNIT_PRICE

# The write body's keys and the model fields they set.
_MODEL_FIELDS = {
    "name": "name",
    "description": "description",
    "serviceType": "service_type",
    "fulfillmentType": "fulfillment_type",
    "courseAddonPrice": "course_addon_price",
    "standalonePrice": "standalone_price",
    "unitLabel": "unit_label",
    "minQuantity": "min_quantity",
    "maxQuantity": "max_quantity",
    "courseAddonDiscountRules": "course_addon_discount_rules",
    "standaloneDiscountRules": "standalone_discount_rules",
    "availableAsCourseAddon": "available_as_course_addon",
    "availableStandalone": "available_standalone",
    "isActive": "is_active",
    "sortOrder": "sort_order",
}
_API_KEYS = {model_field: key for key, model_field in _MODEL_FIELDS.items()} | {
    NON_FIELD_ERRORS: api_settings.NON_FIELD_ERRORS_KEY
}


def _apply_fields(service, validated_data):
    for input_key, model_field in _MODEL_FIELDS.items():
        if input_key in validated_data:
            setattr(service, model_field, validated_data[input_key])


class SchoolServiceManagementSerializer(serializers.ModelSerializer):
    serviceType = serializers.ChoiceField(source="service_type", choices=SchoolServiceType.choices)
    fulfillmentType = serializers.ChoiceField(
        source="fulfillment_type",
        choices=SchoolServiceFulfillmentType.choices,
    )
    categories = serializers.SerializerMethodField()
    courseAddonPrice = serializers.IntegerField(source="course_addon_price")
    standalonePrice = serializers.IntegerField(source="standalone_price")
    unitLabel = serializers.CharField(source="unit_label")
    minQuantity = serializers.IntegerField(source="min_quantity")
    maxQuantity = serializers.IntegerField(source="max_quantity")
    courseAddonDiscountRules = serializers.JSONField(source="course_addon_discount_rules")
    standaloneDiscountRules = serializers.JSONField(source="standalone_discount_rules")
    availableAsCourseAddon = serializers.BooleanField(source="available_as_course_addon")
    availableStandalone = serializers.BooleanField(source="available_standalone")
    isActive = serializers.BooleanField(source="is_active")
    sortOrder = serializers.IntegerField(source="sort_order")
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    class Meta:
        model = SchoolService
        fields = (
            "uuid",
            "name",
            "description",
            "serviceType",
            "fulfillmentType",
            "categories",
            "courseAddonPrice",
            "standalonePrice",
            "unitLabel",
            "minQuantity",
            "maxQuantity",
            "courseAddonDiscountRules",
            "standaloneDiscountRules",
            "availableAsCourseAddon",
            "availableStandalone",
            "isActive",
            "sortOrder",
            "createdAt",
            "updatedAt",
        )

    def get_categories(self, service) -> list[str]:
        return [category.code for category in service.categories.all()]


class SchoolServiceWriteSerializer(serializers.Serializer):
    name = serializers.CharField(required=True, max_length=160, allow_blank=False)
    description = serializers.CharField(
        required=False, max_length=500, allow_blank=True, default=""
    )
    serviceType = serializers.ChoiceField(
        choices=SchoolServiceType.choices,
        default=SchoolServiceType.OTHER,
    )
    fulfillmentType = serializers.ChoiceField(
        choices=SchoolServiceFulfillmentType.choices,
        default=SchoolServiceFulfillmentType.MANUAL_FULFILLMENT,
    )
    categories = serializers.ListField(
        child=serializers.CharField(max_length=16, allow_blank=False),
        required=False,
        default=list,
    )
    courseAddonPrice = serializers.IntegerField(
        required=False, min_value=0, max_value=MAX_SERVICE_UNIT_PRICE, default=0
    )
    standalonePrice = serializers.IntegerField(
        required=False, min_value=0, max_value=MAX_SERVICE_UNIT_PRICE, default=0
    )
    unitLabel = serializers.CharField(
        required=False, max_length=32, allow_blank=False, default="szt."
    )
    minQuantity = serializers.IntegerField(
        required=False, min_value=1, max_value=MAX_SERVICE_QUANTITY, default=1
    )
    maxQuantity = serializers.IntegerField(
        required=False, min_value=1, max_value=MAX_SERVICE_QUANTITY, default=1
    )
    # JSON arrays; the stubs only allow an object as a JSONField default.
    courseAddonDiscountRules = serializers.JSONField(required=False, default=list)  # type: ignore[arg-type]
    standaloneDiscountRules = serializers.JSONField(required=False, default=list)  # type: ignore[arg-type]
    availableAsCourseAddon = serializers.BooleanField(required=False, default=False)
    availableStandalone = serializers.BooleanField(required=False, default=True)
    isActive = serializers.BooleanField(required=False, default=True)
    sortOrder = serializers.IntegerField(required=False, min_value=0, max_value=255, default=0)
    expectedUpdatedAt = BoundedDateTimeField(required=False)

    def validate_categories(self, value):
        normalized_codes = []
        for raw_code in value:
            code = raw_code.strip().upper()
            if code in normalized_codes:
                raise serializers.ValidationError(
                    "Kategorie usługi muszą być unikalne.", code="duplicate_categories"
                )
            normalized_codes.append(code)

        categories = list(
            LicenseCategory.objects.filter(
                code__in=normalized_codes,
                is_active=True,
            ).order_by("display_order", "code")
        )
        found_codes = {category.code for category in categories}
        missing_codes = sorted(set(normalized_codes) - found_codes)
        if missing_codes:
            raise serializers.ValidationError(
                f"Nieprawidłowe kategorie prawa jazdy: {', '.join(missing_codes)}.",
                code="invalid_categories",
            )
        return categories

    def validate(self, attrs):
        if self.instance is not None and is_stale_write(
            attrs.get("expectedUpdatedAt"), self.instance.updated_at
        ):
            raise StaleWrite
        # The model's clean is the rule, run on a copy that a refusal leaves behind.
        candidate = copy.copy(self.instance) if self.instance is not None else SchoolService()
        _apply_fields(candidate, attrs)
        try:
            candidate.clean()
        except DjangoValidationError as exc:
            # Each entry keeps the code the model gave it; this one only fills a gap.
            raise serializers.ValidationError(
                {_API_KEYS[field]: details for field, details in get_error_detail(exc).items()},
                code="service_invalid",
            ) from exc

        self._validate_unique_name(attrs)
        return attrs

    def _validate_unique_name(self, attrs):
        name = attrs.get("name")
        if name is None:
            return

        queryset = SchoolService.objects.filter(
            school=self.context["school"],
            name__iexact=name.strip(),
        )
        if self.instance is not None:
            queryset = queryset.exclude(pk=self.instance.pk)
        if queryset.exists():
            raise serializers.ValidationError(
                {"name": "Usługa o tej nazwie już istnieje."}, code="service_name_taken"
            )

    def create(self, validated_data):
        categories = validated_data.pop("categories", [])
        service = SchoolService(school=self.context["school"])
        _apply_fields(service, validated_data)
        service.full_clean()
        service.save()
        service.categories.set(categories)
        return service

    def update(self, instance, validated_data):
        categories = validated_data.pop("categories", None)
        _apply_fields(instance, validated_data)
        instance.full_clean()
        instance.save()
        if categories is not None:
            instance.categories.set(categories)
        return instance
