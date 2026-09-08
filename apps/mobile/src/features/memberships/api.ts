import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';
import {
    capabilitiesSchema,
    dataScopeSchema,
    schoolModulesSchema,
    workPermissionsSchema,
} from '@/lib/permissions/workPermissions';

// One school the current user works at, as staff. Mirrors the web
// schoolMembershipSchema (apps/web .../szkoly/lib/schemas.ts) and the backend
// SchoolMembershipSerializer. `uuid` is the SCHOOL uuid (source="school.uuid")
//, it keys every downstream /api/v1/schools/memberships/{uuid}/... call.
//
// The backend list endpoint returns ACTIVE memberships only
// (get_active_staff_memberships), so removed/inactive memberships simply drop
// out of this array and pending memberships never appear here (they live in the
// join-requests flow). A06/A08 derive the no-school / pending / stale states
// from that fact.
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

// Full school profile for one membership. Mirrors the backend
// SchoolMembershipDetailSerializer (GET /schools/memberships/{uuid}/). The
// school-work home renders a subset (identity + registry badge + rating +
// categories); the whole contract is validated here so later D/G screens reuse
// it. Blank-able backend fields come through as '' (not omitted); nullable ones
// as null.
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
