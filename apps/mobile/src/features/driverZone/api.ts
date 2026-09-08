import { z } from 'zod';

import { apiFetch, fetchValidated } from '@/lib/api/client';
import { withListLimit } from '@/lib/listPage';

// The serializer answers with 102 fields per entry and almost none of it is a
// phone's business, so Zod keeps what somebody reading on a bus needs. The
// reading endpoints are public but the app sits behind the auth gate, so the
// token travels anyway and the per-user fields answer for the real reader.
// `isCompleted` is left out, because no screen marks a material as done.
const driverZonePostKindSchema = z.enum([
    'EDUCATIONAL_MATERIAL',
    'LEGAL_UPDATE',
]);

export type DriverZonePostKind = z.infer<typeof driverZonePostKindSchema>;

export const driverZonePostSchema = z.object({
    uuid: z.string(),
    kind: driverZonePostKindSchema,
    kindLabel: z.string().default(''),
    title: z.string(),
    excerpt: z.string().default(''),
    authorName: z.string().default(''),
    organizationName: z.string().default(''),
    licenseCategory: z.string().default(''),
    publishedAt: z.string().nullable().default(null),
    // Legal updates only: how much this matters and from when it applies.
    legalImpactLevelLabel: z.string().default(''),
    effectiveFrom: z.string().nullable().default(null),
    // Materials only: how long it takes, which is the first thing somebody
    // choosing between two of them wants to know.
    estimatedLearningMinutes: z.number().int().nullable().default(null),
    materialTypeLabel: z.string().default(''),
    isSaved: z.boolean().default(false),
});

export type DriverZonePost = z.infer<typeof driverZonePostSchema>;

/** The article itself. Same shape plus the body and where it came from. */
const driverZonePostDetailSchema = driverZonePostSchema.extend({
    content: z.string().default(''),
    summaryForLearners: z.string().default(''),
    sourceLabel: z.string().default(''),
    sourceUrl: z.string().default(''),
    contentLastReviewedAt: z.string().nullable().default(null),
});

type DriverZonePostDetail = z.infer<typeof driverZonePostDetailSchema>;

const driverZonePostsResponseSchema = z.object({
    items: z.array(driverZonePostSchema),
    totalCount: z.number().int(),
});

type DriverZonePostsResponse = z.infer<typeof driverZonePostsResponseSchema>;

export function buildDriverZonePostsPath(
    kind: DriverZonePostKind,
    search?: string,
): string {
    const path = withListLimit('/api/v1/driver-zone/posts/');
    const query = new URLSearchParams({ kind, sort: 'NEWEST' });
    const trimmed = search?.trim();
    if (trimmed) query.set('search', trimmed);
    return `${path}&${query.toString()}`;
}

export function fetchDriverZonePosts(
    kind: DriverZonePostKind,
    search?: string,
): Promise<DriverZonePostsResponse> {
    return fetchValidated(
        driverZonePostsResponseSchema,
        buildDriverZonePostsPath(kind, search),
    );
}

export function fetchDriverZonePost(
    postUuid: string,
): Promise<DriverZonePostDetail> {
    return fetchValidated(
        driverZonePostDetailSchema,
        `/api/v1/driver-zone/posts/${postUuid}/`,
    );
}

// Its own endpoint rather than a `saved=1` filter on the post list, because the
// backend has no such filter: saved entries are only reachable through
// `driver-zone-saved-material-list`.
export function fetchSavedMaterials(): Promise<DriverZonePostsResponse> {
    return fetchValidated(
        driverZonePostsResponseSchema,
        withListLimit('/api/v1/driver-zone/saved-materials/'),
    );
}

/**
 * Only a material can be saved. The endpoint is scoped to educational materials
 * and answers 404 for a legal update, verified against the running backend, so
 * the button that calls this belongs on one kind of article and not on both.
 */
export function saveMaterial(postUuid: string): Promise<void> {
    return apiFetch(savedMaterialPath(postUuid), { method: 'POST', body: {} });
}

export function unsaveMaterial(postUuid: string): Promise<void> {
    return apiFetch(savedMaterialPath(postUuid), { method: 'DELETE' });
}

const savedMaterialPath = (postUuid: string) =>
    `/api/v1/driver-zone/posts/${postUuid}/saved-material/`;
