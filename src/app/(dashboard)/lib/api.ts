import 'server-only';

import { api } from '@/server';
import { dashboardApiPaths } from '@/server/api-paths/dashboard';

import { rawDashboardNavStateSchema, type DashboardNavState } from './schemas';

export const getDashboardNavState = async (): Promise<DashboardNavState> => {
    const response = await api.get(dashboardApiPaths.nav.format());
    if (!response.ok) {
        throw new Error('DASHBOARD_NAV_STATE_FETCH_FAILED');
    }

    const raw = await response.json();
    return rawDashboardNavStateSchema.parse(raw);
};
