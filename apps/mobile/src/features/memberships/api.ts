import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';
import {
    capabilitiesSchema,
    dataScopeSchema,
    schoolModulesSchema,
    workPermissionsSchema,
} from '@/lib/permissions/workPermissions';

// `uuid` is the SCHOOL uuid (source="school.uuid"), which keys every downstream
// /api/v1/schools/memberships/{uuid}/ call. The list endpoint returns ACTIVE
// memberships only, so a removed one drops out of this array and a pending one
// never appears here, which is where the no-school and stale states come from.
export const schoolMembershipSchema = z.object({
    uuid: z.string(),
    schoolName: z.string(),
    city: z.string(),
    permissions: workPermissionsSchema,
    dataScope: dataScopeSchema,
    capabilities: capabilitiesSchema,
    modules: schoolModulesSchema,
});

export const schoolMembershipsSchema = z.array(schoolMembershipSchema);

export type SchoolMembership = z.infer<typeof schoolMembershipSchema>;

export function fetchMyMemberships(): Promise<SchoolMembership[]> {
    return fetchValidated(
        schoolMembershipsSchema,
        '/api/v1/schools/memberships/',
    );
}

// The whole SchoolMembershipDetailSerializer contract is validated here even
// though the school-work home renders a subset, so later screens reuse it.
// Blank-able backend fields arrive as '', nullable ones as null.
const membershipLocationSchema = z.object({
    latitude: z.number(),
    longitude: z.number(),
    googleMapsUrl: z.string().nullable(),
});

export const schoolMembershipDetailSchema = z.object({
    uuid: z.string(),
    schoolName: z.string(),
    description: z.string(),
    city: z.string(),
    street: z.string(),
    postalCode: z.string(),
    phone: z.string(),
    // EmailField allow_blank -> '' is valid, so don't use z.string().email().
    email: z.string(),
    website: z.string().nullable(),
    imageUrl: z.string(),
    logoUrl: z.string(),
    openingHours: z.string(),
    rating: z.number(),
    reviewCount: z.number().int(),
    passRate: z.number().int(),
    categories: z.array(z.string()),
    location: membershipLocationSchema.nullable(),
    registryNumber: z.string(),
    registryAuthority: z.string(),
    registryVerifiedAt: z.string().nullable(),
    isRegistryVerified: z.boolean(),
    joinCode: z.string(),
    // QA-44: the branches this membership has to choose between when it files
    // a record. Empty means the backend files it without asking, so a form
    // reading this shows the field only when there is a choice to make.
    branchChoices: z
        .array(z.object({ uuid: z.string(), name: z.string() }))
        .default([]),
    permissions: workPermissionsSchema,
    dataScope: dataScopeSchema,
    capabilities: capabilitiesSchema,
    modules: schoolModulesSchema,
});

export type SchoolMembershipDetail = z.infer<
    typeof schoolMembershipDetailSchema
>;

export function fetchSchoolMembershipDetail(
    schoolUuid: string,
): Promise<SchoolMembershipDetail> {
    return fetchValidated(
        schoolMembershipDetailSchema,
        `/api/v1/schools/memberships/${schoolUuid}/`,
    );
}
