import 'server-only';

import { query } from '@/server';
import { userCalendarApiPaths } from '@/server/api-paths/user-calendar';

import {
    rawUserCalendarRangeSchema,
    type UserCalendarRange,
} from '../calendar/global-calendar-schemas';

type UserCalendarRangeParams = {
    dateFrom: string;
    dateTo: string;
};

export const getUserCalendarRange = async (
    params: UserCalendarRangeParams,
): Promise<UserCalendarRange> => {
    const fallback: UserCalendarRange = {
        dateFrom: params.dateFrom,
        dateTo: params.dateTo,
        timezone: '',
        events: [],
        legend: [],
    };
    return query(
        userCalendarApiPaths.range.format(),
        rawUserCalendarRangeSchema,
        {
            params,
            fallback,
            fallbackStatuses: [401, 403],
        },
    );
};
