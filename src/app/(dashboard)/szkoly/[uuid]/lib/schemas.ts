import z from 'zod';

import { workPermissionsSchema } from '@/lib/work-permissions/schemas';

export const schoolDetails = z.object({
    uuid: z.uuid(),
    schoolName: z.string(),
    city: z.string(),
    street: z.string(),
    postalCode: z.string(),
    phone: z.string(),
    email: z.email(),
    joinCode: z.string(),

    permissions: workPermissionsSchema,
});

export type SchoolDetails = z.infer<typeof schoolDetails>;
