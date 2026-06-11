from rest_framework import serializers

from apps.driver_zone.choices import (
    DriverZoneMaterialPriceType,
    DriverZonePostKind,
    DriverZonePostStatus,
)
from apps.driver_zone.models import DriverZonePost
from apps.schools.models import SchoolCourseOffer

from .checkout_lifecycle import process_demo_checkout_webhook_event
from .checkouts import (
    create_checkout_session_for_price,
    create_driver_zone_material_checkout,
)
from .choices import (
    CheckoutSessionStatus,
    PaymentCheckoutConsentType,
    PaymentComplaintStatus,
    PaymentComplaintType,
    PaymentProviderEventType,
    PaymentScenario,
)
from .complaints import (
    can_cancel_payment_complaint,
    create_payment_complaint,
    update_payment_complaint_status,
)
from .consents import get_required_checkout_consents
from .constants import COURSE_ENROLLMENT_PRODUCT_CODE, DRIVER_ZONE_MATERIAL_PRODUCT_CODE
from .demo_provider import get_latest_transaction_for_session
from .entitlements import get_theory_access_status
from .exceptions import PaymentCheckoutError
from .models import (
    PaymentBillingDocument,
    PaymentCheckoutConsent,
    PaymentCheckoutSession,
    PaymentComplaint,
    PaymentEntitlement,
    PaymentOrder,
    PaymentOrderLine,
    PaymentPrice,
    PaymentProduct,
    PaymentPromotionRedemption,
    PaymentProviderEvent,
    PaymentRefund,
    PaymentSellerAccount,
    PaymentSubscription,
    PaymentTransaction,
)
from .operations import get_payment_operations_summary
from .promotions import (
    preview_promotion_code_for_dynamic_checkout,
    preview_promotion_code_for_price,
    preview_standalone_promotion_code,
    redeem_standalone_promotion_code,
)
from .refunds import (
    create_demo_refund_for_session,
    get_refundable_amount_for_session,
    get_refunded_amount_for_session,
)
from .subscriptions import cancel_subscription_at_period_end


class PaymentPriceSerializer(serializers.ModelSerializer):
    billingPeriod = serializers.CharField(source="billing_period")
    durationDays = serializers.IntegerField(source="duration_days", allow_null=True)
    platformCommissionRate = serializers.DecimalField(
        source="platform_commission_rate",
        max_digits=5,
        decimal_places=2,
        coerce_to_string=False,
    )

    class Meta:
        model = PaymentPrice
        fields = (
            "uuid",
            "code",
            "label",
            "amount",
            "currency",
            "billingPeriod",
            "durationDays",
            "platformCommissionRate",
        )


class PaymentCheckoutConsentDefinitionSerializer(serializers.Serializer):
    consentType = serializers.CharField()
    version = serializers.CharField()
    label = serializers.CharField()
    statement = serializers.CharField()


class PaymentProductSerializer(serializers.ModelSerializer):
    productType = serializers.CharField(source="product_type")
    accessMode = serializers.CharField(source="access_mode")
    prices = PaymentPriceSerializer(many=True)
    requiredConsents = serializers.SerializerMethodField()

    class Meta:
        model = PaymentProduct
        fields = (
            "uuid",
            "code",
            "name",
            "description",
            "productType",
            "accessMode",
            "requiredConsents",
            "prices",
        )

    def get_requiredConsents(self, product):
        return PaymentCheckoutConsentDefinitionSerializer(
            get_required_checkout_consents(product),
            many=True,
        ).data


class PaymentCheckoutConsentSerializer(serializers.ModelSerializer):
    consentType = serializers.CharField(source="consent_type")
    acceptedAt = serializers.DateTimeField(source="accepted_at")

    class Meta:
        model = PaymentCheckoutConsent
        fields = (
            "uuid",
            "consentType",
            "version",
            "label",
            "statement",
            "acceptedAt",
        )


class PaymentSellerAccountSerializer(serializers.ModelSerializer):
    accountType = serializers.CharField(source="account_type")
    sourceType = serializers.CharField(source="source_type")
    sourceId = serializers.CharField(source="source_id")
    displayName = serializers.CharField(source="display_name")
    providerAccountId = serializers.CharField(source="provider_account_id")
    onboardingStatus = serializers.CharField(source="onboarding_status")
    settlementModel = serializers.CharField(source="settlement_model")
    payoutsManagedByProvider = serializers.BooleanField(source="payouts_managed_by_provider")

    class Meta:
        model = PaymentSellerAccount
        fields = (
            "uuid",
            "accountType",
            "sourceType",
            "sourceId",
            "displayName",
            "status",
            "provider",
            "providerAccountId",
            "onboardingStatus",
            "settlementModel",
            "payoutsManagedByProvider",
            "currency",
        )


