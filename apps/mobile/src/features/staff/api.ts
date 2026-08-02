import { z } from 'zod';

import { apiFetch, fetchValidated } from '@/lib/api/client';
import { withListLimit } from '@/lib/listPage';
import { workPermissionsSchema } from '@/lib/permissions/workPermissions';

// One staff member row of a school, mirroring the backend
// SchoolStaffMemberSerializer (GET .../staff/ items). firstName/lastName are
// allow_blank (a member may have only an email); `status` is exactly
// ACTIVE/INACTIVE. The richer detail (phone, students, lessons, availability)
// is the staff-profile serializer — a later PR (G02).
export const staffMemberSchema = z.object({
    uuid: z.string(), // user uuid
    firstName: z.string(),
    lastName: z.string(),
    email: z.string(),
    position: z.string(),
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
    allBranches: z.boolean(),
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

/**
 * Puts a member on a named role.
 *
 * The preset name goes over the wire, not a permission map. The backend resolves
 * it from its own registry, so the phone never carries a copy of the policy - and
 * a copy is exactly what would grant the wrong thing the first time the two
 * drifted apart.
 */
export function setStaffPreset(
    schoolUuid: string,
    staffUuid: string,
    preset: string,
): Promise<unknown> {
    return apiFetch(
        `/api/v1/schools/memberships/${schoolUuid}/staff/${staffUuid}/permissions/`,
        { method: 'PATCH', body: { preset } },
    );
}
