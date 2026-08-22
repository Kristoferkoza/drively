import z from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import { COURSE_VARIANT_TYPES } from '@/lib/course-variants';
import { createRawSchema } from '@/lib/schemas/transforms';

const courseVariantSchema = z.object({
    uuid: z.uuid(),
    variantType: z.enum(COURSE_VARIANT_TYPES),
    name: z.string(),
    description: z.string().optional().default(''),
    price: z.coerce.number().nonnegative(),
    theoryHours: z.coerce.number().int().optional(),
    practiceHours: z.coerce.number().int().optional(),
    isDefault: z.boolean().optional().default(false),
    acceptsEnrollments: z.boolean().optional().default(true),
});

// One answered question about what the price covers (L26-SUPPLY-03). An item the
// school did not answer has no row at all, which is why this list can be short:
// silence is not "nie", and the comparison must not render it as one.
const courseScopeSchema = z.object({
    item: z.string(),
    isIncluded: z.boolean(),
    note: z.string().optional().default(''),
});

const courseSchema = z.object({
    uuid: z.uuid(),
    category: licenseCategoryCodeSchema,
    basePrice: z.coerce.number().nonnegative(),
    theoryHours: z.coerce.number().int().optional(),
    practiceHours: z.coerce.number().int().optional(),
    installmentsAvailable: z.boolean().optional(),
    variants: z.array(courseVariantSchema).optional().default([]),
    // Comparability, decided by the backend and only read here (L26-DISC-03).
    // Defaults keep an older response parsing, and they default to the cautious
    // answer: an offer we know nothing about is not comparable.
    isVerified: z.boolean().optional().default(false),
    verifiedAt: z.string().nullable().optional().default(null),
    priceSource: z.string().optional().default(''),
    priceSourceLabel: z.string().optional().default(''),
    nextCourseStart: z.string().nullable().optional().default(null),
    scope: z.array(courseScopeSchema).optional().default([]),
    isComparable: z.boolean().optional().default(false),
    // L26-MKT-04. null is "the school never stated a capacity" and stays null
    // all the way to the view, which then says nothing instead of a number.
    seatsLeft: z.coerce.number().int().nullable().optional().default(null),
});

const schoolLocationSchema = z.object({
    latitude: z.number(),
    longitude: z.number(),
    googleMapsUrl: z.url(),
});

// The nearest free lesson slot, when the school publishes a schedule at all.
// Null is the normal answer: a school imported from the register has no Drively
// account, so the card offers contact instead of a date (L26-DISC-02).
const nearestAvailabilitySchema = z.object({
    date: z.string(),
    startsAt: z.string(),
    // The day the school last moved its schedule, which is what makes the date
    // above worth trusting. Null when no slot carries a timestamp.
    scheduleUpdatedAt: z.string().nullable(),
});

export type NearestAvailability = z.infer<typeof nearestAvailabilitySchema>;

export const schoolSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    // Both surfaces read one endpoint, so both get the slugs the public routes
    // build their addresses from. They are optional here only so a response
    // recorded before the slugs existed still parses; the search serializer
    // always sends them (`serializers/public_search/list.py`).
    slug: z.string().optional().default(''),
    citySlug: z.string().optional().default(''),
    imageUrl: z.string(),
    logoUrl: z.string(),
    rating: z.coerce.number(),
    // Null below the k-anonymity threshold: the backend refuses to publish a
    // rate computed from so few attempts that it describes a person (SEC-12).
    passRate: z.coerce.number().int().nullable().optional().default(null),
    address: z.string(),
    city: z.string(),
    categories: z.array(licenseCategoryCodeSchema),
    courses: z.array(courseSchema),
    location: schoolLocationSchema.nullable(),
    distanceKm: z.number().nullable().optional().default(null),
    isRegistryVerified: z.boolean().optional().default(false),
    reviewCount: z.coerce.number().int().optional().default(0),
    // The sample the pass rate is computed from. Without it the percentage is
    // not comparable. Null means the backend withheld both, so there is no
    // number to show and none to reason about.
    passRateSampleSize: z.coerce
        .number()
        .int()
        .nullable()
        .optional()
        .default(null),
    nearestAvailability: nearestAvailabilitySchema
        .nullable()
        .optional()
        .default(null),
});

const schoolsSchema = z.object({
    items: z.array(schoolSchema),
    totalCount: z.coerce.number().int(),
    // Set when the requested radius matched nothing and the backend ignored it
    // rather than claim the area has no schools. Defaulted so an older backend
    // response still parses.
    locationWidened: z.boolean().optional().default(false),
});

export const rawSchoolsSchema = createRawSchema(schoolsSchema);

export type CourseVariant = z.infer<typeof courseVariantSchema>;
export type Course = z.infer<typeof courseSchema>;
export type DrivingSchool = z.infer<typeof schoolSchema>;
export type DrivingSchools = z.infer<typeof schoolsSchema>;

/**
 * A city the catalogue knows, with the centroid the location filter uses as a
 * reference point. `lat`/`lng` are the average of the geocoded schools in that
 * city (`selectors/public_search/cities.py`), so a city whose schools were
 * never geocoded has a name and a count but no point, and the filter has to
 * cope with that rather than pretend otherwise.
 */
const citySchema = z.object({
    city: z.string().min(1),
    citySlug: z.string().min(1),
    schoolCount: z.number().int().nonnegative(),
    lat: z.coerce.number().nullable().optional(),
    lng: z.coerce.number().nullable().optional(),
});

export const citiesSchema = z.array(citySchema);

export type SearchCity = z.infer<typeof citySchema>;