class PaymentOrderLineSerializer(serializers.ModelSerializer):
    lineKey = serializers.CharField(source="line_key")
    productCode = serializers.CharField(source="product.code")
    productName = serializers.CharField(source="product.name")
    priceCode = serializers.CharField(source="price.code", allow_null=True)
    unitAmount = serializers.IntegerField(source="unit_amount")
    totalAmount = serializers.IntegerField(source="total_amount")
    sourceType = serializers.CharField(source="source_type", allow_blank=True)
    sourceId = serializers.CharField(source="source_id", allow_blank=True)

    class Meta:
        model = PaymentOrderLine
        fields = (
            "uuid",
            "lineKey",
            "productCode",
            "productName",
            "priceCode",
            "label",
            "quantity",
            "unitAmount",
            "totalAmount",
            "currency",
            "sourceType",
            "sourceId",
        )


class PaymentRefundSerializer(serializers.ModelSerializer):
    checkoutSessionUuid = serializers.UUIDField(source="checkout_session.uuid")
    orderUuid = serializers.UUIDField(source="order.uuid", allow_null=True)
    transactionUuid = serializers.UUIDField(source="transaction.uuid", allow_null=True)
    providerReference = serializers.CharField(source="provider_reference")
    platformFeeAmount = serializers.IntegerField(source="platform_fee_amount")
    providerFeeAmount = serializers.IntegerField(source="provider_fee_amount")
    sellerAmount = serializers.IntegerField(source="seller_amount")
    processedAt = serializers.DateTimeField(source="processed_at", allow_null=True)
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = PaymentRefund
        fields = (
            "uuid",
            "checkoutSessionUuid",
            "orderUuid",
            "transactionUuid",
            "provider",
            "providerReference",
            "status",
            "amount",
            "platformFeeAmount",
            "providerFeeAmount",
            "sellerAmount",
            "currency",
            "reason",
            "processedAt",
            "createdAt",
        )


class PaymentPromotionRedemptionSerializer(serializers.ModelSerializer):
    promotionCode = serializers.CharField(source="promotion_code.code")
    promotionName = serializers.CharField(source="promotion_code.name")
    checkoutSessionUuid = serializers.SerializerMethodField()
    bonusEntitlementUuid = serializers.SerializerMethodField()
    originalAmount = serializers.IntegerField(source="original_amount")
    discountAmount = serializers.IntegerField(source="discount_amount")
    finalAmount = serializers.IntegerField(source="final_amount")
    sourceType = serializers.CharField(source="source_type", allow_blank=True)
    sourceId = serializers.CharField(source="source_id", allow_blank=True)
    redeemedAt = serializers.DateTimeField(source="redeemed_at", allow_null=True)
    createdAt = serializers.DateTimeField(source="created_at")

    def get_checkoutSessionUuid(self, redemption):
        if redemption.checkout_session_id is None:
            return None
        return redemption.checkout_session.uuid

    def get_bonusEntitlementUuid(self, redemption):
        if redemption.bonus_entitlement_id is None:
            return None
        return redemption.bonus_entitlement.uuid

    class Meta:
        model = PaymentPromotionRedemption
        fields = (
            "uuid",
            "promotionCode",
            "promotionName",
            "checkoutSessionUuid",
            "bonusEntitlementUuid",
            "status",
            "originalAmount",
            "discountAmount",
            "finalAmount",
            "currency",
            "sourceType",
            "sourceId",
            "redeemedAt",
            "createdAt",
        )


class PaymentBillingDocumentSerializer(serializers.ModelSerializer):
    checkoutSessionUuid = serializers.UUIDField(source="checkout_session.uuid")
    orderUuid = serializers.UUIDField(source="order.uuid", allow_null=True)
    documentType = serializers.CharField(source="document_type")
    buyerName = serializers.CharField(source="buyer_name")
    buyerTaxId = serializers.CharField(source="buyer_tax_id", allow_blank=True)
    buyerEmail = serializers.EmailField(source="buyer_email", allow_blank=True)
    issueDate = serializers.DateField(source="issue_date")
    saleDate = serializers.DateField(source="sale_date")
    providerReference = serializers.CharField(
        source="provider_reference",
        allow_blank=True,
    )
    downloadUrl = serializers.CharField(source="download_url", allow_blank=True)
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = PaymentBillingDocument
        fields = (
            "uuid",
            "checkoutSessionUuid",
            "orderUuid",
            "documentType",
            "status",
            "number",
            "buyerName",
            "buyerTaxId",
            "buyerEmail",
            "issueDate",
            "saleDate",
            "amount",
            "currency",
            "providerReference",
            "downloadUrl",
            "createdAt",
        )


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
        return f"/platnosci/{session.uuid}"


