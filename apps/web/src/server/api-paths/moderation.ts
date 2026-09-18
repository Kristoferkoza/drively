import { apiPath } from '@/lib/routes/path';

export const moderationApiPaths = {
    reviewReport: apiPath('/api/v1/schools/reviews/{reviewUuid}/report/'),
} as const;
