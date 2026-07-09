import z from 'zod';

import { rawSchoolCourseSchema } from '@/app/(dashboard)/wyszukiwarka/kursy/[uuid]/lib/schemas';
import { drivingSchoolDetailsSchema } from '@/app/(dashboard)/wyszukiwarka/szkoly/[uuid]/lib/schemas';
import { schoolSchema } from '@/app/(dashboard)/wyszukiwarka/szkoly/lib/schemas';
import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';

const slugSchema = z.string().min(1);

export const publicCityFeaturedSchoolSchema = z.object({
    name: z.string().min(1),
    slug: slugSchema,
    rating: z.coerce.number().nullable().optional(),
    reviewCount: z.coerce.number().int().nonnegative().optional().default(0),
    isRegistryVerified: z.boolean().optional().default(false),
});

export const publicCitySchema = z.object({
    city: z.string().min(1),
    citySlug: slugSchema,
    schoolCount: z.number().int().nonnegative(),
    lat: z.coerce.number().nullable().optional(),
    lng: z.coerce.number().nullable().optional(),
    featuredSchools: z
        .array(publicCityFeaturedSchoolSchema)
        .optional()
        .default([]),
});

export const publicCitiesSchema = z.array(publicCitySchema);

export const publicSchoolListItemSchema = schoolSchema.extend({
    slug: slugSchema,
    citySlug: slugSchema,
});

export const publicSchoolsSchema = z.object({
    items: z.array(publicSchoolListItemSchema),
    totalCount: z.coerce.number().int(),
});

export const rawPublicSchoolsSchema = createRawSchema(publicSchoolsSchema);

export const publicSchoolDetailsSchema = drivingSchoolDetailsSchema.extend({
    slug: slugSchema,
    citySlug: slugSchema,
});

export const rawPublicSchoolDetailsSchema = createRawSchema(
    publicSchoolDetailsSchema,
);

export const publicSitemapSchema = z.object({
    schools: z.array(
        z.object({
            slug: slugSchema,
            citySlug: slugSchema,
            updatedAt: dateTimeSchema,
        }),
    ),
    courseOffers: z.array(
        z.object({
            uuid: z.uuid(),
            schoolSlug: slugSchema,
            citySlug: slugSchema,
            updatedAt: dateTimeSchema,
        }),
    ),
    cities: z.array(z.object({ citySlug: slugSchema })),
});

export { rawSchoolCourseSchema };
export type { SchoolCourse } from '@/app/(dashboard)/wyszukiwarka/kursy/[uuid]/lib/schemas';

export type PublicCity = z.infer<typeof publicCitySchema>;
export type PublicCityFeaturedSchool = z.infer<
    typeof publicCityFeaturedSchoolSchema
>;
export type PublicSchoolListItem = z.infer<typeof publicSchoolListItemSchema>;
export type PublicSchoolDetails = z.infer<typeof publicSchoolDetailsSchema>;
export type PublicSitemapData = z.infer<typeof publicSitemapSchema>;
