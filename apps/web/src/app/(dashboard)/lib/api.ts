import 'server-only';

import { cache } from 'react';

import { queryRequired } from '@/server';
import { dashboardApiPaths } from '@/server/api-paths/dashboard';

import { rawDashboardNavStateSchema, type DashboardNavState } from './schemas';

/**
 * Cached per request, because the layout and the home screen both need it and
 * without this that is two calls to the backend to render one page.
 */
export const getDashboardNavState = cache(
    async (): Promise<DashboardNavState> =>
        queryRequired(
            dashboardApiPaths.nav.format(),
            rawDashboardNavStateSchema,
        ),
);
