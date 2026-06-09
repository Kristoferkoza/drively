from django.urls import path

from .views import (
    PaymentAccessSummaryView,
    PaymentCheckoutSessionCreateView,
    PaymentCheckoutSessionDetailView,
    PaymentEntitlementListView,
    PaymentProductListView,
)

urlpatterns = [
    path("products/", PaymentProductListView.as_view(), name="payment-product-list"),
    path(
        "checkout-sessions/",
        PaymentCheckoutSessionCreateView.as_view(),
        name="payment-checkout-session-create",
    ),
    path(
        "checkout-sessions/<uuid:session_uuid>/",
        PaymentCheckoutSessionDetailView.as_view(),
        name="payment-checkout-session-detail",
    ),
    path("entitlements/", PaymentEntitlementListView.as_view(), name="payment-entitlement-list"),
    path("access/", PaymentAccessSummaryView.as_view(), name="payment-access-summary"),
]