class PaymentComplaintSerializer(serializers.ModelSerializer):
    checkoutSessionUuid = serializers.UUIDField(
        source="checkout_session.uuid",
        read_only=True,
    )
    complaintType = serializers.CharField(source="complaint_type", read_only=True)
    contactEmail = serializers.EmailField(
        source="contact_email",
        allow_blank=True,
    )
    requestedAmount = serializers.IntegerField(
        source="requested_amount",
        allow_null=True,
    )
    handledByEmail = serializers.SerializerMethodField()
    handledAt = serializers.DateTimeField(source="handled_at", allow_null=True)
    resolvedAt = serializers.DateTimeField(source="resolved_at", allow_null=True)
    resolutionNote = serializers.CharField(source="resolution_note", allow_blank=True)
    refund = PaymentRefundSerializer(read_only=True)
    refundableAmount = serializers.SerializerMethodField()
    canBeCancelledByUser = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)
    updatedAt = serializers.DateTimeField(source="updated_at", read_only=True)

    class Meta:
        model = PaymentComplaint
        fields = (
            "uuid",
            "checkoutSessionUuid",
            "complaintType",
            "status",
            "subject",
            "message",
            "contactEmail",
            "requestedAmount",
            "currency",
            "handledByEmail",
            "handledAt",
            "resolvedAt",
            "resolutionNote",
            "refund",
            "refundableAmount",
            "canBeCancelledByUser",
            "createdAt",
            "updatedAt",
        )

    def get_handledByEmail(self, complaint):
        if complaint.handled_by_id is None:
            return None
        return complaint.handled_by.email

    def get_refundableAmount(self, complaint):
        return get_refundable_amount_for_session(complaint.checkout_session)

    def get_canBeCancelledByUser(self, complaint):
        return can_cancel_payment_complaint(complaint)


class PaymentComplaintCreateSerializer(serializers.Serializer):
    complaintType = serializers.ChoiceField(choices=PaymentComplaintType.choices)
    subject = serializers.CharField(max_length=160, trim_whitespace=True)
    message = serializers.CharField(max_length=4000, trim_whitespace=True)
    contactEmail = serializers.EmailField(
        required=False,
        allow_blank=True,
        trim_whitespace=True,
    )
    requestedAmount = serializers.IntegerField(
        min_value=0,
        required=False,
        allow_null=True,
    )

    def validate(self, attrs):
        checkout_session = self.context["checkout_session"]
        requested_amount = attrs.get("requestedAmount")
        if len(attrs["subject"].strip()) < 5:
            raise serializers.ValidationError(
                {"subject": ["Temat zgłoszenia musi mieć co najmniej 5 znaków."]}
            )
        if len(attrs["message"].strip()) < 20:
            raise serializers.ValidationError(
                {"message": ["Opisz sprawę w co najmniej 20 znakach."]}
            )
        if (
            requested_amount is not None
            and requested_amount > checkout_session.amount
        ):
            raise serializers.ValidationError(
                {
                    "requestedAmount": [
                        "Kwota zgłoszenia nie może przekraczać wartości płatności."
                    ]
                }
            )
        return attrs

    def create(self, validated_data):
        request = self.context["request"]
        checkout_session = self.context["checkout_session"]
        return create_payment_complaint(
            user=request.user,
            checkout_session=checkout_session,
            complaint_type=validated_data["complaintType"],
            subject=validated_data["subject"],
            message=validated_data["message"],
            contact_email=validated_data.get("contactEmail", ""),
            requested_amount=validated_data.get("requestedAmount"),
        )


class PaymentComplaintStatusUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(
        choices=(
            (PaymentComplaintStatus.IN_REVIEW, PaymentComplaintStatus.IN_REVIEW.label),
            (PaymentComplaintStatus.RESOLVED, PaymentComplaintStatus.RESOLVED.label),
            (PaymentComplaintStatus.REJECTED, PaymentComplaintStatus.REJECTED.label),
            (PaymentComplaintStatus.CANCELLED, PaymentComplaintStatus.CANCELLED.label),
        )
    )
    resolutionNote = serializers.CharField(
        max_length=4000,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
    )
    createRefund = serializers.BooleanField(required=False, default=False)
    refundAmount = serializers.IntegerField(
        min_value=1,
        required=False,
        allow_null=True,
    )

    def validate(self, attrs):
        complaint = self.context["complaint"]
        target_status = attrs["status"]
        note = attrs.get("resolutionNote", "")
        create_refund = attrs.get("createRefund", False)
        refund_amount = attrs.get("refundAmount")
        if target_status in (
            PaymentComplaintStatus.RESOLVED,
            PaymentComplaintStatus.REJECTED,
            PaymentComplaintStatus.CANCELLED,
        ) and len(note.strip()) < 5:
            raise serializers.ValidationError(
                {"resolutionNote": ["Dodaj krótką notatkę do decyzji supportu."]}
            )
        if create_refund:
            if target_status != PaymentComplaintStatus.RESOLVED:
                raise serializers.ValidationError(
                    {"createRefund": ["Zwrot można utworzyć tylko przy statusie rozwiązanym."]}
                )
            if complaint.complaint_type != PaymentComplaintType.REFUND_REQUEST:
                raise serializers.ValidationError(
                    {"createRefund": ["Automatyczny zwrot jest dostępny tylko dla prośby o zwrot."]}
                )
            if complaint.refund_id is not None:
                raise serializers.ValidationError(
                    {"createRefund": ["To zgłoszenie ma już powiązany zwrot."]}
                )
            if complaint.checkout_session.status != CheckoutSessionStatus.SUCCEEDED:
                raise serializers.ValidationError(
                    {"createRefund": ["Zwrot można utworzyć tylko dla opłaconej płatności."]}
                )
            refundable_amount = get_refundable_amount_for_session(complaint.checkout_session)
            requested_refund_amount = (
                refund_amount or complaint.requested_amount or refundable_amount
            )
            if requested_refund_amount > refundable_amount:
                raise serializers.ValidationError(
                    {"refundAmount": ["Kwota zwrotu przekracza dostępną kwotę płatności."]}
                )
            attrs["refundAmount"] = requested_refund_amount
        return attrs

    def save(self, **kwargs):
        return update_payment_complaint_status(
            complaint=self.context["complaint"],
            status=self.validated_data["status"],
            actor=self.context["request"].user,
            resolution_note=self.validated_data.get("resolutionNote", ""),
            create_refund=self.validated_data.get("createRefund", False),
            refund_amount=self.validated_data.get("refundAmount"),
        )



class PaymentAdminOrderSerializer(serializers.ModelSerializer):
    userEmail = serializers.EmailField(source="user.email")
    checkoutSessionUuid = serializers.UUIDField(source="checkout_session.uuid")
    checkoutStatus = serializers.CharField(source="checkout_session.status")
    sourceType = serializers.CharField(source="source_type", allow_blank=True)
    sourceId = serializers.CharField(source="source_id", allow_blank=True)
    sourceLabel = serializers.CharField(source="source_label", allow_blank=True)
    platformFeeAmount = serializers.IntegerField(source="platform_fee_amount")
    providerFeeAmount = serializers.IntegerField(source="provider_fee_amount")
    sellerAmount = serializers.IntegerField(source="seller_amount")
    paidAt = serializers.DateTimeField(source="paid_at", allow_null=True)
    closedAt = serializers.DateTimeField(source="closed_at", allow_null=True)
    expiresAt = serializers.DateTimeField(source="expires_at", allow_null=True)
    createdAt = serializers.DateTimeField(source="created_at")
    lines = PaymentOrderLineSerializer(many=True)

    class Meta:
        model = PaymentOrder
        fields = (
            "uuid",
            "userEmail",
            "checkoutSessionUuid",
            "checkoutStatus",
            "status",
            "amount",
            "currency",
            "platformFeeAmount",
            "providerFeeAmount",
            "sellerAmount",
            "sourceType",
            "sourceId",
            "sourceLabel",
            "lines",
            "paidAt",
            "closedAt",
            "expiresAt",
            "createdAt",
        )


class PaymentAdminTransactionSerializer(serializers.ModelSerializer):
    checkoutSessionUuid = serializers.UUIDField(source="checkout_session.uuid")
    checkoutStatus = serializers.CharField(source="checkout_session.status")
    userEmail = serializers.EmailField(source="checkout_session.user.email")
    productCode = serializers.CharField(source="checkout_session.product.code")
    providerReference = serializers.CharField(source="provider_reference")
    providerFeeAmount = serializers.IntegerField(source="provider_fee_amount")
    failureReason = serializers.CharField(source="failure_reason", allow_blank=True)
    processedAt = serializers.DateTimeField(source="processed_at", allow_null=True)
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = PaymentTransaction
        fields = (
            "uuid",
            "checkoutSessionUuid",
            "checkoutStatus",
            "userEmail",
            "productCode",
            "provider",
            "providerReference",
            "status",
            "amount",
            "providerFeeAmount",
            "currency",
            "failureReason",
            "processedAt",
            "createdAt",
        )


