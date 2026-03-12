import { workPermissionsSchema } from '@/lib/work-permissions/schemas';
import z from 'zod';

const staffMemberSchema = z.object({
    uuid: z.uuid(),
    firstName: z.string(),
    lastName: z.string(),

    permissions: workPermissionsSchema,

    schoolUuid: z.uuid()
}).transform((member) => ({
    ...member,
    fullName: `${member.firstName} ${member.lastName}`
}));

export const staffSchema = z.object({
    items: z.array(staffMemberSchema),
    totalCount: z.int(),
});

export type StaffMember = z.infer<typeof staffMemberSchema>;
export type Staff = z.infer<typeof staffSchema>;
