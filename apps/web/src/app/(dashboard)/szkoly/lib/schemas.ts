import { z } from 'zod';

import { dateTimeSchema } from '@/lib/schemas/transforms';
import {
    capabilitiesSchema,
    roleAttributesSchema,
    workPermissionsSchema,
} from '@/lib/work-permissions/schemas';

const schoolMembershipSchema = z.object({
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

// QA-WEB-042: a join request the current user is still waiting on. Only
// `pending` ones reach the picker screen - once the school decides, a
// notification carries the outcome and the entry drops off this list.
const pendingJoinRequestSchema = z.object({
    uuid: z.uuid(),
    schoolName: z.string(),
    schoolCity: z.string(),
    requestDate: dateTimeSchema,
});

export const pendingJoinRequestsSchema = z.array(pendingJoinRequestSchema);

export type PendingJoinRequest = z.infer<typeof pendingJoinRequestSchema>;
export type PendingJoinRequests = z.infer<typeof pendingJoinRequestsSchema>;
