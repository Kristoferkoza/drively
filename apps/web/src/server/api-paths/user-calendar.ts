import { apiPath } from '@/lib/routes/path';

export const userCalendarApiPaths = {
    range: apiPath('/api/v1/schools/calendar/range/'),
} as const;
