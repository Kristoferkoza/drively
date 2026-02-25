import { workPermissionsSchema } from '@/lib/work-permissions/schemas';
import { z } from 'zod';

export const schoolMembershipSchema = z.object({
    uuid: z.uuid(),
    schoolName: z.string(),
    city: z.string(),
    permissions: workPermissionsSchema,
});

export const schoolMembershipsSchema = z.array(schoolMembershipSchema);

export type SchoolMembership = z.infer<typeof schoolMembershipSchema>;
export type SchoolMemberships = z.infer<typeof schoolMembershipsSchema>;
