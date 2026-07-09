import { parseAsString } from 'nuqs/server';

import { createPaginationLoader } from '@/lib/pagination';

export const loadNotificationsSearchParams = createPaginationLoader({
    status: parseAsString.withDefault('all'),
});
