import { routePath } from '@/lib/routes/path';

export const driverZoneApiPaths = {
    posts: routePath('/api/v1/driver-zone/posts/'),
    postDetail: routePath('/api/v1/driver-zone/posts/{postUuid}/'),
    postKinds: routePath('/api/v1/driver-zone/post-kinds/'),
    postFilters: routePath('/api/v1/driver-zone/post-filters/'),
    glossary: routePath('/api/v1/driver-zone/glossary/'),
    careerGoals: routePath('/api/v1/driver-zone/career-goals/'),
    examMistakes: routePath('/api/v1/driver-zone/exam-mistakes/'),
    preferences: routePath('/api/v1/driver-zone/preferences/'),
    recommendations: routePath('/api/v1/driver-zone/recommendations/'),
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
    legalUpdateSubscriptions: routePath(
        '/api/v1/driver-zone/legal-update-subscriptions/',
    ),
    legalUpdateSubscriptionDetail: routePath(
        '/api/v1/driver-zone/legal-update-subscriptions/{subscriptionUuid}/',
    ),
    reminders: routePath('/api/v1/driver-zone/reminders/'),
    reminderDetail: routePath('/api/v1/driver-zone/reminders/{reminderUuid}/'),
} as const;
