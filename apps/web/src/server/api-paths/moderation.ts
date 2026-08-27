import { routePath } from '@/lib/routes/path';

export const moderationApiPaths = {
    reviewReport: routePath('/api/v1/schools/reviews/{reviewUuid}/report/'),
} as const;
