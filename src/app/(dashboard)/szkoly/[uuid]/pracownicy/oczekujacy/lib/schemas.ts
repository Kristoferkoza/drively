import z from 'zod';

import { dateSchema } from '@/lib/schemas/transforms';

const pendingStaffMemberSchema = z
    .object({
        uuid: z.uuid(),
        firstName: z.string(),
        lastName: z.string(),

        email: z.string(),
        phoneNumber: z.string(),

        requestDate: dateSchema,
    })
    .transform((member) => ({
        ...member,
        fullName: `${member.firstName} ${member.lastName}`,
    }));

export const pendingStaffSchema = z.array(pendingStaffMemberSchema)

export type PendingStaffMember = z.infer<typeof pendingStaffMemberSchema>;
