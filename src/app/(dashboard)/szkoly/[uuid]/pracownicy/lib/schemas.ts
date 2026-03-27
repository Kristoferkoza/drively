import z from 'zod';

import { dateSchema } from '@/lib/schemas/transforms';
import { workPermissionsSchema } from '@/lib/work-permissions';

const staffMemberSchema = z
    .object({
        uuid: z.uuid(),
        firstName: z.string(),
        lastName: z.string(),
        isPresent: z.boolean(),

        permissions: workPermissionsSchema,
        joinDate: dateSchema,

        schoolUuid: z.uuid(),
    })
    .transform((member) => ({
        ...member,
        fullName: `${member.firstName} ${member.lastName}`,
    }));

export const staffSchema = z.object({
    items: z.array(staffMemberSchema),
    totalCount: z.int(),
});

export type StaffMember = z.infer<typeof staffMemberSchema>;
export type Staff = z.infer<typeof staffSchema>;
