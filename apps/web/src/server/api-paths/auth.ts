import { apiPath } from '@/lib/routes/path';

export const authApiPaths = {
    token: apiPath('/api/v1/auth/token/'),
    tokenRefresh: apiPath('/api/v1/auth/token/refresh/'),
    googleLogin: apiPath('/api/v1/auth/oauth/google/login/'),
    facebookLogin: apiPath('/api/v1/auth/oauth/facebook/login/'),
    socialSession: apiPath('/api/v1/auth/oauth/session/'),
    socialOnboardingPreview: apiPath('/api/v1/auth/oauth/onboarding/preview/'),
    socialOnboardingComplete: apiPath(
        '/api/v1/auth/oauth/onboarding/complete/',
    ),
    logout: apiPath('/api/v1/auth/logout/'),
    register: apiPath('/api/v1/auth/register/'),
    me: apiPath('/api/v1/auth/me/'),
    avatar: apiPath('/api/v1/auth/me/avatar/'),
    account: apiPath('/api/v1/auth/account/'),
    accountDataExport: apiPath('/api/v1/auth/account/export/'),
    legalAccept: apiPath('/api/v1/auth/legal/accept/'),
    passwordChange: apiPath('/api/v1/auth/password/change/'),
    passwordResetRequest: apiPath('/api/v1/auth/password/reset/request/'),
    passwordResetConfirm: apiPath('/api/v1/auth/password/reset/confirm/'),
    // Asked when the page opens; it does not spend the link.
    passwordResetCheck: apiPath('/api/v1/auth/password/reset/check/'),
    // The same token, one lock more. Accepting a school's invitation
    // sets the password and verifies the address, because sign-in refuses on
    // the second and a plain reset never touches it.
    invitationAccept: apiPath('/api/v1/auth/invitation/accept/'),
    invitationCheck: apiPath('/api/v1/auth/invitation/check/'),
    emailVerificationRequest: apiPath(
        '/api/v1/auth/email/verification/request/',
    ),
    emailVerificationConfirm: apiPath(
        '/api/v1/auth/email/verification/confirm/',
    ),
    profileSecurity: apiPath('/api/v1/auth/profile/security/'),
    preferences: apiPath('/api/v1/auth/preferences/'),
    notifications: apiPath('/api/v1/auth/notifications/'),
    notificationRead: apiPath(
        '/api/v1/auth/notifications/{notificationUuid}/read/',
    ),
    notificationsReadAll: apiPath('/api/v1/auth/notifications/read-all/'),
} as const;
