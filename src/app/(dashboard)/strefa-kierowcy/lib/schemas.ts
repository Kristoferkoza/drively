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


const optionalUrlSchema = z
    .string()
    .trim()
    .refine((value) => value === '' || z.url().safeParse(value).success, {
        message: 'Podaj poprawny adres URL.',
    });

export const educationalMaterialSubmissionFormSchema = z.object({
    title: z
        .string()
        .trim()
        .min(5, 'Tytuł musi mieć co najmniej 5 znaków.')
        .max(180, 'Tytuł może mieć maksymalnie 180 znaków.'),
    excerpt: z
        .string()
        .trim()
        .min(20, 'Krótki opis musi mieć co najmniej 20 znaków.')
        .max(280, 'Krótki opis może mieć maksymalnie 280 znaków.'),
    content: z
        .string()
        .trim()
        .min(80, 'Opis materiału musi mieć co najmniej 80 znaków.'),
    authorName: z.string().trim().max(150).default(''),
    organizationName: z.string().trim().max(150).default(''),
    externalUrl: optionalUrlSchema.default(''),
    city: z.string().trim().max(120).default(''),
    licenseCategory: z.string().trim().max(10).default(''),
    tags: z.array(z.string()).default([]),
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

export type EducationalMaterialSubmissionFormData = z.infer<
    typeof educationalMaterialSubmissionFormSchema
>;
