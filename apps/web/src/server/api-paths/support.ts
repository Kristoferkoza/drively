import { apiPath } from '@/lib/routes/path';

export const supportApiPaths = {
    reports: apiPath('/api/v1/support/reports/'),
} as const;
