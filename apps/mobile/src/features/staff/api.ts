import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';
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
        `/api/v1/schools/memberships/${schoolUuid}/staff/`,
    );
}
