import 'server-only';

import { query, type QueryParams } from '@/server';
import { userCalendarApiPaths } from '@/server/api-paths/user-calendar';

import {
    rawUserCalendarRangeSchema,
    type UserCalendarRange,
} from '../_calendar/global-calendar-schemas';

interface UserCalendarRangeParams {
    dateFrom: string;
    dateTo: string;
}

const buildParams = ({
    dateFrom,
    dateTo,
}: UserCalendarRangeParams): QueryParams => ({
    dateFrom,
    dateTo,
});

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
            params: buildParams(params),
            fallback,
            fallbackStatuses: [401, 403],
        },
    );
};
