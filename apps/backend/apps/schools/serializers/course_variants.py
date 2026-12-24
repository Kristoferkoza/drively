from django.utils import timezone
from rest_framework import serializers

from apps.common.date_fields import BoundedDateTimeField
from apps.common.exceptions import StaleWrite, is_stale_write

from ..models import CourseOfferVariantType, SchoolCourseVariant

PRICE_REQUIRED = "Podaj cenę większą od 0 zł."


class SchoolCourseVariantManagementSerializer(serializers.ModelSerializer):
    uuid = serializers.UUIDField(required=False)
    variantType = serializers.ChoiceField(
        source="variant_type",
        choices=CourseOfferVariantType.choices,
        default=CourseOfferVariantType.STANDARD,
    )
    theoryHours = serializers.IntegerField(
        source="theory_hours",
        min_value=0,
        max_value=255,
    )
    practiceHours = serializers.IntegerField(
        source="practice_hours",
        min_value=0,
        max_value=255,
    )
    sortOrder = serializers.IntegerField(
        source="sort_order",
        min_value=0,
        max_value=255,
        default=0,
    )
    isDefault = serializers.BooleanField(source="is_default", default=False)
    isActive = serializers.BooleanField(source="is_active", default=True)
    acceptsEnrollments = serializers.BooleanField(source="accepts_enrollments", default=True)
    updatedAt = serializers.DateTimeField(source="updated_at", read_only=True)

    class Meta:
        model = SchoolCourseVariant
        fields: tuple[str, ...] = (
            "uuid",
            "variantType",
            "name",
            "description",
            "price",
            "theoryHours",
            "practiceHours",
            "sortOrder",
            "isDefault",
            "isActive",
            "acceptsEnrollments",
            "updatedAt",
        )
        extra_kwargs = {
            "name": {"required": True, "allow_blank": False},
            "description": {"required": False, "allow_blank": True},
            "price": {"min_value": 1, "error_messages": {"min_value": PRICE_REQUIRED}},
        }

    def validate(self, attrs):
        # A partial write skips the missing fields of a nested variant, and a new one would then
        # take the model's defaults: no name and a price of 0 zł.
        if not attrs.get("uuid"):
            if "name" not in attrs:
                raise serializers.ValidationError(
                    {"name": "Podaj nazwę wariantu."}, code="name_required"
                )
            if "price" not in attrs:
                raise serializers.ValidationError({"price": PRICE_REQUIRED}, code="price_required")
        return attrs


# One variant at a time: the list-wide rules hold against the variants already stored, and a
# variant made the default takes the mark from the previous one instead of refusing.
class SchoolCourseVariantWriteSerializer(SchoolCourseVariantManagementSerializer):
    expectedUpdatedAt = BoundedDateTimeField(required=False)

    class Meta(SchoolCourseVariantManagementSerializer.Meta):
        fields = (*SchoolCourseVariantManagementSerializer.Meta.fields, "expectedUpdatedAt")

    def validate_name(self, value):
        siblings = self.context["offer"].variants.filter(name__iexact=value.strip())
        if self.instance is not None:
            siblings = siblings.exclude(pk=self.instance.pk)
        if siblings.exists():
            raise serializers.ValidationError(
                "Nazwy wariantów kursu muszą być unikalne.", code="duplicate_variant_names"
            )
        return value

    def validate(self, attrs):
        if self.instance is not None and is_stale_write(
            attrs.get("expectedUpdatedAt"), self.instance.updated_at
        ):
            raise StaleWrite
        attrs.pop("uuid", None)
        if self.instance is None and "price" not in attrs:
            raise serializers.ValidationError({"price": PRICE_REQUIRED}, code="price_required")
        return attrs

    def _take_default(self, validated_data):
        if not validated_data.get("is_default"):
            return
        others = self.context["offer"].variants.filter(is_default=True)
        if self.instance is not None:
            others = others.exclude(pk=self.instance.pk)
        # A queryset update skips auto_now, and the variant that lost the mark has changed.
        others.update(is_default=False, updated_at=timezone.now())

    def create(self, validated_data):
        validated_data.pop("expectedUpdatedAt", None)
        self._take_default(validated_data)
        return SchoolCourseVariant.objects.create(
            course_offer=self.context["offer"], **validated_data
        )

    def update(self, instance, validated_data):
        validated_data.pop("expectedUpdatedAt", None)
        self._take_default(validated_data)
        return super().update(instance, validated_data)
