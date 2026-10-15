from django.urls import path

from .api.access import PaymentAccessSummaryView, PaymentEntitlementListView
from .api.admin import (
    PaymentAdminCheckoutRefundCreateView,
    PaymentAdminCheckoutResolveView,
    PaymentAdminCheckoutSessionListView,
    PaymentAdminEntitlementListView,
    PaymentAdminOrderListView,
    PaymentAdminProviderEventListView,
    PaymentAdminRefundListView,
    PaymentAdminRefundResolveView,
    PaymentAdminSubscriptionListView,
    PaymentAdminTransactionListView,
    PaymentOperationsSummaryView,
)
from .api.admin_payouts import PaymentAdminPayoutDetailView, PaymentAdminPayoutListCreateView
from .api.admin_policies import (
    PaymentAdminCommissionPolicyDetailView,
    PaymentAdminCommissionPolicyListCreateView,
    PaymentAdminProviderFeePolicyDetailView,
    PaymentAdminProviderFeePolicyListCreateView,
)
from .api.admin_prices import PaymentAdminPriceDetailView, PaymentAdminPriceListCreateView
from .api.admin_products import PaymentAdminProductDetailView, PaymentAdminProductListCreateView
from .api.admin_promotion_codes import (
    PaymentAdminPromotionCodeDetailView,
    PaymentAdminPromotionCodeListCreateView,
)
from .api.admin_promotion_redemptions import PaymentAdminPromotionRedemptionListView
from .api.admin_seller_accounts import (
    PaymentAdminSellerAccountApproveView,
    PaymentAdminSellerAccountDetailView,
    PaymentAdminSellerAccountListCreateView,
)
from .api.billing import PaymentBillingDocumentListView
from .api.catalog import PaymentProductListView
from .api.checkouts import PaymentCheckoutSessionDetailView, PaymentCheckoutSessionListCreateView
from .api.complaints import (
    PaymentComplaintAdminListView,
    PaymentComplaintAdminReopenView,
    PaymentComplaintAdminStatusUpdateView,
    PaymentComplaintCancelView,
    PaymentComplaintListCreateView,
)
from .api.promotions import (
    PaymentPromotionCodePreviewView,
    PaymentPromotionCodeRedeemView,
    PaymentPromotionRedemptionListView,
)
from .api.subscriptions import PaymentSubscriptionCancelView, PaymentSubscriptionListView
from .api.webhooks import PaymentDemoWebhookView, Przelewy24NotificationView

webhook_urlpatterns = [
    path(
        "provider-events/demo/",
        PaymentDemoWebhookView.as_view(),
        name="payment-demo-webhook",
    ),
    path(
        "provider-events/przelewy24/",
        Przelewy24NotificationView.as_view(),
        name="payment-przelewy24-notification",
    ),
]

user_catalog_urlpatterns = [
    path("products/", PaymentProductListView.as_view(), name="payment-product-list"),
    path(
        "billing-documents/",
        PaymentBillingDocumentListView.as_view(),
        name="payment-billing-document-list",
    ),
]

user_checkout_urlpatterns = [
    path(
        "checkout-sessions/",
        PaymentCheckoutSessionListCreateView.as_view(),
        name="payment-checkout-session-list-create",
    ),
    path(
        "checkout-sessions/<uuid:session_uuid>/",
        PaymentCheckoutSessionDetailView.as_view(),
        name="payment-checkout-session-detail",
    ),
    path(
        "checkout-sessions/<uuid:session_uuid>/complaints/",
        PaymentComplaintListCreateView.as_view(),
        name="payment-complaint-list-create",
    ),
    path(
        "checkout-sessions/<uuid:session_uuid>/complaints/<uuid:complaint_uuid>/cancel/",
        PaymentComplaintCancelView.as_view(),
        name="payment-complaint-cancel",
    ),
]

user_access_urlpatterns = [
    path("entitlements/", PaymentEntitlementListView.as_view(), name="payment-entitlement-list"),
    path(
        "subscriptions/",
        PaymentSubscriptionListView.as_view(),
        name="payment-subscription-list",
    ),
    path(
        "subscriptions/<uuid:subscription_uuid>/cancel/",
        PaymentSubscriptionCancelView.as_view(),
        name="payment-subscription-cancel",
    ),
    path("access/", PaymentAccessSummaryView.as_view(), name="payment-access-summary"),
]

user_promotion_urlpatterns = [
    path(
        "promotion-codes/preview/",
        PaymentPromotionCodePreviewView.as_view(),
        name="payment-promotion-code-preview",
    ),
    path(
        "promotion-codes/redeem/",
        PaymentPromotionCodeRedeemView.as_view(),
        name="payment-promotion-code-redeem",
    ),
    path(
        "promotion-redemptions/",
        PaymentPromotionRedemptionListView.as_view(),
        name="payment-promotion-redemption-list",
    ),
]

