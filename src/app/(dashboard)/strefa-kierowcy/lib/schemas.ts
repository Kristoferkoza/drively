import { z } from 'zod';

import { dateTimeSchema } from '@/lib/schemas/transforms';

export const driverZonePostKindSchema = z.enum([
    'EDUCATIONAL_MATERIAL',
    'LEGAL_UPDATE',
    'JOB_OFFER',
]);

export const driverZoneFilterOptionSchema = z.object({
    value: z.string(),
    label: z.string(),
});

export const driverZonePostSchema = z.object({
    uuid: z.uuid(),
    kind: driverZonePostKindSchema,
    kindLabel: z.string(),
    title: z.string(),
    excerpt: z.string(),
    content: z.string(),
    authorName: z.string(),
    organizationName: z.string(),
    sourceLabel: z.string(),
    sourceUrl: z.string(),
    externalUrl: z.string(),
    city: z.string(),
    licenseCategory: z.string(),
    tags: z.array(driverZoneFilterOptionSchema),
    publishedAt: dateTimeSchema.nullable(),
});

export const driverZonePostsResponseSchema = z.object({
    items: z.array(driverZonePostSchema),
    totalCount: z.number().int().min(0),
});

export const driverZonePostKindOptionSchema = z.object({
    value: driverZonePostKindSchema,
    label: z.string(),
});

export const driverZonePostKindsResponseSchema = z.object({
    items: z.array(driverZonePostKindOptionSchema),
});

export const driverZonePostFilterOptionsSchema = z.object({
    licenseCategories: z.array(driverZoneFilterOptionSchema),
    cities: z.array(driverZoneFilterOptionSchema),
    tags: z.array(driverZoneFilterOptionSchema),
});

export type DriverZonePost = z.infer<typeof driverZonePostSchema>;
export type DriverZonePostKind = z.infer<typeof driverZonePostKindSchema>;
export type DriverZonePostsResponse = z.infer<
    typeof driverZonePostsResponseSchema
>;
export type DriverZonePostKindOption = z.infer<
    typeof driverZonePostKindOptionSchema
>;
export type DriverZoneFilterOption = z.infer<
    typeof driverZoneFilterOptionSchema
>;
export type DriverZonePostFilterOptions = z.infer<
    typeof driverZonePostFilterOptionsSchema
>;
