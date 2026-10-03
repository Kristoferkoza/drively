"""What each internal payments list may be asked through the query string."""

from rest_framework import serializers

from apps.common.query_serializers import (
    ClampedIntegerField,
    OptionalUUIDField,
    PagedQuerySerializer,
    TextField,
)

PAYMENT_ADMIN_DEFAULT_LIST_LIMIT = 50
PAYMENT_ADMIN_MAX_LIST_LIMIT = 200


class PaymentAdminPagedQuerySerializer(PagedQuerySerializer):
    """An internal list reads ``limit`` like every other list, within this panel's own bounds."""

    limit = ClampedIntegerField(
        default=PAYMENT_ADMIN_DEFAULT_LIST_LIMIT, maximum=PAYMENT_ADMIN_MAX_LIST_LIMIT
    )


class CheckoutSessionListQuerySerializer(PaymentAdminPagedQuerySerializer):
    status = TextField()
    productCode = TextField()
    sourceType = TextField()
    userEmail = TextField()


class OrderListQuerySerializer(PaymentAdminPagedQuerySerializer):
    status = TextField()
    sourceType = TextField()
    userEmail = TextField()


class TransactionListQuerySerializer(PaymentAdminPagedQuerySerializer):
    status = TextField()
    provider = TextField()
    userEmail = TextField()


class SubscriptionListQuerySerializer(PaymentAdminPagedQuerySerializer):
    status = TextField()
    productCode = TextField()
    userEmail = TextField()


class EntitlementListQuerySerializer(PaymentAdminPagedQuerySerializer):
    status = TextField()
    code = TextField()
    userEmail = TextField()


class RefundListQuerySerializer(PaymentAdminPagedQuerySerializer):
    status = TextField()
    provider = TextField()


class ProviderEventListQuerySerializer(PaymentAdminPagedQuerySerializer):
    status = TextField()
    eventType = TextField()
    provider = TextField()


class CommissionPolicyListQuerySerializer(PaymentAdminPagedQuerySerializer):
    productType = TextField()
    sourceType = TextField()
    isActive = TextField()
    code = TextField()


class ProviderFeePolicyListQuerySerializer(PaymentAdminPagedQuerySerializer):
    provider = TextField()
    productType = TextField()
    sourceType = TextField()
    isActive = TextField()
    code = TextField()


class PayoutListQuerySerializer(PaymentAdminPagedQuerySerializer):
    status = TextField()
    sellerAccountUuid = OptionalUUIDField(
        error_messages={"invalid": "Podaj poprawny identyfikator konta rozliczeniowego."}
    )
    sourceType = TextField()


class PriceListQuerySerializer(PaymentAdminPagedQuerySerializer):
    productCode = TextField()
    billingPeriod = TextField()
    isActive = TextField()
    code = TextField()


class ProductListQuerySerializer(PaymentAdminPagedQuerySerializer):
    productType = TextField()
    accessMode = TextField()
    isActive = TextField()
    code = TextField()


class PromotionCodeListQuerySerializer(PaymentAdminPagedQuerySerializer):
    isActive = TextField()
    code = TextField()
    discountType = TextField()
    productType = TextField()
    sourceType = TextField()


class PromotionRedemptionListQuerySerializer(PaymentAdminPagedQuerySerializer):
    status = TextField()
    promotionCode = TextField()
    userEmail = TextField()


class SellerAccountListQuerySerializer(PaymentAdminPagedQuerySerializer):
    accountType = TextField()
    status = TextField()
    sourceType = TextField()
    onboardingStatus = TextField()
    settlementModel = TextField()
    sourceId = TextField()


class ComplaintAdminListQuerySerializer(serializers.Serializer):
    status = TextField()
