import { apiPath } from '@/lib/routes/path';

export const licensingApiPaths = {
    categories: apiPath('/api/v1/licensing/categories/'),
} as const;