admin_catalog_urlpatterns = [
    path(
        "admin/products/",
        PaymentAdminProductListCreateView.as_view(),
        name="payment-admin-product-list-create",
    ),
    path(
        "admin/products/<uuid:product_uuid>/",
        PaymentAdminProductDetailView.as_view(),
        name="payment-admin-product-detail",
    ),
    path(
        "admin/prices/",
        PaymentAdminPriceListCreateView.as_view(),
        name="payment-admin-price-list-create",
    ),
    path(
        "admin/prices/<uuid:price_uuid>/",
        PaymentAdminPriceDetailView.as_view(),
        name="payment-admin-price-detail",
    ),
    path(
        "admin/commission-policies/",
        PaymentAdminCommissionPolicyListCreateView.as_view(),
        name="payment-admin-commission-policy-list-create",
    ),
    path(
        "admin/commission-policies/<uuid:policy_uuid>/",
        PaymentAdminCommissionPolicyDetailView.as_view(),
        name="payment-admin-commission-policy-detail",
    ),
    path(
        "admin/provider-fee-policies/",
        PaymentAdminProviderFeePolicyListCreateView.as_view(),
        name="payment-admin-provider-fee-policy-list-create",
    ),
    path(
        "admin/provider-fee-policies/<uuid:policy_uuid>/",
        PaymentAdminProviderFeePolicyDetailView.as_view(),
        name="payment-admin-provider-fee-policy-detail",
    ),
    path(
        "admin/seller-accounts/",
        PaymentAdminSellerAccountListCreateView.as_view(),
        name="payment-admin-seller-account-list-create",
    ),
    path(
        "admin/seller-accounts/<uuid:seller_account_uuid>/",
        PaymentAdminSellerAccountDetailView.as_view(),
        name="payment-admin-seller-account-detail",
    ),
    path(
        "admin/seller-accounts/<uuid:seller_account_uuid>/approve/",
        PaymentAdminSellerAccountApproveView.as_view(),
        name="payment-admin-seller-account-approve",
    ),
    path(
        "admin/payouts/",
        PaymentAdminPayoutListCreateView.as_view(),
        name="payment-admin-payout-list-create",
    ),
    path(
        "admin/payouts/<uuid:payout_uuid>/",
        PaymentAdminPayoutDetailView.as_view(),
        name="payment-admin-payout-detail",
    ),
]

admin_checkout_urlpatterns = [
    path(
        "admin/checkout-sessions/",
        PaymentAdminCheckoutSessionListView.as_view(),
        name="payment-admin-checkout-session-list",
    ),
    path(
        "admin/checkout-sessions/<uuid:session_uuid>/resolve/",
        PaymentAdminCheckoutResolveView.as_view(),
        name="payment-admin-checkout-resolve",
    ),
    path(
        "admin/checkout-sessions/<uuid:session_uuid>/refunds/",
        PaymentAdminCheckoutRefundCreateView.as_view(),
        name="payment-admin-checkout-refund-create",
    ),
]

admin_operations_urlpatterns = [
    path(
        "admin/orders/",
        PaymentAdminOrderListView.as_view(),
        name="payment-admin-order-list",
    ),
    path(
        "admin/transactions/",
        PaymentAdminTransactionListView.as_view(),
        name="payment-admin-transaction-list",
    ),
    path(
        "admin/subscriptions/",
        PaymentAdminSubscriptionListView.as_view(),
        name="payment-admin-subscription-list",
    ),
    path(
        "admin/entitlements/",
        PaymentAdminEntitlementListView.as_view(),
        name="payment-admin-entitlement-list",
    ),
    path(
        "admin/refunds/",
        PaymentAdminRefundListView.as_view(),
        name="payment-admin-refund-list",
    ),
    path(
        "admin/refunds/<uuid:refund_uuid>/resolve/",
        PaymentAdminRefundResolveView.as_view(),
        name="payment-admin-refund-resolve",
    ),
    path(
        "admin/provider-events/",
        PaymentAdminProviderEventListView.as_view(),
        name="payment-admin-provider-event-list",
    ),
    path(
        "admin/operations/",
        PaymentOperationsSummaryView.as_view(),
        name="payment-admin-operations-summary",
    ),
]

admin_promotion_urlpatterns = [
    path(
        "admin/promotion-codes/",
        PaymentAdminPromotionCodeListCreateView.as_view(),
        name="payment-admin-promotion-code-list-create",
    ),
    path(
        "admin/promotion-codes/<uuid:promotion_uuid>/",
        PaymentAdminPromotionCodeDetailView.as_view(),
        name="payment-admin-promotion-code-detail",
    ),
    path(
        "admin/promotion-redemptions/",
        PaymentAdminPromotionRedemptionListView.as_view(),
        name="payment-admin-promotion-redemption-list",
    ),
]

admin_complaint_urlpatterns = [
    path(
        "admin/complaints/",
        PaymentComplaintAdminListView.as_view(),
        name="payment-admin-complaint-list",
    ),
    path(
        "admin/complaints/<uuid:complaint_uuid>/resolve/",
        PaymentComplaintAdminStatusUpdateView.as_view(),
        name="payment-admin-complaint-status-update",
    ),
    path(
        "admin/complaints/<uuid:complaint_uuid>/reopen/",
        PaymentComplaintAdminReopenView.as_view(),
        name="payment-admin-complaint-reopen",
    ),
]

urlpatterns = [
    *webhook_urlpatterns,
    *user_catalog_urlpatterns,
    *user_checkout_urlpatterns,
    *user_access_urlpatterns,
    *user_promotion_urlpatterns,
    *admin_catalog_urlpatterns,
    *admin_checkout_urlpatterns,
    *admin_operations_urlpatterns,
    *admin_promotion_urlpatterns,
    *admin_complaint_urlpatterns,
]
