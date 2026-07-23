import { z } from 'zod';

import {
    capabilitiesSchema,
    roleAttributesSchema,
    workPermissionsSchema,
} from '@/lib/work-permissions/schemas';

export const schoolMembershipSchema = z.object({
    uuid: z.uuid(),
    slug: z.string(),
    schoolName: z.string(),
    city: z.string(),
    permissions: workPermissionsSchema,
    roleAttributes: roleAttributesSchema,
    roleLabel: z.string(),
    capabilities: capabilitiesSchema,
});

export const schoolMembershipsSchema = z.array(schoolMembershipSchema);

export type SchoolMembership = z.infer<typeof schoolMembershipSchema>;
export type SchoolMemberships = z.infer<typeof schoolMembershipsSchema>;
