from rest_framework import serializers

from apps.common.column_ceilings import INTEGER_CEILING, SMALL_INTEGER_CEILING
from apps.payments.choices import PaymentPromotionDiscountType
from apps.payments.models import PaymentPromotionCode
from apps.payments.selectors.catalog import get_price_by_code, get_product_by_code

from ..base import ActivationWindowSerializer


class PaymentAdminPromotionCodeSerializer(ActivationWindowSerializer):
    discountType = serializers.CharField(source="discount_type")
    discountPercent = serializers.DecimalField(
        source="discount_percent",
        max_digits=5,
        decimal_places=2,
        coerce_to_string=False,
    )
    discountAmount = serializers.IntegerField(source="discount_amount")
    minimumAmount = serializers.IntegerField(source="minimum_amount")
    requiresPurchase = serializers.BooleanField(source="requires_purchase")
    appliesToProductType = serializers.CharField(
        source="applies_to_product_type",
        allow_blank=True,
    )
    appliesToProductCode = serializers.SerializerMethodField()
    appliesToProductName = serializers.SerializerMethodField()
    appliesToPriceCode = serializers.SerializerMethodField()
    appliesToPriceLabel = serializers.SerializerMethodField()
    sourceType = serializers.CharField(source="source_type", allow_blank=True)
    sourceId = serializers.CharField(source="source_id", allow_blank=True)
    bonusProductCode = serializers.SerializerMethodField()
    bonusProductName = serializers.SerializerMethodField()
    bonusEntitlementCode = serializers.CharField(
        source="bonus_entitlement_code",
        allow_blank=True,
    )
    bonusEntitlementLabel = serializers.CharField(
        source="bonus_entitlement_label",
        allow_blank=True,
    )
    bonusDurationDays = serializers.IntegerField(
        source="bonus_duration_days",
        allow_null=True,
    )
    maxRedemptions = serializers.IntegerField(source="max_redemptions", allow_null=True)
    maxRedemptionsPerUser = serializers.IntegerField(source="max_redemptions_per_user")
    redeemedCount = serializers.IntegerField(source="redeemed_count")
    appliedRedemptionCount = serializers.SerializerMethodField()
    successfulRedemptionCount = serializers.SerializerMethodField()
    cancelledRedemptionCount = serializers.SerializerMethodField()

    class Meta:
        model = PaymentPromotionCode
        fields = (
            "uuid",
            "code",
            "name",
            "description",
            "discountType",
            "discountPercent",
            "discountAmount",
            "currency",
            "minimumAmount",
            "requiresPurchase",
            "appliesToProductType",
            "appliesToProductCode",
            "appliesToProductName",
            "appliesToPriceCode",
            "appliesToPriceLabel",
            "sourceType",
            "sourceId",
            "bonusProductCode",
            "bonusProductName",
            "bonusEntitlementCode",
            "bonusEntitlementLabel",
            "bonusDurationDays",
            "maxRedemptions",
            "maxRedemptionsPerUser",
            "redeemedCount",
            "appliedRedemptionCount",
            "successfulRedemptionCount",
            "cancelledRedemptionCount",
            "startsAt",
            "endsAt",
            "isActive",
            "createdAt",
            "updatedAt",
        )

    def get_appliesToProductCode(self, promotion_code) -> str:
        if promotion_code.applies_to_product_id is None:
            return ""
        return promotion_code.applies_to_product.code

    def get_appliesToProductName(self, promotion_code) -> str:
        if promotion_code.applies_to_product_id is None:
            return ""
        return promotion_code.applies_to_product.name

    def get_appliesToPriceCode(self, promotion_code) -> str:
        if promotion_code.applies_to_price_id is None:
            return ""
        return promotion_code.applies_to_price.code

    def get_appliesToPriceLabel(self, promotion_code) -> str:
        if promotion_code.applies_to_price_id is None:
            return ""
        return promotion_code.applies_to_price.label

    def get_bonusProductCode(self, promotion_code) -> str:
        if promotion_code.bonus_product_id is None:
            return ""
        return promotion_code.bonus_product.code

    def get_bonusProductName(self, promotion_code) -> str:
        if promotion_code.bonus_product_id is None:
            return ""
        return promotion_code.bonus_product.name

    def get_appliedRedemptionCount(self, promotion_code) -> int:
        return promotion_code.redemptions.filter(status="APPLIED").count()

    def get_successfulRedemptionCount(self, promotion_code) -> int:
        return promotion_code.redemptions.filter(status="REDEEMED").count()

    def get_cancelledRedemptionCount(self, promotion_code) -> int:
        return promotion_code.redemptions.filter(status="CANCELLED").count()


