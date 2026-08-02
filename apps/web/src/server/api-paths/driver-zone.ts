import { path } from '@/server/path';

export const driverZoneApiPaths = {
    posts: path('/api/v1/driver-zone/posts/'),
    postDetail: path('/api/v1/driver-zone/posts/{postUuid}/'),
    postCtaRedirect: path('/api/v1/driver-zone/posts/{postUuid}/cta-redirect/'),
    postKinds: path('/api/v1/driver-zone/post-kinds/'),
    postFilters: path('/api/v1/driver-zone/post-filters/'),
    glossary: path('/api/v1/driver-zone/glossary/'),
    careerGoals: path('/api/v1/driver-zone/career-goals/'),
    examMistakes: path('/api/v1/driver-zone/exam-mistakes/'),
    preferences: path('/api/v1/driver-zone/preferences/'),
    recommendations: path('/api/v1/driver-zone/recommendations/'),
    submissionLimits: path('/api/v1/driver-zone/submission-limits/'),
    savedMaterials: path('/api/v1/driver-zone/saved-materials/'),
    savedMaterial: path('/api/v1/driver-zone/posts/{postUuid}/saved-material/'),
    completedMaterials: path('/api/v1/driver-zone/completed-materials/'),
    completedMaterial: path(
        '/api/v1/driver-zone/posts/{postUuid}/completed-material/',
    ),
    materialRating: path(
        '/api/v1/driver-zone/posts/{postUuid}/material-rating/',
    ),
    contentReport: path('/api/v1/driver-zone/posts/{postUuid}/report/'),
    moderationStats: path('/api/v1/driver-zone/moderation/stats/'),
    moderationSubmissions: path('/api/v1/driver-zone/moderation/submissions/'),
    moderationReviseSubmission: path(
        '/api/v1/driver-zone/moderation/submissions/{postUuid}/revise/',
    ),
    moderationResolveSubmission: path(
        '/api/v1/driver-zone/moderation/submissions/{postUuid}/resolve/',
    ),
    moderationReports: path('/api/v1/driver-zone/moderation/reports/'),
    moderationResolveReports: path(
        '/api/v1/driver-zone/moderation/posts/{postUuid}/resolve-reports/',
    ),
    legalUpdateSubscriptions: path(
        '/api/v1/driver-zone/legal-update-subscriptions/',
    ),
    legalUpdateSubscriptionDetail: path(
        '/api/v1/driver-zone/legal-update-subscriptions/{subscriptionUuid}/',
    ),
    reminders: path('/api/v1/driver-zone/reminders/'),
    reminderDetail: path('/api/v1/driver-zone/reminders/{reminderUuid}/'),
    jobAlerts: path('/api/v1/driver-zone/job-alerts/'),
    jobAlertDetail: path('/api/v1/driver-zone/job-alerts/{alertUuid}/'),
    savedJobOffers: path('/api/v1/driver-zone/saved-job-offers/'),
    savedJobOffer: path(
        '/api/v1/driver-zone/posts/{postUuid}/saved-job-offer/',
    ),
    renewJobOffer: path(
        '/api/v1/driver-zone/posts/{postUuid}/renew-job-offer/',
    ),
    educationalMaterialSubmissions: path(
        '/api/v1/driver-zone/educational-material-submissions/',
    ),
    jobOfferSubmissions: path('/api/v1/driver-zone/job-offer-submissions/'),
    mySubmissions: path('/api/v1/driver-zone/my-submissions/'),
} as const;
