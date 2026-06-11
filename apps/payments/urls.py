from django.urls import path

from .views import (
    PaymentAccessSummaryView,
    PaymentAdminCheckoutRefundCreateView,
    PaymentAdminCheckoutResolveView,
    PaymentCheckoutSessionDetailView,
    PaymentCheckoutSessionListCreateView,
    PaymentComplaintAdminListView,
    PaymentComplaintAdminStatusUpdateView,
    PaymentComplaintCancelView,
    PaymentComplaintListCreateView,
    PaymentDemoWebhookView,
    PaymentEntitlementListView,
    PaymentOperationsSummaryView,
    PaymentProductListView,
    PaymentPromotionCodePreviewView,
    PaymentPromotionCodeRedeemView,
    PaymentPromotionRedemptionListView,
    PaymentSubscriptionCancelView,
    PaymentSubscriptionListView,
)

urlpatterns = [
    path(
        "provider-events/demo/",
        PaymentDemoWebhookView.as_view(),
        name="payment-demo-webhook",
    ),
    path("products/", PaymentProductListView.as_view(), name="payment-product-list"),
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
        "admin/operations/",
        PaymentOperationsSummaryView.as_view(),
        name="payment-admin-operations-summary",
    ),
    path("entitlements/", PaymentEntitlementListView.as_view(), name="payment-entitlement-list"),
    path(
        "promotion-codes/preview/",
        PaymentPromotionCodePreviewView.as_view(),
        name="payment-promotion-code-preview",
    ),
    path("promotion-codes/redeem/", PaymentPromotionCodeRedeemView.as_view(), name="payment-promotion-code-redeem"),
    path(
        "promotion-redemptions/",
        PaymentPromotionRedemptionListView.as_view(),
        name="payment-promotion-redemption-list",
    ),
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
