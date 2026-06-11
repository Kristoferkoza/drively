from rest_framework import generics, serializers, status
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response

from .choices import PaymentPromotionDiscountType
from .models import (
    PaymentPrice,
    PaymentProduct,
    PaymentPromotionCode,
    PaymentPromotionRedemption,
)
from .serializers import PaymentPromotionRedemptionSerializer


PAYMENT_ADMIN_DEFAULT_LIST_LIMIT = 50
PAYMENT_ADMIN_MAX_LIST_LIMIT = 200


def get_payment_admin_list_limit(request) -> int:
    try:
        raw_limit = int(request.query_params.get("limit", PAYMENT_ADMIN_DEFAULT_LIST_LIMIT))
    except (TypeError, ValueError):
        return PAYMENT_ADMIN_DEFAULT_LIST_LIMIT
    return max(1, min(raw_limit, PAYMENT_ADMIN_MAX_LIST_LIMIT))


def filter_queryset_by_param(queryset, request, *, param: str, field: str):
    value = request.query_params.get(param)
    if value:
        return queryset.filter(**{field: value})
    return queryset


class PaymentAdminPromotionRedemptionSerializer(PaymentPromotionRedemptionSerializer):
    userEmail = serializers.EmailField(source="user.email", read_only=True)
    checkoutProviderReference = serializers.SerializerMethodField()

    class Meta(PaymentPromotionRedemptionSerializer.Meta):
        fields = PaymentPromotionRedemptionSerializer.Meta.fields + (
            "userEmail",
            "checkoutProviderReference",
        )

    def get_checkoutProviderReference(self, redemption):
        if redemption.checkout_session_id is None:
            return ""
        return redemption.checkout_session.provider_reference


