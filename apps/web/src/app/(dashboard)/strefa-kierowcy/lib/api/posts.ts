import 'server-only';

import { queryRequired } from '@/server';
import { driverZoneApiPaths } from '@/server/api-paths/driver-zone';

import {
    driverZoneLegalUpdateSubscriptionsResponseSchema,
    driverZonePostFilterOptionsSchema,
    driverZonePostsResponseSchema,
    driverZoneRemindersResponseSchema,
    type DriverZoneLegalUpdateSubscription,
    type DriverZonePostFilterOptions,
    type DriverZonePostKind,
    type DriverZonePostsResponse,
    type DriverZoneReminder,
} from '../schemas';
import {
    buildDriverZonePaginationParams,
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

export const getSavedDriverZoneMaterials = async (
    params: DriverZonePaginationParams,
): Promise<DriverZonePostsResponse> => {
    return queryRequired(
        driverZoneApiPaths.savedMaterials.format(),
        driverZonePostsResponseSchema,
        { params: buildDriverZonePaginationParams(params) },
    );
};

export const getCompletedDriverZoneMaterials = async (
    params: DriverZonePaginationParams,
): Promise<DriverZonePostsResponse> => {
    return queryRequired(
        driverZoneApiPaths.completedMaterials.format(),
        driverZonePostsResponseSchema,
        { params: buildDriverZonePaginationParams(params) },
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
