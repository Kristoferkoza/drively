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
    rawStudentCalendarRangeSchema,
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

export const getMyCourseReadiness = cache(
    async (uuid: string): Promise<CourseReadiness | null> =>
        query(
            myCoursesApiPaths.readiness.format({ courseUuid: uuid }),
            rawCourseReadinessSchema,
            { nullableStatuses: [403, 404] },
        ),
);
