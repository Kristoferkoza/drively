import { routePath } from '@/lib/routes/path';

export const driverZoneApiPaths = {
    posts: routePath('/api/v1/driver-zone/posts/'),
    postDetail: routePath('/api/v1/driver-zone/posts/{postUuid}/'),
    postKinds: routePath('/api/v1/driver-zone/post-kinds/'),
    postFilters: routePath('/api/v1/driver-zone/post-filters/'),
    glossary: routePath('/api/v1/driver-zone/glossary/'),
    examMistakes: routePath('/api/v1/driver-zone/exam-mistakes/'),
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
    declarations: routePath('/api/v1/driver-zone/declarations/'),
    declarationDetail: routePath(
        '/api/v1/driver-zone/declarations/{declarationUuid}/',
    ),
    reminders: routePath('/api/v1/driver-zone/reminders/'),
    reminderDetail: routePath('/api/v1/driver-zone/reminders/{reminderUuid}/'),
} as const;