class PaymentAdminCheckoutResolveSerializer(serializers.Serializer):
    targetStatus = serializers.ChoiceField(
        choices=(
            (CheckoutSessionStatus.SUCCEEDED, CheckoutSessionStatus.SUCCEEDED.label),
            (CheckoutSessionStatus.FAILED, CheckoutSessionStatus.FAILED.label),
            (CheckoutSessionStatus.CANCELLED, CheckoutSessionStatus.CANCELLED.label),
            (CheckoutSessionStatus.EXPIRED, CheckoutSessionStatus.EXPIRED.label),
        )
    )
    reason = serializers.CharField(
        max_length=4000,
        trim_whitespace=True,
    )

    def validate_reason(self, value):
        if len(value.strip()) < 5:
            raise serializers.ValidationError(
                "Podaj powód ręcznej zmiany statusu płatności."
            )
        return value

    def save(self, **kwargs):
        from .checkout_lifecycle import manually_resolve_checkout_session

        return manually_resolve_checkout_session(
            session=self.context["checkout_session"],
            target_status=self.validated_data["targetStatus"],
            reason=self.validated_data["reason"],
            actor=self.context["request"].user,
        )


class PaymentAdminRefundCreateSerializer(serializers.Serializer):
    amount = serializers.IntegerField(
        min_value=1,
        required=False,
        allow_null=True,
    )
    reason = serializers.CharField(
        max_length=4000,
        trim_whitespace=True,
    )

    def validate_reason(self, value):
        if len(value.strip()) < 5:
            raise serializers.ValidationError(
                "Podaj powód ręcznego zwrotu płatności."
            )
        return value

    def validate(self, attrs):
        checkout_session = self.context["checkout_session"]
        requested_amount = attrs.get("amount")
        refundable_amount = get_refundable_amount_for_session(checkout_session)
        if requested_amount is not None and requested_amount > refundable_amount:
            raise serializers.ValidationError(
                {"amount": ["Kwota zwrotu przekracza dostępną kwotę płatności."]}
            )
        return attrs

    def save(self, **kwargs):
        refund = create_demo_refund_for_session(
            session=self.context["checkout_session"],
            amount=self.validated_data.get("amount"),
            reason=self.validated_data["reason"],
        )
        metadata = dict(refund.metadata or {})
        metadata["createdByAdmin"] = {
            "userId": self.context["request"].user.id,
            "email": self.context["request"].user.email,
        }
        refund.metadata = metadata
        refund.save(update_fields=("metadata", "updated_at"))
        return refund


class PaymentEntitlementSerializer(serializers.ModelSerializer):
    startsAt = serializers.DateTimeField(source="starts_at")
    expiresAt = serializers.DateTimeField(source="expires_at", allow_null=True)
    productCode = serializers.CharField(source="product.code", allow_null=True)
    checkoutSessionUuid = serializers.UUIDField(source="checkout_session.uuid", allow_null=True)
    grantSource = serializers.CharField(source="grant_source")
    grantReason = serializers.CharField(source="grant_reason", allow_blank=True)
    grantReference = serializers.CharField(source="grant_reference", allow_blank=True)
    grantedByEmail = serializers.EmailField(source="granted_by.email", allow_null=True)

    class Meta:
        model = PaymentEntitlement
        fields = (
            "uuid",
            "code",
            "label",
            "status",
            "startsAt",
            "expiresAt",
            "productCode",
            "checkoutSessionUuid",
            "grantSource",
            "grantReason",
            "grantReference",
            "grantedByEmail",
        )


