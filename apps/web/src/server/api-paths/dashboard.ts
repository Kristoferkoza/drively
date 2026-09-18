import { apiPath } from '@/lib/routes/path';

export const dashboardApiPaths = {
    nav: apiPath('/api/v1/dashboard/nav/'),
    workDay: apiPath('/api/v1/dashboard/praca/'),
} as const;
