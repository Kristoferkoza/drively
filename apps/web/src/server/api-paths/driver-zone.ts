import { apiPath } from '@/lib/routes/path';

export const driverZoneApiPaths = {
    posts: apiPath('/api/v1/driver-zone/posts/'),
    postDetail: apiPath('/api/v1/driver-zone/posts/{postUuid}/'),
    postFilters: apiPath('/api/v1/driver-zone/post-filters/'),
    glossary: apiPath('/api/v1/driver-zone/glossary/'),
    examMistakes: apiPath('/api/v1/driver-zone/exam-mistakes/'),
    savedMaterials: apiPath('/api/v1/driver-zone/saved-materials/'),
    savedMaterial: apiPath(
        '/api/v1/driver-zone/posts/{postUuid}/saved-material/',
    ),
    completedMaterials: apiPath('/api/v1/driver-zone/completed-materials/'),
    completedMaterial: apiPath(
        '/api/v1/driver-zone/posts/{postUuid}/completed-material/',
    ),
    moderationStats: apiPath('/api/v1/driver-zone/moderation/stats/'),
    moderationSubmissions: apiPath(
        '/api/v1/driver-zone/moderation/submissions/',
    ),
    moderationReviseSubmission: apiPath(
        '/api/v1/driver-zone/moderation/submissions/{postUuid}/revise/',
    ),
    moderationResolveSubmission: apiPath(
        '/api/v1/driver-zone/moderation/submissions/{postUuid}/resolve/',
    ),
    legalUpdateSubscriptions: apiPath(
        '/api/v1/driver-zone/legal-update-subscriptions/',
    ),
    legalUpdateSubscriptionDetail: apiPath(
        '/api/v1/driver-zone/legal-update-subscriptions/{subscriptionUuid}/',
    ),
    declarations: apiPath('/api/v1/driver-zone/declarations/'),
    declarationDetail: apiPath(
        '/api/v1/driver-zone/declarations/{declarationUuid}/',
    ),
    reminders: apiPath('/api/v1/driver-zone/reminders/'),
    reminderDetail: apiPath('/api/v1/driver-zone/reminders/{reminderUuid}/'),
} as const;
