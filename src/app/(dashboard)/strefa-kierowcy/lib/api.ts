import 'server-only';

import { query, queryRequired, type QueryParams } from '@/server';
import { driverZoneApiPaths } from '@/server/api-paths/driver-zone';

import {
    driverZonePostFilterOptionsSchema,
    driverZonePostKindsResponseSchema,
    driverZonePostSchema,
    driverZonePostsResponseSchema,
    type DriverZonePost,
    type DriverZonePostFilterOptions,
    type DriverZonePostKind,
    type DriverZonePostKindOption,
    type DriverZonePostsResponse,
} from './schemas';

export interface DriverZonePostsParams {
    kind?: DriverZonePostKind;
    search?: string;
    licenseCategory?: string;
    tag?: string;
    city?: string;
    limit: number;
    offset: number;
}

const buildDriverZonePostsParams = ({
    kind,
    search,
    licenseCategory,
    tag,
    city,
    limit,
    offset,
}: DriverZonePostsParams): QueryParams => ({
    kind,
    search,
    licenseCategory,
    tag,
    city,
    limit,
    offset,
});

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
        { nullableStatuses: [401, 403, 404] },
    );
};

export const getDriverZonePostKinds = async (): Promise<
    DriverZonePostKindOption[]
> => {
    return queryRequired(
        driverZoneApiPaths.postKinds.format(),
        driverZonePostKindsResponseSchema,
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
