import z from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import { dateTimeSchema } from '@/lib/schemas/transforms';
import {
    capabilitiesSchema,
    roleAttributesSchema,
    schoolModulesSchema,
    workPermissionsSchema,
} from '@/lib/work-permissions/schemas';

const schoolLocationSchema = z.object({
    latitude: z.number(),
    longitude: z.number(),
    googleMapsUrl: z.url(),
});

export const schoolDetails = z.object({
    uuid: z.uuid(),
    slug: z.string(),
    schoolName: z.string(),
    description: z.string(),
    city: z.string(),
    street: z.string(),
    postalCode: z.string(),
    phone: z.string(),
    // The backend keeps this blank-able (EmailField(blank=True)) and the settings
    // form saves an empty value, so z.email() rejected a legal payload. That threw
    // in the access gate of every school subpage at once, which meant the change
    // could not be undone from the panel that made it (L26-KON-01).
    email: z.union([z.email(), z.literal('')]),
    website: z.string().nullable(),
    imageUrl: z.string(),
    logoUrl: z.string(),
    openingHours: z.string(),
    rating: z.number().min(0).max(5),
    reviewCount: z.number().int().min(0),
    passRate: z.number().int().min(0).max(100),
    categories: z.array(licenseCategoryCodeSchema),
    location: schoolLocationSchema.nullable(),
    registryNumber: z.string(),
    registryAuthority: z.string(),
    registryVerifiedAt: dateTimeSchema.nullable(),
    isRegistryVerified: z.boolean(),
    joinCode: z.string(),

    permissions: workPermissionsSchema,
    roleAttributes: roleAttributesSchema,
    roleLabel: z.string(),
    capabilities: capabilitiesSchema,
    modules: schoolModulesSchema,
});

export type SchoolDetails = z.infer<typeof schoolDetails>;
export type SchoolLocation = z.infer<typeof schoolLocationSchema>;