class PaymentSubscriptionSerializer(serializers.ModelSerializer):
    productCode = serializers.CharField(source="product.code")
    productName = serializers.CharField(source="product.name")
    productType = serializers.CharField(source="product.product_type")
    priceCode = serializers.CharField(source="price.code")
    priceLabel = serializers.CharField(source="price.label")
    checkoutSessionUuid = serializers.UUIDField(source="checkout_session.uuid")
    currentPeriodStart = serializers.DateTimeField(source="current_period_start")
    currentPeriodEnd = serializers.DateTimeField(source="current_period_end")
    cancelAtPeriodEnd = serializers.BooleanField(source="cancel_at_period_end")
    cancelledAt = serializers.DateTimeField(source="cancelled_at", allow_null=True)
    cancellationReason = serializers.CharField(source="cancellation_reason", allow_blank=True)
    cancellationEffectiveAt = serializers.SerializerMethodField()
    cancellationPolicy = serializers.SerializerMethodField()
    refundCreated = serializers.SerializerMethodField()
    amount = serializers.IntegerField(source="price.amount")
    currency = serializers.CharField(source="price.currency")
    billingPeriod = serializers.CharField(source="price.billing_period")

    class Meta:
        model = PaymentSubscription
        fields = (
            "uuid",
            "productCode",
            "productName",
            "productType",
            "priceCode",
            "priceLabel",
            "checkoutSessionUuid",
            "status",
            "currentPeriodStart",
            "currentPeriodEnd",
            "cancelAtPeriodEnd",
            "cancelledAt",
            "cancellationReason",
            "cancellationEffectiveAt",
            "cancellationPolicy",
            "refundCreated",
            "amount",
            "currency",
            "billingPeriod",
        )

    def get_cancellationEffectiveAt(self, subscription):
        if not subscription.cancel_at_period_end:
            return None
        return serializers.DateTimeField().to_representation(
            subscription.current_period_end
        )

    def get_cancellationPolicy(self, subscription):
        return (subscription.metadata or {}).get(
            "cancellationPolicy",
            "access_until_period_end_no_refund",
        )

    def get_refundCreated(self, subscription):
        return bool((subscription.metadata or {}).get("refundCreated", False))


class PaymentSubscriptionCancelSerializer(serializers.Serializer):
    reason = serializers.CharField(max_length=255, required=False, allow_blank=True)

    def save(self, **kwargs):
        request = self.context["request"]
        subscription_uuid = self.context["subscription_uuid"]
        try:
            return cancel_subscription_at_period_end(
                user=request.user,
                subscription_uuid=subscription_uuid,
                reason=self.validated_data.get("reason", ""),
            )
        except PaymentCheckoutError as exc:
            raise serializers.ValidationError({"nonFieldErrors": [str(exc)]}) from exc


class PaymentAccessSummarySerializer(serializers.Serializer):
    hasTheoryAccess = serializers.BooleanField()
    hasPremiumAccess = serializers.BooleanField()
    freeExamAttemptsPerDay = serializers.IntegerField()
    freeExamAttemptsRemainingToday = serializers.IntegerField()
    canCreateExamSession = serializers.BooleanField()


class PaymentCheckoutSessionCreateSerializer(serializers.Serializer):
    priceCode = serializers.SlugField(max_length=120, required=False, allow_blank=True)
    sourceType = serializers.ChoiceField(
        choices=(
            ("", "Brak"),
            ("driver_zone_material", "Materiał w Strefie kierowcy"),
        ),
        default="",
        required=False,
    )
    sourceUuid = serializers.UUIDField(required=False, allow_null=True)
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
        "missing_product": "Wybierz plan albo płatny materiał.",
        "missing_source": "Wybierz materiał do zakupu.",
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

        if price_code:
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

        post = (
            DriverZonePost.objects.filter(
                uuid=source_uuid,
                kind=DriverZonePostKind.EDUCATIONAL_MATERIAL,
                status=DriverZonePostStatus.PUBLISHED,
                price_type__in=(
                    DriverZoneMaterialPriceType.PAID,
                    DriverZoneMaterialPriceType.FREEMIUM,
                ),
                is_drively_intermediated=True,
            )
            .first()
        )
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


class PaymentPromotionCodeRedeemSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=40, trim_whitespace=True)

    def save(self, **kwargs):
        request = self.context["request"]
        try:
            return redeem_standalone_promotion_code(
                user=request.user,
                raw_code=self.validated_data["code"],
            )
        except PaymentCheckoutError as exc:
            raise serializers.ValidationError({"nonFieldErrors": [str(exc)]}) from exc


class PaymentPromotionCodeRestrictionsSerializer(serializers.Serializer):
    minimumAmount = serializers.IntegerField()
    startsAt = serializers.CharField(allow_null=True)
    endsAt = serializers.CharField(allow_null=True)
    maxRedemptions = serializers.IntegerField(allow_null=True)
    maxRedemptionsPerUser = serializers.IntegerField()
    appliesToProductType = serializers.CharField(allow_blank=True)
    appliesToProductCode = serializers.CharField(allow_blank=True)
    appliesToProductName = serializers.CharField(allow_blank=True)
    appliesToPriceCode = serializers.CharField(allow_blank=True)
    appliesToPriceLabel = serializers.CharField(allow_blank=True)
    sourceType = serializers.CharField(allow_blank=True)
    sourceId = serializers.CharField(allow_blank=True)


