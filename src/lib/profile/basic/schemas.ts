import { z } from 'zod';

import { createRawSchema } from '@/lib/schemas/transforms';

import { profileStatusSchema, userTypeSchema } from '../schemas';

const baseProfileSchema = z.object({
    uuid: z.uuid(),
    userType: userTypeSchema,
    profileStatus: profileStatusSchema,
    email: z.email(),
    firstName: z.string(),
    lastName: z.string(),
});

const profileBasicSchema = baseProfileSchema
    .extend({
        // Additional 'school' field for instructor accounts
        school: z.string().nullable().optional(),
    })
    .transform((profile) => ({
        ...profile,
        fullName: `${profile.firstName} ${profile.lastName}`,
    }));

export const rawProfileBasicSchema = createRawSchema(profileBasicSchema);

export type ProfileBasic = z.infer<typeof profileBasicSchema>;
