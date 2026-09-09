import 'server-only';

import {
    buildDriverZonePostsParams,
    type DriverZonePostsParams,
} from '@/app/(dashboard)/strefa-kierowcy/lib/api/params';
import {
    driverZoneExamMistakesResponseSchema,
    driverZoneGlossaryTermsResponseSchema,
    driverZonePostFilterOptionsSchema,
    driverZonePostSchema,
    driverZonePostsResponseSchema,
    type DriverZoneExamMistake,
    type DriverZoneGlossaryTerm,
    type DriverZonePost,
    type DriverZonePostFilterOptions,
    type DriverZonePostKind,
    type DriverZonePostsResponse,
} from '@/app/(dashboard)/strefa-kierowcy/lib/schemas';
import { driverZoneApiPaths } from '@/server/api-paths/driver-zone';
import { publicQuery } from '@/server/public-api';

// The same endpoints the signed-in tree calls, through `publicQuery` instead of
// the authenticated client: it sends no cookies, so these pages stay ISR cacheable
// and the answer cannot contain anything about a reader.

const EMPTY_POSTS: DriverZonePostsResponse = { items: [], totalCount: 0 };

export const getPublicDriverZonePosts = async (
    params: DriverZonePostsParams,
): Promise<DriverZonePostsResponse> => {
    const response = await publicQuery(
        driverZoneApiPaths.posts.format(),
        driverZonePostsResponseSchema,
        { params: buildDriverZonePostsParams(params) },
    );
    return response ?? EMPTY_POSTS;
};

export const getPublicDriverZoneGlossaryTerms = async (): Promise<
    DriverZoneGlossaryTerm[]
> => {
    const response = await publicQuery(
        driverZoneApiPaths.glossary.format(),
        driverZoneGlossaryTermsResponseSchema,
    );
    return response?.items ?? [];
};

export const getPublicDriverZoneExamMistakes = async (): Promise<
    DriverZoneExamMistake[]
> => {
    const response = await publicQuery(
        driverZoneApiPaths.examMistakes.format(),
        driverZoneExamMistakesResponseSchema,
    );
    return response?.items ?? [];
};

export const getPublicDriverZonePost = async (
    postUuid: string,
): Promise<DriverZonePost | null> => {
    return publicQuery(
        driverZoneApiPaths.postDetail.format({ postUuid }),
        driverZonePostSchema,
    );
};

export const getPublicDriverZonePostFilterOptions = async (
    kind: DriverZonePostKind,
): Promise<DriverZonePostFilterOptions | null> => {
    return publicQuery(
        driverZoneApiPaths.postFilters.format(),
        driverZonePostFilterOptionsSchema,
        { params: { kind } },
    );
};