class PaymentPromotionCodePreviewResponseSerializer(serializers.Serializer):
    code = serializers.CharField()
    name = serializers.CharField()
    discountType = serializers.CharField()
    discountPercent = serializers.CharField()
    configuredDiscountAmount = serializers.IntegerField()
    originalAmount = serializers.IntegerField()
    discountAmount = serializers.IntegerField()
    finalAmount = serializers.IntegerField()
    currency = serializers.CharField()
    requiresPurchase = serializers.BooleanField()
    bonusEntitlementCode = serializers.CharField(allow_blank=True)
    bonusEntitlementLabel = serializers.CharField(allow_blank=True)
    bonusDurationDays = serializers.IntegerField(allow_null=True)
    productCode = serializers.CharField(allow_blank=True)
    productName = serializers.CharField(allow_blank=True)
    productType = serializers.CharField(allow_blank=True)
    priceCode = serializers.CharField(allow_blank=True)
    priceLabel = serializers.CharField(allow_blank=True)
    sourceType = serializers.CharField(allow_blank=True)
    sourceId = serializers.CharField(allow_blank=True)
    sourceLabel = serializers.CharField(allow_blank=True)
    restrictions = PaymentPromotionCodeRestrictionsSerializer()


class PaymentPromotionCodePreviewSerializer(serializers.Serializer):
    default_error_messages = {
        "missing_source": "Podaj produkt, materiał albo samodzielny kod do sprawdzenia.",
        "invalid_source_type": "Nieobsługiwany typ źródła płatności.",
        "invalid_material": "Materiał edukacyjny nie jest dostępny do zakupu przez Drively.",
        "invalid_course": "Kurs nie jest dostępny do zakupu przez Drively.",
        "missing_amount": "Podaj kwotę kursu do sprawdzenia kodu promocyjnego.",
    }

    code = serializers.CharField(max_length=40, trim_whitespace=True)
    priceCode = serializers.CharField(required=False, allow_blank=True)
    sourceType = serializers.CharField(required=False, allow_blank=True)
    sourceUuid = serializers.UUIDField(required=False)
    amount = serializers.IntegerField(required=False, min_value=0)

    def save(self, **kwargs):
        request = self.context["request"]
        raw_code = self.validated_data["code"]
        price_code = self.validated_data.get("priceCode", "")
        source_type = self.validated_data.get("sourceType", "")
        source_uuid = self.validated_data.get("sourceUuid")

        try:
            if price_code:
                return preview_promotion_code_for_price(
                    user=request.user,
                    raw_code=raw_code,
                    price_code=price_code,
                ).payload

            if source_type or source_uuid:
                if source_type == "course_enrollment":
                    if source_uuid is None:
                        raise serializers.ValidationError(
                            {"sourceUuid": [self.error_messages["missing_source"]]}
                        )
                    amount = self.validated_data.get("amount")
                    if amount is None:
                        raise serializers.ValidationError(
                            {"amount": [self.error_messages["missing_amount"]]}
                        )
                    course_offer = SchoolCourseOffer.objects.filter(uuid=source_uuid).first()
                    if course_offer is None:
                        raise serializers.ValidationError(
                            {"sourceUuid": [self.error_messages["invalid_course"]]}
                        )
                    return preview_promotion_code_for_dynamic_checkout(
                        user=request.user,
                        raw_code=raw_code,
                        product_code=COURSE_ENROLLMENT_PRODUCT_CODE,
                        amount=amount,
                        currency="PLN",
                        source_type="course_enrollment",
                        source_id=str(course_offer.uuid),
                        source_label=course_offer.display_name,
                    ).payload

                if source_type != "driver_zone_material":
                    raise serializers.ValidationError(
                        {"sourceType": [self.error_messages["invalid_source_type"]]}
                    )
                if source_uuid is None:
                    raise serializers.ValidationError(
                        {"sourceUuid": [self.error_messages["missing_source"]]}
                    )
                post = (
                    DriverZonePost.objects.filter(
                        uuid=source_uuid,
                        kind=DriverZonePostKind.EDUCATIONAL_MATERIAL,
                        status=DriverZonePostStatus.PUBLISHED,
                        price_type__in=(
                            DriverZoneMaterialPriceType.PAID,
                            DriverZoneMaterialPriceType.FREEMIUM,
                        ),
                        is_drively_intermediated=True,
                    )
                    .first()
                )
                if not post or not post.price_amount:
                    raise serializers.ValidationError(
                        {"sourceUuid": [self.error_messages["invalid_material"]]}
                    )
                return preview_promotion_code_for_dynamic_checkout(
                    user=request.user,
                    raw_code=raw_code,
                    product_code=DRIVER_ZONE_MATERIAL_PRODUCT_CODE,
                    amount=int(post.price_amount),
                    currency="PLN",
                    source_type="driver_zone_material",
                    source_id=str(post.uuid),
                    source_label=post.title,
                ).payload

            return preview_standalone_promotion_code(
                user=request.user,
                raw_code=raw_code,
            ).payload
        except PaymentCheckoutError as exc:
            raise serializers.ValidationError({"nonFieldErrors": [str(exc)]}) from exc


