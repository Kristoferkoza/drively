import 'server-only';

import { query, queryRequired, type QueryParams } from '@/server';
import { driverZoneApiPaths } from '@/server/api-paths/driver-zone';

import {
    driverZonePostKindsResponseSchema,
    driverZonePostSchema,
    driverZonePostsResponseSchema,
    type DriverZonePost,
    type DriverZonePostKind,
    type DriverZonePostKindOption,
    type DriverZonePostsResponse,
} from './schemas';

interface DriverZonePostsParams {
    kind?: DriverZonePostKind;
    limit: number;
    offset: number;
}

const buildDriverZonePostsParams = ({
    kind,
    limit,
    offset,
}: DriverZonePostsParams): QueryParams => ({
    kind,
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
