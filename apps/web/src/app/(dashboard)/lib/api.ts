import 'server-only';

import { cache } from 'react';

import { queryRequired } from '@/server';
import { dashboardApiPaths } from '@/server/api-paths/dashboard';

import { rawDashboardNavStateSchema, type DashboardNavState } from './schemas';

/** Cached per request: the layout and the home screen both need it, otherwise two calls per page. */
export const getDashboardNavState = cache(
    async (): Promise<DashboardNavState> =>
        queryRequired(
            dashboardApiPaths.nav.format(),
            rawDashboardNavStateSchema,
        ),
);
