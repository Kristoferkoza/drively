import { z } from 'zod';

import { apiFetch, fetchValidated } from '@/lib/api/client';
import { withListLimit } from '@/lib/listPage';
import {
    dataScopeSchema,
    workPermissionsSchema,
    type DataScope,
    type WorkPermissions,
} from '@/lib/permissions/workPermissions';

// One staff member row of a school, mirroring the backend
// SchoolStaffMemberSerializer (GET .../staff/ items). firstName/lastName are
// allow_blank (a member may have only an email); `status` is exactly
// ACTIVE/INACTIVE. The richer detail (phone, students, lessons, availability)
// is the staff-profile serializer, a later PR (G02).
export const staffMemberSchema = z.object({
    uuid: z.string(), // user uuid
    firstName: z.string(),
    lastName: z.string(),
    email: z.string(),
    dataScope: dataScopeSchema,
    preferredLessonDurationMinutes: z.number().int(),
    status: z.enum(['ACTIVE', 'INACTIVE']),
    joinDate: z.string(), // 'YYYY-MM-DD'
    permissions: workPermissionsSchema,
    schoolUuid: z.string(),
});

export type StaffMember = z.infer<typeof staffMemberSchema>;

const staffListResponseSchema = z.object({
    items: z.array(staffMemberSchema),
    totalCount: z.number().int(),
    pendingRequestsCount: z.number().int(),
});

export type StaffListResponse = z.infer<typeof staffListResponseSchema>;

// First page (backend default limit) of the school's staff. Search / role /
// status / access filters and load-more are later slices; G01 is the list +
// pending-requests count.
export function fetchSchoolStaff(
    schoolUuid: string,
): Promise<StaffListResponse> {
    return fetchValidated(
        staffListResponseSchema,
        withListLimit(`/api/v1/schools/memberships/${schoolUuid}/staff/`),
    );
}

// One staff member's profile. The backend detail payload also carries this
// person's students, lessons and availability; those have their own screens, so
// only what identifies the member and bounds their work is read here.
const staffDetailSchema = staffMemberSchema.extend({
    phoneNumber: z.string().default(''),
    categories: z.array(z.string()).default([]),
    // L26-KAD-01: the dates an instructor stops being allowed to teach on.
    medicalExamValidUntil: z.string().nullable(),
    psychologicalExamValidUntil: z.string().nullable(),
    instructorLicenceValidUntil: z.string().nullable(),
    branchUuids: z.array(z.string()).default([]),
});

export type StaffDetail = z.infer<typeof staffDetailSchema>;

export function fetchStaffMember(
    schoolUuid: string,
    staffUuid: string,
): Promise<StaffDetail> {
    return fetchValidated(
        staffDetailSchema,
        `/api/v1/schools/memberships/${schoolUuid}/staff/${staffUuid}/`,
    );
}

// The vocabulary the access screen draws from. Fetched, not bundled: a copy
// shipped with the app is a second statement of the policy, and a drifted copy
// draws a control that no longer matches the gate behind it.
const permissionPairSchema = z.object({
    key: z.string(),
    label: z.string(),
    viewKey: z.string(),
    manageKey: z.string(),
});

const permissionCatalogSchema = z.object({
    groups: z.array(
        z.object({
            key: z.string(),
            label: z.string(),
            pairs: z.array(permissionPairSchema),
            flags: z.array(z.object({ key: z.string(), label: z.string() })),
        }),
    ),
    implications: z.array(
        z.object({
            when: z.string(),
            group: z.string(),
            label: z.string(),
            via: z.string(),
        }),
    ),
    // The branches this card may post someone to. They ride with the catalog
    // rather than coming from the branch endpoint, which is gated on reading
    // school settings: managing staff access no longer implies that key, so
    // fetching them separately would show the scope option to somebody who
    // then has nothing to pick.
    branches: z.array(z.object({ uuid: z.string(), name: z.string() })),
});

export type PermissionCatalog = z.infer<typeof permissionCatalogSchema>;
export type PermissionGroup = PermissionCatalog['groups'][number];

export function fetchPermissionCatalog(
    schoolUuid: string,
): Promise<PermissionCatalog> {
    return fetchValidated(
        permissionCatalogSchema,
        `/api/v1/schools/memberships/${schoolUuid}/staff/permission-catalog/`,
    );
}

/**
 * Writes a member's whole access: what they may do and whose records.
 *
 * The phone used to send a preset name and let the backend resolve a role,
 * because a 35-checkbox grid is a desk job. The grid is gone on both platforms,
 * replaced by grouped controls the backend describes, so the phone can send the
 * same map the panel does without carrying a copy of the policy.
 */
export function saveStaffAccess(
    schoolUuid: string,
    staffUuid: string,
    access: {
        permissions: WorkPermissions;
        dataScope: DataScope;
        branchUuids: string[];
    },
): Promise<unknown> {
    return apiFetch(
        `/api/v1/schools/memberships/${schoolUuid}/staff/${staffUuid}/permissions/`,
        {
            method: 'PATCH',
            body: {
                permissions: access.permissions,
                dataScope: access.dataScope,
                branchUuids:
                    access.dataScope === 'branches' ? access.branchUuids : [],
            },
        },
    );
}
