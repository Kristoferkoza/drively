import 'server-only';

import { query } from '@/server';
import { dashboardApiPaths } from '@/server/api-paths/dashboard';

import { rawWorkDaySchema, type WorkDayEntry } from './workDay';

/**
 * What this person has on today, per school they work at.
 *
 * An empty list is a real answer, not a failure: somebody whose day holds
 * nothing is still shown their schools and the way in. The fallback names the
 * statuses it absorbs, because a `fallback` without `fallbackStatuses` never
 * fires and the whole home screen would go down with this one block.
 */
export const getWorkDay = async (): Promise<WorkDayEntry[]> =>
    query(dashboardApiPaths.workDay.format(), rawWorkDaySchema, {
        fallback: [],
        fallbackStatuses: [401, 403, 404],
    });
