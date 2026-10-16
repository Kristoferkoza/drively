from django.utils import timezone
from rest_framework import serializers

from apps.common.column_ceilings import INTEGER_CEILING
from apps.common.date_fields import BoundedDateField, BoundedDateTimeField
from apps.common.exceptions import StaleWrite, is_stale_write
from apps.licensing.models import LicenseCategory
from apps.licensing.services import get_minimum_course_hours

from ..models import (
    CourseOfferPriceSource,
    CourseOfferScopeItem,
    CourseOfferVariantType,
    SchoolCourseOffer,
    SchoolCourseOfferScope,
    SchoolCourseVariant,
)
from ..presenters.users import get_user_display_name
from ..selectors.course_offers import count_taken_seats
from ..services.offer_verification import (
    clear_offer_verification,
    collect_verification_reset_fields,
    is_offer_comparable,
    sync_offer_scope,
)

PRICE_REQUIRED = "Podaj cenę większą od 0 zł."


class SchoolCourseOfferScopeSerializer(serializers.ModelSerializer):
    itemLabel = serializers.CharField(source="get_item_display")
    isIncluded = serializers.BooleanField(source="is_included")

    class Meta:
        model = SchoolCourseOfferScope
        fields = ("uuid", "item", "itemLabel", "isIncluded", "note")


class SchoolCourseOfferScopeWriteSerializer(serializers.Serializer):
    item = serializers.ChoiceField(choices=CourseOfferScopeItem.choices)
    isIncluded = serializers.BooleanField()
    note = serializers.CharField(required=False, allow_blank=True, max_length=255)

    def to_internal_value(self, data):
        value = super().to_internal_value(data)
        return {
            "item": value["item"],
            "is_included": value["isIncluded"],
            "note": value.get("note", ""),
        }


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
        # A new variant sent without a price would take the model's default of 0 zł.
        if not attrs.get("uuid") and "price" not in attrs:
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


class SchoolCourseOfferManagementSerializer(serializers.ModelSerializer):
    category = serializers.CharField(source="category.code")
    categoryName = serializers.CharField(source="category.name")
    basePrice = serializers.IntegerField(source="base_price")
    theoryHours = serializers.IntegerField(source="theory_hours")
    practiceHours = serializers.IntegerField(source="practice_hours")
    installmentsAvailable = serializers.BooleanField(source="installments_available")
    isActive = serializers.BooleanField(source="is_active")
    acceptsEnrollments = serializers.BooleanField(source="accepts_enrollments")
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")
    variants = SchoolCourseVariantManagementSerializer(many=True)
    priceSource = serializers.CharField(source="price_source", allow_blank=True)
    priceSourceLabel = serializers.SerializerMethodField()
    nextCourseStart = serializers.DateField(source="next_course_start", allow_null=True)
    verifiedAt = serializers.DateTimeField(source="verified_at", allow_null=True)
    verifiedByName = serializers.SerializerMethodField()
    isVerified = serializers.BooleanField(source="is_verified")
    # Whether the offer may be put side by side with another one, sent rather
    # than recomputed: three conditions decide it, and a client re-deriving them
    # drifts from the search that actually answers.
    isComparable = serializers.SerializerMethodField()
    scopeItems = SchoolCourseOfferScopeSerializer(source="scope_items", many=True)
    # The school sets the capacity; the taken count is read from the
    # enrollments, so the panel cannot show a figure the checkout disagrees with.
    seatCapacity = serializers.IntegerField(source="seat_capacity", allow_null=True)
    takenSeats = serializers.SerializerMethodField()

    class Meta:
        model = SchoolCourseOffer
        fields = (
            "uuid",
            "name",
            "category",
            "categoryName",
            "basePrice",
            "theoryHours",
            "practiceHours",
            "installmentsAvailable",
            "isActive",
            "acceptsEnrollments",
            "variants",
            "priceSource",
            "priceSourceLabel",
            "nextCourseStart",
            "verifiedAt",
            "verifiedByName",
            "isVerified",
            "isComparable",
            "scopeItems",
            "seatCapacity",
            "takenSeats",
            "createdAt",
            "updatedAt",
        )

    def get_takenSeats(self, offer) -> int:
        taken = getattr(offer, "taken_seats", None)
        return taken if taken is not None else count_taken_seats(offer)

    def get_priceSourceLabel(self, offer) -> str:
        if not offer.price_source:
            return ""
        return CourseOfferPriceSource(offer.price_source).label

    def get_isComparable(self, offer) -> bool:
        return is_offer_comparable(offer)

    def get_verifiedByName(self, offer) -> str:
        if offer.verified_by_id is None:
            return ""
        return get_user_display_name(offer.verified_by)


