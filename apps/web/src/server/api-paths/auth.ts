import { path } from '@/server/path';

export const authApiPaths = {
    token: path('/api/v1/auth/token/'),
    tokenRefresh: path('/api/v1/auth/token/refresh/'),
    googleLogin: path('/api/v1/auth/oauth/google/login/'),
    facebookLogin: path('/api/v1/auth/oauth/facebook/login/'),
    socialSession: path('/api/v1/auth/oauth/session/'),
    socialOnboardingPreview: path('/api/v1/auth/oauth/onboarding/preview/'),
    socialOnboardingComplete: path('/api/v1/auth/oauth/onboarding/complete/'),
    logout: path('/api/v1/auth/logout/'),
    register: path('/api/v1/auth/register/'),
    me: path('/api/v1/auth/me/'),
    avatar: path('/api/v1/auth/me/avatar/'),
    account: path('/api/v1/auth/account/'),
    passwordChange: path('/api/v1/auth/password/change/'),
    passwordResetRequest: path('/api/v1/auth/password/reset/request/'),
    passwordResetConfirm: path('/api/v1/auth/password/reset/confirm/'),
    emailVerificationRequest: path('/api/v1/auth/email/verification/request/'),
    emailVerificationConfirm: path('/api/v1/auth/email/verification/confirm/'),
    profileSecurity: path('/api/v1/auth/profile/security/'),
    preferences: path('/api/v1/auth/preferences/'),
    notifications: path('/api/v1/auth/notifications/'),
    notificationRead: path(
        '/api/v1/auth/notifications/{notificationUuid}/read/',
    ),
    notificationsReadAll: path('/api/v1/auth/notifications/read-all/'),
} as const;
