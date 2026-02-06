import { query } from '@/server';

import { rawDashboardNavStateSchema, type DashboardNavState } from './schemas';

const DASHBOARD_NAV_STATE_PATH = '/api/v1/nav-state';

export const getDashboardNavState =
    async (): Promise<DashboardNavState | null> =>
        query(DASHBOARD_NAV_STATE_PATH, rawDashboardNavStateSchema);
