import z from 'zod';

import { dateTimeSchema } from '@/lib/schemas/transforms';

const pendingStaffMemberSchema = z
    .object({
        uuid: z.uuid(),
        firstName: z.string(),
        lastName: z.string(),
        email: z.email(),
        phoneNumber: z.string().nullable().optional(),
        requestDate: dateTimeSchema,
        status: z.enum(['PENDING', 'APPROVED', 'REJECTED']),
    })
    .transform((member) => ({
        ...member,
        fullName:
            `${member.firstName} ${member.lastName}`.trim() || member.email,
    }));

export const pendingStaffSchema = z.array(pendingStaffMemberSchema);

export type PendingStaffMember = z.infer<typeof pendingStaffMemberSchema>;
