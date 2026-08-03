from rest_framework import serializers

from apps.driver_zone.choices import (
    DriverZoneMaterialPriceType,
    DriverZonePostKind,
    DriverZonePostStatus,
)
from apps.driver_zone.models import DriverZonePost

from ..checkouts import (
    create_checkout_session_for_price,
    create_driver_zone_material_checkout,
    create_school_service_checkout,
)
from ..choices import PaymentCheckoutConsentType, PaymentScenario
from ..exceptions import PaymentCheckoutError
from ..models import PaymentCheckoutSession, PaymentOrder
from ..refunds import get_refunded_amount_for_session
from .base import (
    PaymentBillingDocumentSerializer,
    PaymentCheckoutConsentSerializer,
    PaymentOrderLineSerializer,
    PaymentPromotionRedemptionSerializer,
    PaymentRefundSerializer,
)
from .complaints import PaymentComplaintSerializer


class PaymentCheckoutSessionSerializer(serializers.ModelSerializer):
    productCode = serializers.CharField(source="product.code")
    productName = serializers.CharField(source="product.name")
    productType = serializers.CharField(source="product.product_type")
    priceCode = serializers.CharField(source="price.code", allow_null=True)
    priceLabel = serializers.CharField(source="price.label", allow_null=True)
    providerReference = serializers.CharField(source="provider_reference")
    idempotencyKey = serializers.CharField(source="idempotency_key", allow_blank=True)
    platformFeeAmount = serializers.IntegerField(source="platform_fee_amount")
    providerFeeAmount = serializers.IntegerField(source="provider_fee_amount")
    sellerAmount = serializers.IntegerField(source="seller_amount")
    platformCommissionRate = serializers.DecimalField(
        source="platform_commission_rate",
        max_digits=5,
        decimal_places=2,
        coerce_to_string=False,
    )
    commissionPolicyCode = serializers.CharField(
        source="commission_policy.code",
        allow_blank=True,
        allow_null=True,
    )
    commissionPolicySnapshot = serializers.JSONField(source="commission_policy_snapshot")
    providerFeePolicyCode = serializers.CharField(
        source="provider_fee_policy.code",
        allow_blank=True,
        allow_null=True,
    )
    providerFeePolicySnapshot = serializers.JSONField(source="provider_fee_policy_snapshot")
    promotionCode = serializers.CharField(
        source="promotion_code.code",
        allow_blank=True,
        allow_null=True,
    )
    promotionCodeSnapshot = serializers.JSONField(source="promotion_code_snapshot")
    promotionDiscountAmount = serializers.IntegerField(source="promotion_discount_amount")
    originalAmount = serializers.SerializerMethodField()
    promotionRedemptions = serializers.SerializerMethodField()
    sellerAccountUuid = serializers.UUIDField(source="seller_account.uuid", allow_null=True)
    sellerAccountName = serializers.CharField(
        source="seller_account.display_name",
        allow_null=True,
    )
    sourceType = serializers.CharField(source="source_type", allow_blank=True)
    sourceId = serializers.CharField(source="source_id", allow_blank=True)
    sourceLabel = serializers.CharField(source="source_label", allow_blank=True)
    accessGranted = serializers.BooleanField(source="access_granted")
    failureReason = serializers.CharField(source="failure_reason", allow_blank=True)
    orderUuid = serializers.SerializerMethodField()
    orderStatus = serializers.SerializerMethodField()
    orderLines = serializers.SerializerMethodField()
    refundedAmount = serializers.SerializerMethodField()
    refunds = serializers.SerializerMethodField()
    acceptedConsents = serializers.SerializerMethodField()
    billingDocuments = serializers.SerializerMethodField()
    complaints = serializers.SerializerMethodField()
    latestTransactionStatus = serializers.SerializerMethodField()
    checkoutUrl = serializers.SerializerMethodField()
    expiresAt = serializers.DateTimeField(source="expires_at", allow_null=True)
    completedAt = serializers.DateTimeField(source="completed_at", allow_null=True)
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = PaymentCheckoutSession
        fields = (
            "uuid",
            "productCode",
            "productName",
            "productType",
            "priceCode",
            "priceLabel",
            "provider",
            "providerReference",
            "idempotencyKey",
            "status",
            "amount",
            "currency",
            "platformFeeAmount",
            "providerFeeAmount",
            "sellerAmount",
            "platformCommissionRate",
            "commissionPolicyCode",
            "commissionPolicySnapshot",
            "providerFeePolicyCode",
            "providerFeePolicySnapshot",
            "promotionCode",
            "promotionCodeSnapshot",
            "promotionDiscountAmount",
            "originalAmount",
            "promotionRedemptions",
            "sellerAccountUuid",
            "sellerAccountName",
            "sourceType",
            "sourceId",
            "sourceLabel",
            "accessGranted",
            "failureReason",
            "orderUuid",
            "orderStatus",
            "orderLines",
            "refundedAmount",
            "refunds",
            "acceptedConsents",
            "billingDocuments",
            "complaints",
            "latestTransactionStatus",
            "checkoutUrl",
            "expiresAt",
            "completedAt",
            "createdAt",
        )

    def get_originalAmount(self, session):
        return (session.metadata or {}).get("originalAmount", session.amount)

    def get_promotionRedemptions(self, session):
        return PaymentPromotionRedemptionSerializer(
            session.promotion_redemptions.select_related(
                "promotion_code",
                "bonus_entitlement",
            ),
            many=True,
        ).data

    def get_order(self, session):
        try:
            return session.order
        except PaymentOrder.DoesNotExist:
            return None

    def get_orderUuid(self, session):
        order = self.get_order(session)
        return order.uuid if order else None

    def get_orderStatus(self, session):
        order = self.get_order(session)
        return order.status if order else None

    def get_orderLines(self, session):
        order = self.get_order(session)
        if order is None:
            return []
        return PaymentOrderLineSerializer(order.lines.all(), many=True).data

    def get_refundedAmount(self, session):
        return get_refunded_amount_for_session(session)

    def get_refunds(self, session):
        return PaymentRefundSerializer(session.refunds.all(), many=True).data

    def get_acceptedConsents(self, session):
        return PaymentCheckoutConsentSerializer(session.consents.all(), many=True).data

    def get_billingDocuments(self, session):
        return PaymentBillingDocumentSerializer(
            session.billing_documents.all(),
            many=True,
        ).data

    def get_complaints(self, session):
        return PaymentComplaintSerializer(session.complaints.all(), many=True).data

    def get_latestTransactionStatus(self, session):
        transaction = session.transactions.first()
        return transaction.status if transaction else None

    def get_checkoutUrl(self, session):
        # An operator that hosts its own payment page wins: the payer has to go
        # there, not to our summary of a payment that has not started. The web
        # client already sends the browser wherever this points, so the contract
        # does not move - only the destination does.
        return session.provider_checkout_url or f"/platnosci/{session.uuid}"


