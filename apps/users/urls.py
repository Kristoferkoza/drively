from django.urls import path

from apps.users.api.auth import (
    EmailTokenObtainPairView,
    EmailVerifiedTokenRefreshView,
    LogoutView,
    RegisterView,
)
from apps.users.api.email_verification import (
    EmailVerificationConfirmView,
    EmailVerificationRequestView,
)
from apps.users.api.notifications import (
    NotificationInboxView,
    NotificationPreferencesView,
    NotificationReadAllView,
    NotificationReadView,
)
from apps.users.api.password import (
    PasswordChangeView,
    PasswordResetConfirmView,
    PasswordResetRequestView,
)
from apps.users.api.profile import (
    AccountOverviewView,
    MeView,
    ProfileSecurityView,
)

urlpatterns = [
    path("register/", RegisterView.as_view(), name="auth-register"),
    path("token/", EmailTokenObtainPairView.as_view(), name="token-obtain-pair"),
    path(
        "token/refresh/",
        EmailVerifiedTokenRefreshView.as_view(),
        name="token-refresh",
    ),
    path("logout/", LogoutView.as_view(), name="auth-logout"),
    path("me/", MeView.as_view(), name="auth-me"),
    path("account/", AccountOverviewView.as_view(), name="auth-account"),
    path(
        "profile/security/",
        ProfileSecurityView.as_view(),
        name="auth-profile-security",
    ),
    path(
        "email/verification/request/",
        EmailVerificationRequestView.as_view(),
        name="auth-email-verification-request",
    ),
    path(
        "email/verification/confirm/",
        EmailVerificationConfirmView.as_view(),
        name="auth-email-verification-confirm",
    ),
    path(
        "preferences/",
        NotificationPreferencesView.as_view(),
        name="auth-preferences",
    ),
    path(
        "notifications/",
        NotificationInboxView.as_view(),
        name="auth-notifications",
    ),
    path(
        "notifications/read-all/",
        NotificationReadAllView.as_view(),
        name="auth-notifications-read-all",
    ),
    path(
        "notifications/<uuid:notification_uuid>/read/",
        NotificationReadView.as_view(),
        name="auth-notification-read",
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