class PaymentAdminPromotionCodeSerializer(serializers.ModelSerializer):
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
    startsAt = serializers.DateTimeField(source="starts_at")
    endsAt = serializers.DateTimeField(source="ends_at", allow_null=True)
    isActive = serializers.BooleanField(source="is_active")
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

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

    def get_appliesToProductCode(self, promotion_code):
        if promotion_code.applies_to_product_id is None:
            return ""
        return promotion_code.applies_to_product.code

    def get_appliesToProductName(self, promotion_code):
        if promotion_code.applies_to_product_id is None:
            return ""
        return promotion_code.applies_to_product.name

    def get_appliesToPriceCode(self, promotion_code):
        if promotion_code.applies_to_price_id is None:
            return ""
        return promotion_code.applies_to_price.code

    def get_appliesToPriceLabel(self, promotion_code):
        if promotion_code.applies_to_price_id is None:
            return ""
        return promotion_code.applies_to_price.label

    def get_bonusProductCode(self, promotion_code):
        if promotion_code.bonus_product_id is None:
            return ""
        return promotion_code.bonus_product.code

    def get_bonusProductName(self, promotion_code):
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
    )
    minimumAmount = serializers.IntegerField(
        source="minimum_amount",
        required=False,
        min_value=0,
    )
    requiresPurchase = serializers.BooleanField(source="requires_purchase", required=False)
    appliesToProductType = serializers.CharField(
        source="applies_to_product_type",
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
    sourceType = serializers.CharField(source="source_type", required=False, allow_blank=True)
    sourceId = serializers.CharField(source="source_id", required=False, allow_blank=True)
    bonusProductCode = serializers.CharField(required=False, allow_blank=True, write_only=True)
    bonusEntitlementCode = serializers.CharField(
        source="bonus_entitlement_code",
        required=False,
        allow_blank=True,
    )
    bonusEntitlementLabel = serializers.CharField(
        source="bonus_entitlement_label",
        required=False,
        allow_blank=True,
    )
    bonusDurationDays = serializers.IntegerField(
        source="bonus_duration_days",
        required=False,
        min_value=1,
        allow_null=True,
    )
    maxRedemptions = serializers.IntegerField(
        source="max_redemptions",
        required=False,
        min_value=1,
        allow_null=True,
    )
    maxRedemptionsPerUser = serializers.IntegerField(
        source="max_redemptions_per_user",
        required=False,
        min_value=1,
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
            raise serializers.ValidationError("Kod promocji nie może być pusty.")
        return normalized

    def validate(self, attrs):
        attrs = super().validate(attrs)
        if "ends_at" in attrs and "starts_at" in attrs:
            if attrs["ends_at"] is not None and attrs["ends_at"] <= attrs["starts_at"]:
                raise serializers.ValidationError(
                    {"endsAt": ["Data końca musi być późniejsza niż data startu."]}
                )

        product_code = str(self.initial_data.get("appliesToProductCode", "") or "").strip()
        price_code = str(self.initial_data.get("appliesToPriceCode", "") or "").strip()
        bonus_product_code = str(self.initial_data.get("bonusProductCode", "") or "").strip()
        attrs.pop("appliesToProductCode", None)
        attrs.pop("appliesToPriceCode", None)
        attrs.pop("bonusProductCode", None)

        if product_code:
            product = PaymentProduct.objects.filter(code=product_code).first()
            if product is None:
                raise serializers.ValidationError(
                    {"appliesToProductCode": ["Nie znaleziono produktu płatniczego."]}
                )
            attrs["applies_to_product"] = product
        elif "appliesToProductCode" in self.initial_data:
            attrs["applies_to_product"] = None

        if price_code:
            price = PaymentPrice.objects.filter(code=price_code).first()
            if price is None:
                raise serializers.ValidationError(
                    {"appliesToPriceCode": ["Nie znaleziono ceny płatniczej."]}
                )
            attrs["applies_to_price"] = price
        elif "appliesToPriceCode" in self.initial_data:
            attrs["applies_to_price"] = None

        if bonus_product_code:
            bonus_product = PaymentProduct.objects.filter(code=bonus_product_code).first()
            if bonus_product is None:
                raise serializers.ValidationError(
                    {"bonusProductCode": ["Nie znaleziono produktu bonusowego."]}
                )
            attrs["bonus_product"] = bonus_product
        elif "bonusProductCode" in self.initial_data:
            attrs["bonus_product"] = None

        return attrs

    def update(self, instance, validated_data):
        validated_data.pop("code", None)
        return super().update(instance, validated_data)


class PaymentAdminPromotionCodeListCreateView(generics.ListCreateAPIView):
    permission_classes = (IsAdminUser,)

    def get_serializer_class(self):
        if self.request.method == "POST":
            return PaymentAdminPromotionCodeWriteSerializer
        return PaymentAdminPromotionCodeSerializer

    def get_queryset(self):
        queryset = (
            PaymentPromotionCode.objects.select_related(
                "applies_to_product",
                "applies_to_price",
                "bonus_product",
            )
            .prefetch_related("redemptions")
            .order_by("code")
        )
        is_active = self.request.query_params.get("isActive")
        if is_active == "true":
            queryset = queryset.filter(is_active=True)
        elif is_active == "false":
            queryset = queryset.filter(is_active=False)
        code = self.request.query_params.get("code")
        if code:
            queryset = queryset.filter(code__icontains=code.strip().upper())
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="discountType",
            field="discount_type",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="productType",
            field="applies_to_product_type",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="sourceType",
            field="source_type",
        )
        return queryset[: get_payment_admin_list_limit(self.request)]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        promotion_code = serializer.save()
        response_serializer = PaymentAdminPromotionCodeSerializer(promotion_code)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


class PaymentAdminPromotionCodeDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = (IsAdminUser,)
    lookup_field = "uuid"
    lookup_url_kwarg = "promotion_uuid"

    def get_serializer_class(self):
        if self.request.method in ("PUT", "PATCH"):
            return PaymentAdminPromotionCodeWriteSerializer
        return PaymentAdminPromotionCodeSerializer

    def get_queryset(self):
        return PaymentPromotionCode.objects.select_related(
            "applies_to_product",
            "applies_to_price",
            "bonus_product",
        ).prefetch_related("redemptions")

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        promotion_code = serializer.save()
        response_serializer = PaymentAdminPromotionCodeSerializer(promotion_code)
        return Response(response_serializer.data)


class PaymentAdminPromotionRedemptionListView(generics.ListAPIView):
    permission_classes = (IsAdminUser,)
    serializer_class = PaymentAdminPromotionRedemptionSerializer

    def get_queryset(self):
        queryset = (
            PaymentPromotionRedemption.objects.select_related(
                "promotion_code",
                "user",
                "checkout_session",
                "bonus_entitlement",
            )
            .order_by("-created_at")
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="status",
            field="status",
        )
        promotion_code = self.request.query_params.get("promotionCode")
        if promotion_code:
            queryset = queryset.filter(
                promotion_code__code__icontains=promotion_code.strip().upper()
            )
        user_email = self.request.query_params.get("userEmail")
        if user_email:
            queryset = queryset.filter(user__email__icontains=user_email)
        return queryset[: get_payment_admin_list_limit(self.request)]
