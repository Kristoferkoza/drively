import 'server-only';

import { query, queryRequired } from '@/server';
import { driverZoneApiPaths } from '@/server/api-paths/driver-zone';

import {
    driverZoneLegalUpdateSubscriptionsResponseSchema,
    driverZonePostFilterOptionsSchema,
    driverZonePostSchema,
    driverZonePostsResponseSchema,
    driverZoneRemindersResponseSchema,
    type DriverZoneLegalUpdateSubscription,
    type DriverZonePost,
    type DriverZonePostFilterOptions,
    type DriverZonePostKind,
    type DriverZonePostsResponse,
    type DriverZoneReminder,
} from '../schemas';
import {
    buildDriverZonePostsParams,
    type DriverZonePaginationParams,
    type DriverZonePostsParams,
} from './params';

export const getDriverZonePosts = async (
    params: DriverZonePostsParams,
): Promise<DriverZonePostsResponse> => {
    return queryRequired(
        driverZoneApiPaths.posts.format(),
        driverZonePostsResponseSchema,
        { params: buildDriverZonePostsParams(params) },
    );
};

export const getDriverZonePost = async (
    postUuid: string,
): Promise<DriverZonePost | null> => {
    return query(
        driverZoneApiPaths.postDetail.format({ postUuid }),
        driverZonePostSchema,
    );
};

export const getSavedDriverZoneMaterials = async (
    params: DriverZonePaginationParams,
): Promise<DriverZonePostsResponse> => {
    return queryRequired(
        driverZoneApiPaths.savedMaterials.format(),
        driverZonePostsResponseSchema,
        { params },
    );
};

export const getCompletedDriverZoneMaterials = async (
    params: DriverZonePaginationParams,
): Promise<DriverZonePostsResponse> => {
    return queryRequired(
        driverZoneApiPaths.completedMaterials.format(),
        driverZonePostsResponseSchema,
        { params },
    );
};

export const getDriverZoneLegalUpdateSubscriptions = async (): Promise<
    DriverZoneLegalUpdateSubscription[]
> => {
    return queryRequired(
        driverZoneApiPaths.legalUpdateSubscriptions.format(),
        driverZoneLegalUpdateSubscriptionsResponseSchema,
        { select: (response) => response.items },
    );
};

export const getDriverZoneReminders = async (): Promise<
    DriverZoneReminder[]
> => {
    return queryRequired(
        driverZoneApiPaths.reminders.format(),
        driverZoneRemindersResponseSchema,
        { select: (response) => response.items },
    );
};

export const getDriverZonePostFilterOptions = async (
    kind: DriverZonePostKind,
): Promise<DriverZonePostFilterOptions> => {
    return queryRequired(
        driverZoneApiPaths.postFilters.format(),
        driverZonePostFilterOptionsSchema,
        { params: { kind } },
    );
};
