import { z } from 'zod';

import { createRawSchema, dateSchema } from '@/lib/schemas/transforms';

export const profileStatusSchema = z.enum(['inactive', 'active']);

const profileSchema = z
    .object({
        id: z.uuid(),
        firstName: z.string(),
        lastName: z.string(),
        email: z.email(),
        profileStatus: profileStatusSchema,
        phoneNumber: z.string().nullable(),
        dateOfBirth: dateSchema,
    })
    .transform((profile) => ({
        fullName: `${profile.firstName} ${profile.lastName}`,
    }));

export const rawProfileSchema = createRawSchema(profileSchema);

export type Profile = z.infer<typeof profileSchema>;
