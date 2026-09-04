import { routePath } from '@/lib/routes/path';

export const authApiPaths = {
    token: routePath('/api/v1/auth/token/'),
    tokenRefresh: routePath('/api/v1/auth/token/refresh/'),
    googleLogin: routePath('/api/v1/auth/oauth/google/login/'),
    facebookLogin: routePath('/api/v1/auth/oauth/facebook/login/'),
    socialSession: routePath('/api/v1/auth/oauth/session/'),
    socialOnboardingPreview: routePath(
        '/api/v1/auth/oauth/onboarding/preview/',
    ),
    socialOnboardingComplete: routePath(
        '/api/v1/auth/oauth/onboarding/complete/',
    ),
    logout: routePath('/api/v1/auth/logout/'),
    register: routePath('/api/v1/auth/register/'),
    me: routePath('/api/v1/auth/me/'),
    avatar: routePath('/api/v1/auth/me/avatar/'),
    account: routePath('/api/v1/auth/account/'),
    accountDataExport: routePath('/api/v1/auth/account/export/'),
    legalAccept: routePath('/api/v1/auth/legal/accept/'),
    passwordChange: routePath('/api/v1/auth/password/change/'),
    passwordResetRequest: routePath('/api/v1/auth/password/reset/request/'),
    passwordResetConfirm: routePath('/api/v1/auth/password/reset/confirm/'),
    // PANEL-03: the same token, one lock more. Accepting a school's invitation
    // sets the password and verifies the address, because sign-in refuses on
    // the second and a plain reset never touches it.
    invitationAccept: routePath('/api/v1/auth/invitation/accept/'),
    emailVerificationRequest: routePath(
        '/api/v1/auth/email/verification/request/',
    ),
    emailVerificationConfirm: routePath(
        '/api/v1/auth/email/verification/confirm/',
    ),
    profileSecurity: routePath('/api/v1/auth/profile/security/'),
    preferences: routePath('/api/v1/auth/preferences/'),
    notifications: routePath('/api/v1/auth/notifications/'),
    notificationRead: routePath(
        '/api/v1/auth/notifications/{notificationUuid}/read/',
    ),
    notificationsReadAll: routePath('/api/v1/auth/notifications/read-all/'),
} as const;
