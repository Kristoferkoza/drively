import { routePath } from '@/lib/routes/path';

export const driverZoneApiPaths = {
    posts: routePath('/api/v1/driver-zone/posts/'),
    postDetail: routePath('/api/v1/driver-zone/posts/{postUuid}/'),
    postCtaRedirect: routePath(
        '/api/v1/driver-zone/posts/{postUuid}/cta-redirect/',
    ),
    postKinds: routePath('/api/v1/driver-zone/post-kinds/'),
    postFilters: routePath('/api/v1/driver-zone/post-filters/'),
    glossary: routePath('/api/v1/driver-zone/glossary/'),
    careerGoals: routePath('/api/v1/driver-zone/career-goals/'),
    examMistakes: routePath('/api/v1/driver-zone/exam-mistakes/'),
    preferences: routePath('/api/v1/driver-zone/preferences/'),
    recommendations: routePath('/api/v1/driver-zone/recommendations/'),
    submissionLimits: routePath('/api/v1/driver-zone/submission-limits/'),
    savedMaterials: routePath('/api/v1/driver-zone/saved-materials/'),
    savedMaterial: routePath(
        '/api/v1/driver-zone/posts/{postUuid}/saved-material/',
    ),
    completedMaterials: routePath('/api/v1/driver-zone/completed-materials/'),
    completedMaterial: routePath(
        '/api/v1/driver-zone/posts/{postUuid}/completed-material/',
    ),
    materialRating: routePath(
        '/api/v1/driver-zone/posts/{postUuid}/material-rating/',
    ),
    contentReport: routePath('/api/v1/driver-zone/posts/{postUuid}/report/'),
    moderationStats: routePath('/api/v1/driver-zone/moderation/stats/'),
    moderationSubmissions: routePath(
        '/api/v1/driver-zone/moderation/submissions/',
    ),
    moderationReviseSubmission: routePath(
        '/api/v1/driver-zone/moderation/submissions/{postUuid}/revise/',
    ),
    moderationResolveSubmission: routePath(
        '/api/v1/driver-zone/moderation/submissions/{postUuid}/resolve/',
    ),
    moderationReports: routePath('/api/v1/driver-zone/moderation/reports/'),
    moderationResolveReports: routePath(
        '/api/v1/driver-zone/moderation/posts/{postUuid}/resolve-reports/',
    ),
    legalUpdateSubscriptions: routePath(
        '/api/v1/driver-zone/legal-update-subscriptions/',
    ),
    legalUpdateSubscriptionDetail: routePath(
        '/api/v1/driver-zone/legal-update-subscriptions/{subscriptionUuid}/',
    ),
    reminders: routePath('/api/v1/driver-zone/reminders/'),
    reminderDetail: routePath('/api/v1/driver-zone/reminders/{reminderUuid}/'),
    jobAlerts: routePath('/api/v1/driver-zone/job-alerts/'),
    jobAlertDetail: routePath('/api/v1/driver-zone/job-alerts/{alertUuid}/'),
    savedJobOffers: routePath('/api/v1/driver-zone/saved-job-offers/'),
    savedJobOffer: routePath(
        '/api/v1/driver-zone/posts/{postUuid}/saved-job-offer/',
    ),
    renewJobOffer: routePath(
        '/api/v1/driver-zone/posts/{postUuid}/renew-job-offer/',
    ),
    educationalMaterialSubmissions: routePath(
        '/api/v1/driver-zone/educational-material-submissions/',
    ),
    jobOfferSubmissions: routePath(
        '/api/v1/driver-zone/job-offer-submissions/',
    ),
    mySubmissions: routePath('/api/v1/driver-zone/my-submissions/'),
} as const;
