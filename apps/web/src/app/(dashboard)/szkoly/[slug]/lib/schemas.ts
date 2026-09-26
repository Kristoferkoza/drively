import z from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import { dateTimeSchema } from '@/lib/schemas/transforms';
import {
    capabilitiesSchema,
    dataScopeSchema,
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
    // The backend keeps this blank-able and the settings form saves an empty
    // value, so `z.email()` rejected a legal payload and threw in the access gate
    // of every subpage at once, which the panel could then not undo.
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
    dataScope: dataScopeSchema,
    capabilities: capabilitiesSchema,
    modules: schoolModulesSchema,
    // The register and authority-report gate, resolved by the backend.
    canOpenSchoolWideDocuments: z.boolean(),
    // The branches this member has to choose between when enrolling a
    // learner or planning a class; empty when the choice is not theirs.
    branchChoices: z.array(z.object({ uuid: z.uuid(), name: z.string() })),
});

export type SchoolDetails = z.infer<typeof schoolDetails>;