class PaymentProviderEventSerializer(serializers.ModelSerializer):
    eventId = serializers.CharField(source="event_id")
    eventType = serializers.CharField(source="event_type")
    checkoutSessionUuid = serializers.UUIDField(
        source="checkout_session.uuid",
        allow_null=True,
    )
    transactionUuid = serializers.UUIDField(source="transaction.uuid", allow_null=True)
    checkoutStatus = serializers.SerializerMethodField()
    latestTransactionStatus = serializers.SerializerMethodField()
    processedAt = serializers.DateTimeField(source="processed_at", allow_null=True)
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = PaymentProviderEvent
        fields = (
            "uuid",
            "provider",
            "eventId",
            "eventType",
            "status",
            "checkoutSessionUuid",
            "transactionUuid",
            "checkoutStatus",
            "latestTransactionStatus",
            "processedAt",
            "error",
            "createdAt",
        )

    def get_checkoutStatus(self, event):
        if event.checkout_session_id is None:
            return None
        return event.checkout_session.status

    def get_latestTransactionStatus(self, event):
        if event.checkout_session_id is None:
            return None
        transaction = get_latest_transaction_for_session(event.checkout_session)
        return transaction.status if transaction else None


class PaymentDemoWebhookSerializer(serializers.Serializer):
    eventId = serializers.CharField(max_length=160)
    eventType = serializers.ChoiceField(
        choices=(
            PaymentProviderEventType.CHECKOUT_SUCCEEDED,
            PaymentProviderEventType.CHECKOUT_FAILED,
            PaymentProviderEventType.CHECKOUT_CANCELLED,
            PaymentProviderEventType.CHECKOUT_EXPIRED,
        )
    )
    providerReference = serializers.CharField(max_length=120)
    payload = serializers.DictField(required=False)

    def save(self, **kwargs):
        try:
            return process_demo_checkout_webhook_event(
                event_id=self.validated_data["eventId"],
                event_type=self.validated_data["eventType"],
                provider_reference=self.validated_data["providerReference"],
                payload=self.validated_data.get("payload", {}),
            )
        except PaymentCheckoutError as exc:
            raise serializers.ValidationError({"nonFieldErrors": [str(exc)]}) from exc


class PaymentOperationsTotalsSerializer(serializers.Serializer):
    pendingCheckoutCount = serializers.IntegerField(min_value=0)
    overdueCheckoutCount = serializers.IntegerField(min_value=0)
    staleCheckoutCount = serializers.IntegerField(min_value=0)
    pendingProviderEventCount = serializers.IntegerField(min_value=0)
    failedProviderEventCount = serializers.IntegerField(min_value=0)
    openComplaintCount = serializers.IntegerField(min_value=0)
    refundAttentionCount = serializers.IntegerField(min_value=0)
    pastDueSubscriptionCount = serializers.IntegerField(min_value=0)
    recentFailedCheckoutCount = serializers.IntegerField(min_value=0)


class PaymentOperationsSectionSerializer(serializers.Serializer):
    code = serializers.CharField()
    title = serializers.CharField()
    description = serializers.CharField()
    severity = serializers.ChoiceField(
        choices=(
            ("success", "OK"),
            ("warning", "Ostrzeżenie"),
            ("critical", "Krytyczne"),
        )
    )
    count = serializers.IntegerField(min_value=0)
    actionLabel = serializers.CharField(allow_blank=True)
    actionUrl = serializers.CharField(allow_blank=True)


class PaymentOperationsSummarySerializer(serializers.Serializer):
    generatedAt = serializers.DateTimeField()
    staleCheckoutMinutes = serializers.IntegerField(min_value=1)
    recentFailureDays = serializers.IntegerField(min_value=1)
    totals = PaymentOperationsTotalsSerializer()
    sections = PaymentOperationsSectionSerializer(many=True)


def serialize_payment_operations_summary():
    return get_payment_operations_summary()


class PaymentAccessSummaryResponseSerializer(serializers.Serializer):
    theory = PaymentAccessSummarySerializer()


def serialize_payment_access_summary(user):
    return {"theory": get_theory_access_status(user)}
