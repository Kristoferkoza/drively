import 'server-only';

import { cache } from 'react';

import {
    rawCourseReadinessSchema,
    type CourseReadiness,
} from '@/lib/course-readiness/schemas';
import {
    rawDrivingHourBalancesSchema,
    type DrivingHourBalance,
} from '@/lib/school-services';
import { query, type QueryParams } from '@/server';
import { myCoursesApiPaths } from '@/server/api-paths/my-courses';

import {
    getBookableDaysMonthRange,
    getNextFreeSlotSearchRange,
} from '../../calendar/student-calendar-adapter';
import {
    rawStudentBookableDaysSchema,
    rawStudentCalendarRangeSchema,
    type NextFreeSlotLookup,
    type StudentCalendarRange,
} from '../../calendar/student-calendar-schemas';
import {
    rawMyCourseSchema,
    rawMyCoursesSchema,
    type MyCourse,
} from '../schemas';
import type { MyServiceOrderParams } from '../service-order-params';
import {
    rawMyServiceOrdersResponseSchema,
    type MyServiceOrdersResponse,
} from '../service-orders';

const buildMyServiceOrderParams = ({
    search,
    status,
    fulfillmentStatus,
    serviceType,
    fulfillmentType,
    limit,
    offset,
}: MyServiceOrderParams): QueryParams => ({
    q: search,
    status,
    fulfillmentStatus,
    serviceType,
    fulfillmentType,
    limit,
    offset,
});

export const getMyServiceOrders = async (
    params: MyServiceOrderParams = {},
): Promise<MyServiceOrdersResponse> => {
    return query(
        myCoursesApiPaths.serviceOrders.format(),
        rawMyServiceOrdersResponseSchema,
        {
            params: buildMyServiceOrderParams(params),
            fallback: { orders: [], ordersTotalCount: 0 },
            fallbackStatuses: [403, 404],
        },
    );
};

export const getMyDrivingHourBalances = async (): Promise<
    DrivingHourBalance[]
> => {
    return query(
        myCoursesApiPaths.drivingHourBalances.format(),
        rawDrivingHourBalancesSchema,
        {
            fallback: [],
            fallbackStatuses: [403, 404],
        },
    );
};

export const getMyCourses = async (): Promise<MyCourse[]> => {
    return query(myCoursesApiPaths.list.format(), rawMyCoursesSchema, {
        fallback: [],
        fallbackStatuses: [403, 404],
    });
};

export const getMyCourse = cache(
    async (uuid: string): Promise<MyCourse | null> =>
        query(
            myCoursesApiPaths.detail.format({ courseUuid: uuid }),
            rawMyCourseSchema,
            { nullableStatuses: [403, 404] },
        ),
);

type MyCourseCalendarRangeParams = {
    dateFrom: string;
    dateTo: string;
};

export const getMyCourseCalendarRange = async (
    uuid: string,
    params: MyCourseCalendarRangeParams,
): Promise<StudentCalendarRange | null> => {
    return query(
        myCoursesApiPaths.calendarRange.format({ courseUuid: uuid }),
        rawStudentCalendarRangeSchema,
        {
            params,
            nullableStatuses: [400, 403, 404],
        },
    );
};

// Null when the read fails: the marks are a hint, so the page still renders without them.
export const getMyCourseBookableDays = async (
    uuid: string,
    month: Date,
): Promise<readonly string[] | null> => {
    try {
        const days = await query(
            myCoursesApiPaths.calendarBookableDays.format({ courseUuid: uuid }),
            rawStudentBookableDaysSchema,
            {
                params: getBookableDaysMonthRange(month),
                nullableStatuses: [400, 403, 404],
            },
        );
        return days?.bookableDays ?? null;
    } catch (error) {
        console.error('[getMyCourseBookableDays] Failed to load days:', error);
        return null;
    }
};

// Null when the range read fails, so a failed lookup never reads as "no free slots".
export const getMyCourseNextFreeSlot = async (
    uuid: string,
    weekEnd: Date,
): Promise<NextFreeSlotLookup | null> => {
    const range = getNextFreeSlotSearchRange(weekEnd, new Date());
    const calendar = await getMyCourseCalendarRange(uuid, range);
    if (!calendar) return null;

    const slot = calendar.events.find(
        (event) => event.type === 'bookable_slot',
    );

    return {
        searchedUntil: range.dateTo,
        slot: slot ? { date: slot.date, startTime: slot.startTime } : null,
    };
};

export const getMyCourseReadiness = cache(
    async (uuid: string): Promise<CourseReadiness | null> =>
        query(
            myCoursesApiPaths.readiness.format({ courseUuid: uuid }),
            rawCourseReadinessSchema,
            { nullableStatuses: [403, 404] },
        ),
);
