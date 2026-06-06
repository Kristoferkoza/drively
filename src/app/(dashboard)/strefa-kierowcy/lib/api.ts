import 'server-only';

import { queryRequired, type QueryParams } from '@/server';
import { driverZoneApiPaths } from '@/server/api-paths/driver-zone';

import {
    driverZonePostKindsResponseSchema,
    driverZonePostsResponseSchema,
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

export const getDriverZonePostKinds = async (): Promise<
    DriverZonePostKindOption[]
> => {
    return queryRequired(
        driverZoneApiPaths.postKinds.format(),
        driverZonePostKindsResponseSchema,
        { select: (response) => response.items },
    );
};
