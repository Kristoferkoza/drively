from rest_framework import serializers

from apps.common.column_ceilings import INTEGER_CEILING
from apps.common.date_fields import BoundedDateTimeField
from apps.common.exceptions import StaleWrite, is_stale_write
from apps.licensing.models import LicenseCategory
from apps.schools.service_pricing import normalize_school_service_discount_rules

from ..models import SchoolService, SchoolServiceFulfillmentType, SchoolServiceType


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
        return list(
            service.categories.order_by("display_order", "code").values_list("code", flat=True)
        )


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
        required=False, min_value=0, max_value=INTEGER_CEILING, default=0
    )
    standalonePrice = serializers.IntegerField(
        required=False, min_value=0, max_value=INTEGER_CEILING, default=0
    )
    unitLabel = serializers.CharField(
        required=False, max_length=32, allow_blank=False, default="szt."
    )
    minQuantity = serializers.IntegerField(required=False, min_value=1, max_value=100, default=1)
    maxQuantity = serializers.IntegerField(required=False, min_value=1, max_value=100, default=1)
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
        instance = self.instance
        min_quantity = attrs.get(
            "minQuantity",
            instance.min_quantity if instance is not None else 1,
        )
        max_quantity = attrs.get(
            "maxQuantity",
            instance.max_quantity if instance is not None else 1,
        )
        if max_quantity < min_quantity:
            raise serializers.ValidationError(
                {"maxQuantity": "Maksymalna ilość nie może być mniejsza od minimalnej."},
                code="max_below_min_quantity",
            )

        available_as_course_addon = attrs.get(
            "availableAsCourseAddon",
            instance.available_as_course_addon if instance is not None else False,
        )
        available_standalone = attrs.get(
            "availableStandalone",
            instance.available_standalone if instance is not None else True,
        )
        if not available_as_course_addon and not available_standalone:
            raise serializers.ValidationError(
                "Usługa musi być dostępna jako dodatek do kursu albo jako osobny zakup.",
                code="purchase_context_required",
            )

        course_addon_price = attrs.get(
            "courseAddonPrice",
            instance.course_addon_price if instance is not None else 0,
        )
        standalone_price = attrs.get(
            "standalonePrice",
            instance.standalone_price if instance is not None else 0,
        )
        price_errors = {}
        if course_addon_price < 0:
            price_errors["courseAddonPrice"] = "Cena dodatku do kursu nie może być ujemna."
        if available_standalone and standalone_price <= 0:
            price_errors["standalonePrice"] = (
                "Cena osobnego zakupu musi być dodatnia dla aktywnego kontekstu sprzedaży."
            )
        if price_errors:
            raise serializers.ValidationError(price_errors, code="price_invalid")

        course_addon_discount_rules = attrs.get(
            "courseAddonDiscountRules",
            instance.course_addon_discount_rules if instance is not None else [],
        )
        standalone_discount_rules = attrs.get(
            "standaloneDiscountRules",
            instance.standalone_discount_rules if instance is not None else [],
        )
        normalized_course_addon_discount_rules = self._validate_discount_rules(
            course_addon_discount_rules,
            max_quantity,
            field_name="courseAddonDiscountRules",
        )
        normalized_standalone_discount_rules = self._validate_discount_rules(
            standalone_discount_rules,
            max_quantity,
            field_name="standaloneDiscountRules",
        )
        if "courseAddonDiscountRules" in attrs:
            attrs["courseAddonDiscountRules"] = normalized_course_addon_discount_rules
        if "standaloneDiscountRules" in attrs:
            attrs["standaloneDiscountRules"] = normalized_standalone_discount_rules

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

    @staticmethod
    def _validate_discount_rules(discount_rules, max_quantity, *, field_name: str):
        normalized_rules, error = normalize_school_service_discount_rules(
            discount_rules,
            max_quantity,
        )
        if error:
            raise serializers.ValidationError({field_name: error}, code="service_field_invalid")
        return normalized_rules

    def _apply_fields(self, service, validated_data):
        field_map = {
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
        for input_key, model_field in field_map.items():
            if input_key in validated_data:
                setattr(service, model_field, validated_data[input_key])

    def create(self, validated_data):
        categories = validated_data.pop("categories", [])
        service = SchoolService(school=self.context["school"])
        self._apply_fields(service, validated_data)
        service.full_clean()
        service.save()
        service.categories.set(categories)
        return service

    def update(self, instance, validated_data):
        categories = validated_data.pop("categories", None)
        self._apply_fields(instance, validated_data)
        instance.full_clean()
        instance.save()
        if categories is not None:
            instance.categories.set(categories)
        return instance
