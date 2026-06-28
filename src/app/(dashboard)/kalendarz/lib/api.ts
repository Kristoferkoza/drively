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

const buildParams = ({ dateFrom, dateTo }: UserCalendarRangeParams): QueryParams => ({
    dateFrom,
    dateTo,
});

const EMPTY_RANGE: UserCalendarRange = {
    dateFrom: '',
    dateTo: '',
    timezone: '',
    events: [],
    legend: [],
};

export const getUserCalendarRange = async (
    params: UserCalendarRangeParams,
): Promise<UserCalendarRange> => {
    return query(
        userCalendarApiPaths.range.format(),
        rawUserCalendarRangeSchema,
        {
            params: buildParams(params),
            fallback: EMPTY_RANGE,
            fallbackStatuses: [401, 403],
        },
    );
};
