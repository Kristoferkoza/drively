from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    AccountOverviewView,
    EmailTokenObtainPairView,
    LogoutView,
    MeView,
    NotificationPreferencesView,
    PasswordChangeView,
    PasswordResetConfirmView,
    PasswordResetRequestView,
    RegisterView,
)

urlpatterns = [
    path("register/", RegisterView.as_view(), name="auth-register"),
    path("token/", EmailTokenObtainPairView.as_view(), name="token-obtain-pair"),
    path("token/refresh/", TokenRefreshView.as_view(), name="token-refresh"),
    path("logout/", LogoutView.as_view(), name="auth-logout"),
    path("me/", MeView.as_view(), name="auth-me"),
    path("account/", AccountOverviewView.as_view(), name="auth-account"),
    path(
        "preferences/",
        NotificationPreferencesView.as_view(),
        name="auth-preferences",
    ),
    path(
        "password/change/",
        PasswordChangeView.as_view(),
        name="auth-password-change",
    ),
    path(
        "password/reset/request/",
        PasswordResetRequestView.as_view(),
        name="auth-password-reset-request",
    ),
    path(
        "password/reset/confirm/",
        PasswordResetConfirmView.as_view(),
        name="auth-password-reset-confirm",
    ),
]
