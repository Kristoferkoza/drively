from django.urls import path

from apps.users.api.auth import (
    EmailTokenObtainPairView,
    EmailVerifiedTokenRefreshView,
    LogoutView,
    RegisterView,
)
from apps.users.api.email_events import ResendEmailWebhookView
from apps.users.api.email_verification import (
    EmailVerificationConfirmView,
    EmailVerificationRequestView,
)
from apps.users.api.legal import LegalAcceptanceView, LegalConsentReportView
from apps.users.api.notifications import (
    NotificationInboxView,
    NotificationPreferencesView,
    NotificationReadAllView,
    NotificationReadView,
)
from apps.users.api.password import (
    PasswordChangeView,
    PasswordResetConfirmView,
    PasswordResetLinkCheckView,
    PasswordResetRequestView,
    SchoolInvitationAcceptView,
    SchoolInvitationLinkCheckView,
)
from apps.users.api.profile import (
    AccountDataExportView,
    AccountOverviewView,
    MeView,
    ProfileAvatarView,
    ProfileSecurityView,
)
from apps.users.api.social_auth import (
    SocialAuthOnboardingCompleteView,
    SocialAuthOnboardingPreviewView,
    SocialAuthSessionView,
    SocialOAuthCallbackView,
    SocialOAuthStartView,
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
    path(
        "oauth/<str:provider>/login/",
        SocialOAuthStartView.as_view(),
        name="auth-oauth-login",
    ),
    path(
        "oauth/<str:provider>/callback/",
        SocialOAuthCallbackView.as_view(),
        name="auth-oauth-callback",
    ),
    path(
        "oauth/session/",
        SocialAuthSessionView.as_view(),
        name="auth-oauth-session",
    ),
    path(
        "oauth/onboarding/preview/",
        SocialAuthOnboardingPreviewView.as_view(),
        name="auth-oauth-onboarding-preview",
    ),
    path(
        "oauth/onboarding/complete/",
        SocialAuthOnboardingCompleteView.as_view(),
        name="auth-oauth-onboarding-complete",
    ),
    path("me/", MeView.as_view(), name="auth-me"),
    path("me/avatar/", ProfileAvatarView.as_view(), name="auth-me-avatar"),
    path("account/", AccountOverviewView.as_view(), name="auth-account"),
    path(
        "account/export/",
        AccountDataExportView.as_view(),
        name="auth-account-export",
    ),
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
        "email-events/resend/",
        ResendEmailWebhookView.as_view(),
        name="auth-email-events-resend",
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
        "legal/accept/",
        LegalAcceptanceView.as_view(),
        name="auth-legal-accept",
    ),
    path(
        "legal/report/",
        LegalConsentReportView.as_view(),
        name="auth-legal-report",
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
    path(
        "invitation/accept/",
        SchoolInvitationAcceptView.as_view(),
        name="auth-school-invitation-accept",
    ),
    path(
        "password/reset/check/",
        PasswordResetLinkCheckView.as_view(),
        name="auth-password-reset-check",
    ),
    path(
        "invitation/check/",
        SchoolInvitationLinkCheckView.as_view(),
        name="auth-school-invitation-check",
    ),
]