class PaymentAdminPromotionCodeWriteSerializer(serializers.ModelSerializer):
    discountType = serializers.ChoiceField(
        source="discount_type",
        choices=PaymentPromotionDiscountType.choices,
        required=False,
    )
    discountPercent = serializers.DecimalField(
        source="discount_percent",
        max_digits=5,
        decimal_places=2,
        required=False,
        coerce_to_string=False,
    )
    discountAmount = serializers.IntegerField(
        source="discount_amount",
        required=False,
        min_value=0,
        max_value=INTEGER_CEILING,
    )
    minimumAmount = serializers.IntegerField(
        source="minimum_amount",
        required=False,
        min_value=0,
        max_value=INTEGER_CEILING,
    )
    requiresPurchase = serializers.BooleanField(source="requires_purchase", required=False)
    appliesToProductType = serializers.CharField(
        source="applies_to_product_type",
        max_length=40,
        required=False,
        allow_blank=True,
    )
    appliesToProductCode = serializers.CharField(
        required=False,
        allow_blank=True,
        write_only=True,
    )
    appliesToPriceCode = serializers.CharField(
        required=False,
        allow_blank=True,
        write_only=True,
    )
    sourceType = serializers.CharField(
        source="source_type", max_length=60, required=False, allow_blank=True
    )
    sourceId = serializers.CharField(
        source="source_id", max_length=120, required=False, allow_blank=True
    )
    bonusProductCode = serializers.CharField(required=False, allow_blank=True, write_only=True)
    bonusEntitlementCode = serializers.CharField(
        source="bonus_entitlement_code",
        max_length=160,
        required=False,
        allow_blank=True,
    )
    bonusEntitlementLabel = serializers.CharField(
        source="bonus_entitlement_label",
        max_length=160,
        required=False,
        allow_blank=True,
    )
    bonusDurationDays = serializers.IntegerField(
        source="bonus_duration_days",
        required=False,
        min_value=1,
        max_value=SMALL_INTEGER_CEILING,
        allow_null=True,
    )
    maxRedemptions = serializers.IntegerField(
        source="max_redemptions",
        required=False,
        min_value=1,
        max_value=INTEGER_CEILING,
        allow_null=True,
    )
    maxRedemptionsPerUser = serializers.IntegerField(
        source="max_redemptions_per_user",
        required=False,
        min_value=1,
        max_value=SMALL_INTEGER_CEILING,
    )
    startsAt = serializers.DateTimeField(source="starts_at", required=False)
    endsAt = serializers.DateTimeField(source="ends_at", required=False, allow_null=True)
    isActive = serializers.BooleanField(source="is_active", required=False)

    class Meta:
        model = PaymentPromotionCode
        fields = (
            "code",
            "name",
            "description",
            "discountType",
            "discountPercent",
            "discountAmount",
            "currency",
            "minimumAmount",
            "requiresPurchase",
            "appliesToProductType",
            "appliesToProductCode",
            "appliesToPriceCode",
            "sourceType",
            "sourceId",
            "bonusProductCode",
            "bonusEntitlementCode",
            "bonusEntitlementLabel",
            "bonusDurationDays",
            "maxRedemptions",
            "maxRedemptionsPerUser",
            "startsAt",
            "endsAt",
            "isActive",
        )
        extra_kwargs = {
            "code": {"required": True},
            "name": {"required": True},
            "description": {"required": False, "allow_blank": True},
            "currency": {"required": False},
        }

    def validate_code(self, value: str) -> str:
        normalized = value.strip().upper()
        if not normalized:
            raise serializers.ValidationError(
                "Kod promocji nie może być pusty.", code="promotion_code_blank"
            )
        return normalized

    def validate(self, attrs):
        attrs = super().validate(attrs)
        ends_at = attrs.get("ends_at")
        if "starts_at" in attrs and ends_at is not None and ends_at <= attrs["starts_at"]:
            raise serializers.ValidationError(
                {"endsAt": ["Data końca musi być późniejsza niż data startu."]},
                code="ends_before_starts",
            )

        product_code = str(self.initial_data.get("appliesToProductCode", "") or "").strip()
        price_code = str(self.initial_data.get("appliesToPriceCode", "") or "").strip()
        bonus_product_code = str(self.initial_data.get("bonusProductCode", "") or "").strip()
        attrs.pop("appliesToProductCode", None)
        attrs.pop("appliesToPriceCode", None)
        attrs.pop("bonusProductCode", None)

        if product_code:
            product = get_product_by_code(product_code)
            if product is None:
                raise serializers.ValidationError(
                    {"appliesToProductCode": ["Nie znaleziono produktu płatniczego."]},
                    code="product_not_found",
                )
            attrs["applies_to_product"] = product
        elif "appliesToProductCode" in self.initial_data:
            attrs["applies_to_product"] = None

        if price_code:
            price = get_price_by_code(price_code)
            if price is None:
                raise serializers.ValidationError(
                    {"appliesToPriceCode": ["Nie znaleziono ceny płatniczej."]},
                    code="price_not_found",
                )
            attrs["applies_to_price"] = price
        elif "appliesToPriceCode" in self.initial_data:
            attrs["applies_to_price"] = None

        if bonus_product_code:
            bonus_product = get_product_by_code(bonus_product_code)
            if bonus_product is None:
                raise serializers.ValidationError(
                    {"bonusProductCode": ["Nie znaleziono produktu bonusowego."]},
                    code="bonus_product_not_found",
                )
            attrs["bonus_product"] = bonus_product
        elif "bonusProductCode" in self.initial_data:
            attrs["bonus_product"] = None

        return attrs

    def update(self, instance, validated_data):
        validated_data.pop("code", None)
        return super().update(instance, validated_data)
