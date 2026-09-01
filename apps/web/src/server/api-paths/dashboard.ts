import { routePath } from '@/lib/routes/path';

export const dashboardApiPaths = {
    nav: routePath('/api/v1/dashboard/nav/'),
    workDay: routePath('/api/v1/dashboard/praca/'),
} as const;
