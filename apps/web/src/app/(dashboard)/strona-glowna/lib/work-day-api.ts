import 'server-only';

import { query } from '@/server';
import { dashboardApiPaths } from '@/server/api-paths/dashboard';

import { rawWorkDaySchema, type WorkDayEntry } from './work-day';

// An empty list is a real answer, not a failure, so a refusal of this block must not take the home screen down.
export const getWorkDay = async (): Promise<WorkDayEntry[]> =>
    query(dashboardApiPaths.workDay.format(), rawWorkDaySchema, {
        fallback: [],
    });