class SchoolCourseOfferWriteSerializer(serializers.Serializer):
    category = serializers.CharField(required=True)
    # Required like a variant's name; a PATCH that leaves it out keeps the stored one.
    name = serializers.CharField(max_length=255)
    # An offer at 0 zł reads as free and enrolled people for nothing; a PATCH may leave it out.
    basePrice = serializers.IntegerField(
        min_value=1,
        max_value=INTEGER_CEILING,
        error_messages={"min_value": PRICE_REQUIRED, "required": PRICE_REQUIRED},
    )
    # Left out, they take the category's regulation minimum on create.
    theoryHours = serializers.IntegerField(required=False, min_value=0, max_value=255)
    practiceHours = serializers.IntegerField(required=False, min_value=0, max_value=255)
    installmentsAvailable = serializers.BooleanField(required=False, default=True)
    isActive = serializers.BooleanField(required=False, default=True)
    acceptsEnrollments = serializers.BooleanField(required=False, default=True)
    variants = SchoolCourseVariantManagementSerializer(many=True, required=False)
    priceSource = serializers.ChoiceField(
        choices=CourseOfferPriceSource.choices,
        required=False,
        allow_blank=True,
    )
    nextCourseStart = BoundedDateField(required=False, allow_null=True)
    seatCapacity = serializers.IntegerField(
        required=False,
        allow_null=True,
        min_value=1,
        max_value=500,
    )
    scopeItems = SchoolCourseOfferScopeWriteSerializer(many=True, required=False)
    expectedUpdatedAt = BoundedDateTimeField(required=False)

    def validate_category(self, value):
        category_code = value.strip().upper()
        try:
            return LicenseCategory.objects.get(code=category_code, is_active=True)
        except LicenseCategory.DoesNotExist as exc:
            raise serializers.ValidationError(
                "Nieprawidłowa kategoria prawa jazdy.", code="invalid_category"
            ) from exc

    def validate_variants(self, value):
        default_count = sum(1 for variant in value if variant.get("is_default"))
        if default_count > 1:
            raise serializers.ValidationError(
                "Tylko jeden wariant kursu może być oznaczony jako domyślny.",
                code="multiple_default_variants",
            )
        names = [variant["name"].strip().lower() for variant in value]
        if len(names) != len(set(names)):
            raise serializers.ValidationError(
                "Nazwy wariantów kursu muszą być unikalne.", code="duplicate_variant_names"
            )
        return value

    def validate(self, attrs):
        if self.instance is not None and is_stale_write(
            attrs.get("expectedUpdatedAt"), self.instance.updated_at
        ):
            raise StaleWrite
        school = self.context["school"]
        category = attrs.get("category")
        if category is not None:
            queryset = SchoolCourseOffer.objects.filter(school=school, category=category)
            if self.instance is not None:
                queryset = queryset.exclude(pk=self.instance.pk)
            if queryset.exists():
                raise serializers.ValidationError(
                    {"category": "Oferta dla tej kategorii już istnieje."},
                    code="offer_already_exists",
                )
        return attrs

    @staticmethod
    def _sync_variants(offer, variants_data):
        if variants_data is None:
            return

        if any(variant_data.get("is_default") for variant_data in variants_data):
            offer.variants.update(is_default=False)

        seen_ids = []
        for variant_data in variants_data:
            variant_uuid = variant_data.pop("uuid", None)
            if variant_uuid:
                variant = offer.variants.filter(uuid=variant_uuid).first()
                if variant is None:
                    raise serializers.ValidationError(
                        {"variants": "Nie znaleziono wariantu kursu do edycji."},
                        code="variant_not_found",
                    )
                for field, value in variant_data.items():
                    setattr(variant, field, value)
                variant.save()
            else:
                variant = SchoolCourseVariant.objects.create(
                    course_offer=offer,
                    **variant_data,
                )
            seen_ids.append(variant.uuid)

        offer.variants.exclude(uuid__in=seen_ids).delete()

    def create(self, validated_data):
        variants_data = validated_data.pop("variants", None)
        scope_items_data = validated_data.pop("scopeItems", None)
        school = self.context["school"]
        category = validated_data.pop("category")
        minimum_theory, minimum_practice = get_minimum_course_hours(category.code)
        offer = SchoolCourseOffer.objects.create(
            school=school,
            category=category,
            name=validated_data.get("name", ""),
            base_price=validated_data["basePrice"],
            theory_hours=validated_data.get("theoryHours", minimum_theory),
            practice_hours=validated_data.get("practiceHours", minimum_practice),
            installments_available=validated_data.get("installmentsAvailable", True),
            is_active=validated_data.get("isActive", True),
            accepts_enrollments=validated_data.get("acceptsEnrollments", True),
            price_source=validated_data.get("priceSource", ""),
            next_course_start=validated_data.get("nextCourseStart"),
            seat_capacity=validated_data.get("seatCapacity"),
        )
        self._sync_variants(offer, variants_data)
        # A brand new offer is unverified by construction - the model defaults
        # say so, and nothing here may pretend otherwise.
        sync_offer_scope(offer, scope_items_data)
        return offer

    def update(self, instance, validated_data):
        variants_data = validated_data.pop("variants", None)
        scope_items_data = validated_data.pop("scopeItems", None)
        category = validated_data.pop("category", None)
        if category is not None:
            instance.category = category

        field_map = {
            "name": "name",
            "basePrice": "base_price",
            "theoryHours": "theory_hours",
            "practiceHours": "practice_hours",
            "installmentsAvailable": "installments_available",
            "isActive": "is_active",
            "acceptsEnrollments": "accepts_enrollments",
            "priceSource": "price_source",
            "nextCourseStart": "next_course_start",
            # Deliberately outside the verification reset: a seat
            # count moves with every sale, so tying the badge to it would clear
            # the verification of an offer whose facts nobody touched.
            "seatCapacity": "seat_capacity",
        }
        incoming = {
            model_field: validated_data[input_key]
            for input_key, model_field in field_map.items()
            if input_key in validated_data
        }
        # Compared BEFORE assignment: afterwards the old value is gone and the
        # edit looks like no change at all.
        changed_verified_fields = collect_verification_reset_fields(instance, incoming)
        for model_field, value in incoming.items():
            setattr(instance, model_field, value)

        # Answering a scope question is an edit to a compared field too, even
        # though it lives in another table.
        if scope_items_data is not None:
            changed_verified_fields.append("scope_items")
        if changed_verified_fields:
            clear_offer_verification(instance)

        instance.save()
        self._sync_variants(instance, variants_data)
        sync_offer_scope(instance, scope_items_data)
        return instance
