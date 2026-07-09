import 'server-only';

import { queryRequired } from '@/server';
import { dashboardApiPaths } from '@/server/api-paths/dashboard';

import { rawDashboardNavStateSchema, type DashboardNavState } from './schemas';

export const getDashboardNavState = async (): Promise<DashboardNavState> => {
    return queryRequired(
        dashboardApiPaths.nav.format(),
        rawDashboardNavStateSchema,
    );
};