class PaymentCheckoutSchoolServiceItemSerializer(serializers.Serializer):
    serviceUuid = serializers.UUIDField()
    quantity = serializers.IntegerField(min_value=1, max_value=100, default=1)


class PaymentCheckoutSessionCreateSerializer(serializers.Serializer):
    priceCode = serializers.SlugField(max_length=120, required=False, allow_blank=True)
    sourceType = serializers.ChoiceField(
        choices=(
            ("", "Brak"),
            ("driver_zone_material", "Materiał w Strefie kierowcy"),
            ("school_service", "Usługa szkoły"),
        ),
        default="",
        required=False,
    )
    sourceUuid = serializers.UUIDField(required=False, allow_null=True)
    quantity = serializers.IntegerField(
        min_value=1,
        max_value=100,
        default=1,
        required=False,
        write_only=True,
    )
    schoolServiceItems = PaymentCheckoutSchoolServiceItemSerializer(
        many=True,
        required=False,
        write_only=True,
    )
    idempotencyKey = serializers.CharField(
        max_length=120,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
        write_only=True,
    )
    promotionCode = serializers.CharField(
        max_length=40,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
        write_only=True,
    )
    acceptedConsents = serializers.ListField(
        child=serializers.ChoiceField(choices=PaymentCheckoutConsentType.choices),
        required=False,
        allow_empty=True,
        write_only=True,
    )
    paymentScenario = serializers.ChoiceField(
        choices=PaymentScenario.choices,
        default=PaymentScenario.SUCCESS,
        required=False,
        write_only=True,
    )

    default_error_messages = {
        "missing_product": "Wybierz plan, płatny materiał albo usługę szkoły.",
        "missing_source": "Wybierz źródło zakupu.",
        "invalid_material": "Materiał nie jest dostępny do zakupu przez Drively.",
    }

    def get_client_ip_address(self) -> str:
        request = self.context["request"]
        forwarded_for = request.META.get("HTTP_X_FORWARDED_FOR", "")
        if forwarded_for:
            return forwarded_for.split(",")[0].strip()
        return request.META.get("REMOTE_ADDR", "")

    def get_user_agent(self) -> str:
        request = self.context["request"]
        return request.META.get("HTTP_USER_AGENT", "")

    def validate(self, attrs):
        price_code = attrs.get("priceCode", "")
        source_type = attrs.get("sourceType", "")
        source_uuid = attrs.get("sourceUuid")
        school_service_items = attrs.get("schoolServiceItems") or []

        if price_code:
            return attrs

        if source_type == "school_service" and (source_uuid or school_service_items):
            return attrs

        if source_type == "driver_zone_material" and source_uuid:
            return attrs

        raise serializers.ValidationError(self.error_messages["missing_product"])

    def create(self, validated_data):
        request = self.context["request"]
        scenario = validated_data.get("paymentScenario", PaymentScenario.SUCCESS)
        price_code = validated_data.get("priceCode", "")
        idempotency_key = validated_data.get("idempotencyKey", "")
        promotion_code = validated_data.get("promotionCode", "")
        accepted_consents = validated_data.get("acceptedConsents", [])

        try:
            if price_code:
                return create_checkout_session_for_price(
                    user=request.user,
                    price_code=price_code,
                    scenario=scenario,
                    idempotency_key=idempotency_key,
                    promotion_code=promotion_code,
                    accepted_consents=accepted_consents,
                    consent_ip_address=self.get_client_ip_address(),
                    consent_user_agent=self.get_user_agent(),
                    require_consents=True,
                ).session

            if validated_data.get("sourceType") == "school_service":
                return self.create_school_service_checkout(
                    user=request.user,
                    source_uuid=validated_data.get("sourceUuid"),
                    quantity=validated_data.get("quantity", 1),
                    service_items=validated_data.get("schoolServiceItems") or [],
                    scenario=scenario,
                    idempotency_key=idempotency_key,
                    promotion_code=promotion_code,
                    accepted_consents=accepted_consents,
                )

            return self.create_material_checkout(
                user=request.user,
                source_uuid=validated_data.get("sourceUuid"),
                scenario=scenario,
                idempotency_key=idempotency_key,
                promotion_code=promotion_code,
                accepted_consents=accepted_consents,
            )
        except PaymentCheckoutError as exc:
            raise serializers.ValidationError({"nonFieldErrors": [str(exc)]}) from exc

    def create_school_service_checkout(
        self,
        *,
        user,
        source_uuid,
        quantity,
        service_items,
        scenario,
        idempotency_key,
        accepted_consents,
        promotion_code="",
    ):
        if not source_uuid and not service_items:
            raise serializers.ValidationError(
                {"sourceUuid": [self.error_messages["missing_source"]]}
            )

        return create_school_service_checkout(
            user=user,
            service_uuid=source_uuid,
            quantity=quantity,
            service_items=service_items,
            scenario=scenario,
            idempotency_key=idempotency_key,
            promotion_code=promotion_code,
            accepted_consents=accepted_consents,
            consent_ip_address=self.get_client_ip_address(),
            consent_user_agent=self.get_user_agent(),
            require_consents=True,
        ).session

    def create_material_checkout(
        self,
        *,
        user,
        source_uuid,
        scenario,
        idempotency_key,
        accepted_consents,
        promotion_code="",
    ):
        if not source_uuid:
            raise serializers.ValidationError(
                {"sourceUuid": [self.error_messages["missing_source"]]}
            )

        post = DriverZonePost.objects.filter(
            uuid=source_uuid,
            kind=DriverZonePostKind.EDUCATIONAL_MATERIAL,
            status=DriverZonePostStatus.PUBLISHED,
            price_type__in=(
                DriverZoneMaterialPriceType.PAID,
                DriverZoneMaterialPriceType.FREEMIUM,
            ),
            is_drively_intermediated=True,
        ).first()
        if not post:
            raise serializers.ValidationError(
                {"sourceUuid": [self.error_messages["invalid_material"]]}
            )

        return create_driver_zone_material_checkout(
            user=user,
            post=post,
            scenario=scenario,
            idempotency_key=idempotency_key,
            promotion_code=promotion_code,
            accepted_consents=accepted_consents,
            consent_ip_address=self.get_client_ip_address(),
            consent_user_agent=self.get_user_agent(),
            require_consents=True,
        ).session
