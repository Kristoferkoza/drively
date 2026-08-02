import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';

/**
 * Public school search, as a learner uses it on a phone (L26-DISC-04).
 *
 * Mirrors the web schema (apps/web .../wyszukiwarka/szkoly/lib/schemas.ts) and
 * the backend `PublicDrivingSchoolSearchSerializer`. Every field the comparison
 * and availability work added is here too, because the phone answers the same
 * questions: what it costs, whether the school can take me, and whether either
 * number is worth trusting.
 *
 * Defaults everywhere a field arrived later, so an older backend still parses.
 */

const courseSchema = z.object({
    uuid: z.string(),
    category: z.string(),
    basePrice: z.coerce.number(),
    theoryHours: z.coerce.number().int().optional(),
    practiceHours: z.coerce.number().int().optional(),
    installmentsAvailable: z.boolean().optional().default(false),
    isVerified: z.boolean().optional().default(false),
    priceSource: z.string().optional().default(''),
    priceSourceLabel: z.string().optional().default(''),
    nextCourseStart: z.string().nullable().optional().default(null),
    isComparable: z.boolean().optional().default(false),
});

const locationSchema = z.object({
    latitude: z.number(),
    longitude: z.number(),
    googleMapsUrl: z.string().nullable(),
});

// The nearest free lesson slot (L26-DISC-02). Null is the normal answer, since
// most schools in the index publish no schedule at all.
const nearestAvailabilitySchema = z.object({
    date: z.string(),
    startsAt: z.string(),
    scheduleUpdatedAt: z.string().nullable(),
});

export const searchResultSchema = z.object({
    uuid: z.string(),
    name: z.string(),
    slug: z.string().optional().default(''),
    city: z.string(),
    citySlug: z.string().optional().default(''),
    address: z.string().default(''),
    imageUrl: z.string().default(''),
    logoUrl: z.string().default(''),
    rating: z.coerce.number(),
    reviewCount: z.coerce.number().int().optional().default(0),
    // Null below the k-anonymity threshold: the backend withholds a rate that
    // would describe one learner rather than a school (L26-SEC-12). Without
    // .nullable() the coercion turns that null into a confident 0%.
    passRate: z.coerce.number().int().nullable().optional().default(null),
    passRateSampleSize: z.coerce
        .number()
        .int()
        .nullable()
        .optional()
        .default(null),
    categories: z.array(z.string()).default([]),
    courses: z.array(courseSchema).default([]),
    location: locationSchema.nullable().default(null),
    distanceKm: z.number().nullable().optional().default(null),
    isRegistryVerified: z.boolean().optional().default(false),
    nearestAvailability: nearestAvailabilitySchema
        .nullable()
        .optional()
        .default(null),
});

export type SearchResult = z.infer<typeof searchResultSchema>;

const searchResponseSchema = z.object({
    items: z.array(searchResultSchema),
    totalCount: z.coerce.number().int(),
    // The requested radius matched nothing and the backend ignored it rather
    // than claim the area has no schools (L26-DISC-01).
    locationWidened: z.boolean().optional().default(false),
});

export type SearchResponse = z.infer<typeof searchResponseSchema>;

// The categories a learner searches by, in the order they matter for a driving
// school. Static rather than fetched: the list is a legal classification, it
// changes with regulation and not with data, and one request fewer on the first
// screen of the app is worth more than the flexibility nobody needs.
export const SEARCH_CATEGORIES = [
    'B',
    'A',
    'A1',
    'A2',
    'C',
    'C+E',
    'D',
] as const;

export type SearchCategory = (typeof SEARCH_CATEGORIES)[number];

export type SearchFilters = {
    category: string;
    city?: string;
    query?: string;
};

export function fetchSchoolSearch(
    filters: SearchFilters,
): Promise<SearchResponse> {
    const params = new URLSearchParams({ category: filters.category });
    if (filters.city) params.set('city', filters.city);
    if (filters.query) params.set('query', filters.query);

    return fetchValidated(
        searchResponseSchema,
        `/api/v1/schools/search/?${params.toString()}`,
    );
}

// Verified against the live endpoint: the field is `city`, not `name`.
const citySchema = z.object({
    city: z.string(),
    citySlug: z.string(),
    schoolCount: z.coerce.number().int().optional().default(0),
});

export type PublicCity = z.infer<typeof citySchema>;

export function fetchCities(): Promise<PublicCity[]> {
    return fetchValidated(
        z.array(citySchema),
        '/api/v1/schools/public/cities/',
    );
}

// Public school profile. Verified against the live endpoint; the fields the
// phone screen does not draw are omitted rather than validated for show.
const detailReviewSchema = z.object({
    uuid: z.string(),
    rating: z.coerce.number(),
    comment: z.string().default(''),
    authorName: z.string().default(''),
    createdAt: z.string().nullable().default(null),
});

export const schoolDetailSchema = z.object({
    uuid: z.string(),
    name: z.string(),
    city: z.string(),
    address: z.string().default(''),
    description: z.string().default(''),
    // No `phone` and no `email` (L26-MKT-05). The public endpoint stopped
    // sending them, so the profile has no call button any more; on the phone
    // that button was the shortest route out of the platform there was.
    imageUrl: z.string().default(''),
    logoUrl: z.string().default(''),
    rating: z.coerce.number(),
    reviewCount: z.coerce.number().int().default(0),
    // Null below the k-anonymity threshold: the backend withholds a rate that
    // would describe one learner rather than a school (L26-SEC-12). Without
    // .nullable() the coercion turns that null into a confident 0%.
    passRate: z.coerce.number().int().nullable().optional().default(null),
    categories: z.array(z.string()).default([]),
    courses: z.array(courseSchema).default([]),
    reviews: z.array(detailReviewSchema).default([]),
    isRegistryVerified: z.boolean().optional().default(false),
    location: locationSchema.nullable().default(null),
});

export type SchoolDetail = z.infer<typeof schoolDetailSchema>;

export function fetchSchoolDetail(schoolUuid: string): Promise<SchoolDetail> {
    return fetchValidated(
        schoolDetailSchema,
        `/api/v1/schools/public/${schoolUuid}/`,
    );
}
